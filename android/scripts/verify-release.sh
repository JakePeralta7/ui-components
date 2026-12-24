#!/usr/bin/env bash
# Verifies a staging-deploy Maven repository produced by the Android build
# (android/gradle/publishing.gradle) before anything is uploaded to Maven
# Central. Read-only and offline: no network calls, no secrets printed.
#
# Usage (from android/ or anywhere):
#   scripts/verify-release.sh [--repo <dir>] [--tag android-v<version>]
#                             [--version <version>] [--allow-unsigned]
#                             [--allow-missing-checksums] [--gpg-verify]
#
# Checks:
#   - version comes from android/gradle.properties (single source, `kitVersion`)
#   - if --tag is given: `android-v<version>` tag matches kitVersion exactly
#   - --version, if given, must equal kitVersion (catches drift)
#   - the repository holds only the expected modules/version (no stale other
#     module or version directories from an earlier bump)
#   - io.github.jakeperalta7.uicomponents:{tokens,kit}:<version> files exist:
#       <module>-<version>.pom, .module, .aar, -sources.jar, -javadoc.jar,
#       an .asc signature for every one (unless --allow-unsigned), and
#       .md5/.sha1/.sha256/.sha512 checksum sidecars matching the bytes
#       (unless --allow-missing-checksums, e.g. for a mavenLocal tree)
#   - POM metadata: coordinates, packaging aar, name, description, project
#     URL, MIT license, developer, SCM block (connection/developerConnection/
#     url/tag), issue management, no Compose BOM leak, and the :kit -> :tokens
#     dependency with explicit versions on every dependency
#   - Gradle Module Metadata parsed as JSON: component group/module/version
#     exact, variants present, no compose-bom or platform dependency leak
#   - no committed private keys / signing config / tokens in staged files
#   - --gpg-verify: `gpg --batch --verify` on every .asc (requires the signing
#     public key in the caller's GNUPGHOME/keyring)
#
# Exit status 0 only if every check passes. Default repo:
# android/build/staging-deploy (override with --repo).
set -euo pipefail

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ANDROID_DIR="$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)"
REPO="$ANDROID_DIR/build/staging-deploy"
TAG=""
VERSION_OPT=""
ALLOW_UNSIGNED=0
ALLOW_MISSING_CHECKSUMS=0
GPG_VERIFY=0
GROUP_ID="io.github.jakeperalta7.uicomponents"
GPG_BIN="${GPG_BIN:-gpg}"

usage() {
    awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"
}

while [[ $# -gt 0 ]]; do
    case "$1" in
        --repo)
            [[ $# -ge 2 ]] || { echo "error: --repo needs a directory" >&2; exit 2; }
            REPO="$2"; shift 2 ;;
        --tag)
            [[ $# -ge 2 ]] || { echo "error: --tag needs a value" >&2; exit 2; }
            TAG="$2"; shift 2 ;;
        --version)
            [[ $# -ge 2 ]] || { echo "error: --version needs a value" >&2; exit 2; }
            VERSION_OPT="$2"; shift 2 ;;
        --allow-unsigned) ALLOW_UNSIGNED=1; shift ;;
        --allow-missing-checksums) ALLOW_MISSING_CHECKSUMS=1; shift ;;
        --gpg-verify) GPG_VERIFY=1; shift ;;
        -h|--help) usage; exit 0 ;;
        *) echo "error: unknown argument: $1" >&2; usage >&2; exit 2 ;;
    esac
done

fail() { echo "FAIL: $*" >&2; exit 1; }
ok() { echo "OK: $*"; }

# Normalize Windows CRLF in parsed values.
strip_cr() { tr -d '\r' <<<"$1"; }

[[ -f "$ANDROID_DIR/gradle.properties" ]] || fail "missing $ANDROID_DIR/gradle.properties"
KIT_VERSION="$(sed -n 's/^[[:space:]]*kitVersion[[:space:]]*=[[:space:]]*//p' "$ANDROID_DIR/gradle.properties" | head -n1 | tr -d '\r' | sed 's/[[:space:]]*$//')"
[[ -n "$KIT_VERSION" ]] || fail "kitVersion is not set in android/gradle.properties"
[[ "$KIT_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+([.-][0-9A-Za-z.]+)?$ ]] || fail "kitVersion '$KIT_VERSION' is not a release version"
echo "Version (android/gradle.properties kitVersion): $KIT_VERSION"
ok "kitVersion is a release version"

if [[ -n "$VERSION_OPT" && "$VERSION_OPT" != "$KIT_VERSION" ]]; then
    fail "--version '$VERSION_OPT' does not match android/gradle.properties kitVersion '$KIT_VERSION'"
fi
if [[ -n "$VERSION_OPT" ]]; then
    ok "--version matches kitVersion"
fi

if [[ -n "$TAG" ]]; then
    [[ "$TAG" =~ ^android-v[0-9]+\.[0-9]+\.[0-9]+([.-][0-9A-Za-z.]+)?$ ]] \
        || fail "tag '$TAG' must look like android-v<version> (web v* tags are a separate release stream)"
    TAG_VERSION="${TAG#android-v}"
    [[ "$TAG_VERSION" == "$KIT_VERSION" ]] \
        || fail "tag '$TAG' version '$TAG_VERSION' does not match kitVersion '$KIT_VERSION'"
    ok "tag $TAG matches kitVersion $KIT_VERSION"
fi

[[ -d "$REPO" ]] || fail "staging repository not found: $REPO (run the publishAllPublicationsToStagingDeployRepository tasks first)"
REPO="$(CDPATH= cd -- "$REPO" && pwd)"
echo "Staging repository: $REPO"

SIGNED_COUNT=0
UNSIGNED_MISSING=0
CHECKSUM_COUNT=0
CHECKSUM_MISSING=0

MODULE_PY='
import json, sys
path, group, module, version = sys.argv[1:5]
with open(path, encoding="utf-8") as fh:
    data = json.load(fh)
component = data.get("component") or {}
if (component.get("group"), component.get("module"), component.get("version")) != (group, module, version):
    sys.stderr.write("component mismatch: %r\n" % (component,))
    sys.exit(1)
variants = data.get("variants") or []
if not variants:
    sys.stderr.write("no variants\n")
    sys.exit(1)
for variant in variants:
    for key in ("dependencies", "dependencyConstraints"):
        for dep in variant.get(key) or []:
            if dep.get("module") == "compose-bom":
                sys.stderr.write("compose-bom dependency leaked\n")
                sys.exit(1)
            attrs = dep.get("attributes") or {}
            if attrs.get("org.gradle.category") == "platform":
                sys.stderr.write("platform dependency leaked\n")
                sys.exit(1)
'

verify_checksum() {
    local file="$1"
    local ext="$2"
    local tool="$3"
    local sidecar="${file}.${ext}"
    if [[ ! -s "$sidecar" ]]; then
        if [[ "$ALLOW_MISSING_CHECKSUMS" -eq 1 ]]; then
            CHECKSUM_MISSING=$((CHECKSUM_MISSING + 1))
            return 0
        fi
        fail "missing checksum: $sidecar"
    fi
    command -v "$tool" >/dev/null 2>&1 || fail "checksum tool '$tool' not found (needed for $sidecar)"
    local expected actual
    expected="$(tr -d '[:space:]' < "$sidecar" | tr 'A-F' 'a-f')"
    actual="$("$tool" "$file" | awk '{print tolower($1)}')"
    [[ "$expected" == "$actual" ]] || fail "checksum mismatch: $sidecar"
    CHECKSUM_COUNT=$((CHECKSUM_COUNT + 1))
    return 0
}

validate_module_json() {
    local path="$1"
    local module="$2"
    if command -v node >/dev/null 2>&1; then
        if ! node -e '
const fs = require("fs");
const [file, group, module, version] = process.argv.slice(-4);
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const c = data.component || {};
if (c.group !== group || c.module !== module || c.version !== version) {
  console.error("component mismatch", c);
  process.exit(1);
}
const variants = data.variants || [];
if (variants.length === 0) { console.error("no variants"); process.exit(1); }
for (const variant of variants) {
  for (const key of ["dependencies", "dependencyConstraints"]) {
    for (const dep of variant[key] || []) {
      if (dep.module === "compose-bom") { console.error("compose-bom dependency leaked"); process.exit(1); }
      const attrs = dep.attributes || {};
      if (attrs["org.gradle.category"] === "platform") { console.error("platform dependency leaked"); process.exit(1); }
    }
  }
}
' "$path" "$GROUP_ID" "$module" "$KIT_VERSION" >/dev/null 2>&1; then
            fail "$module .module JSON/component/platform validation failed"
        fi
    elif command -v python3 >/dev/null 2>&1; then
        if ! python3 -c "$MODULE_PY" "$path" "$GROUP_ID" "$module" "$KIT_VERSION" >/dev/null 2>&1; then
            fail "$module .module JSON/component/platform validation failed"
        fi
    else
        fail "node or python3 is required to parse $module .module JSON"
    fi
    ok "$module Gradle Module Metadata ($GROUP_ID:$module:$KIT_VERSION)"
}

check_asc() {
    local file="$1"
    local label="$2"
    local asc="${file}.asc"
    if [[ ! -s "$asc" ]]; then
        if [[ "$ALLOW_UNSIGNED" -eq 1 ]]; then
            UNSIGNED_MISSING=$((UNSIGNED_MISSING + 1))
            echo "WARN: unsigned (allowed by --allow-unsigned): $label"
            return 0
        fi
        fail "missing signature: $asc"
    fi
    local first_line
    first_line="$(head -n1 "$asc" | tr -d '\r')"
    [[ "$first_line" == "-----BEGIN PGP SIGNATURE-----" ]] \
        || fail "not an ASCII-armored PGP signature: $asc"
    if [[ "$GPG_VERIFY" -eq 1 ]]; then
        command -v "$GPG_BIN" >/dev/null 2>&1 || fail "--gpg-verify requested but '$GPG_BIN' is not on PATH"
        if ! "$GPG_BIN" --batch --verify "$asc" "$file" >/dev/null 2>&1; then
            fail "gpg verification failed: $asc"
        fi
    fi
    SIGNED_COUNT=$((SIGNED_COUNT + 1))
    return 0
}

# Reject stale module/version directories from an earlier local publish: a
# bumped kitVersion must publish into a clean android/build/staging-deploy.
group_dir="$REPO/${GROUP_ID//.//}"
[[ -d "$group_dir" ]] || fail "missing group directory: $group_dir"
for entry in "$group_dir"/*; do
    [[ -e "$entry" ]] || continue
    entry_name="${entry##*/}"
    if [[ ! -d "$entry" || ( "$entry_name" != "tokens" && "$entry_name" != "kit" ) ]]; then
        fail "unexpected entry in staging group directory: $entry (only tokens/kit are published)"
    fi
done

for module in tokens kit; do
    echo "--- $module ---"
    module_dir="$group_dir/$module"
    [[ -d "$module_dir" ]] || fail "missing module directory: $module_dir"
    unexpected_version="$(find "$module_dir" -mindepth 1 -maxdepth 1 -type d ! -name "$KIT_VERSION" -print -quit)"
    [[ -z "$unexpected_version" ]] \
        || fail "$module staging has unexpected version directory: $unexpected_version (clean android/build/staging-deploy before changing kitVersion)"
    dir="$module_dir/$KIT_VERSION"
    [[ -d "$dir" ]] || fail "missing module directory: $dir"

    declare -a artifacts=(
        "$module-$KIT_VERSION.aar"
        "$module-$KIT_VERSION.pom"
        "$module-$KIT_VERSION.module"
        "$module-$KIT_VERSION-sources.jar"
        "$module-$KIT_VERSION-javadoc.jar"
    )
    for artifact in "${artifacts[@]}"; do
        path="$dir/$artifact"
        [[ -s "$path" ]] || fail "missing or empty artifact: $path"
        check_asc "$path" "$artifact"
        verify_checksum "$path" md5 md5sum
        verify_checksum "$path" sha1 sha1sum
        verify_checksum "$path" sha256 sha256sum
        verify_checksum "$path" sha512 sha512sum
    done
    ok "$module: expected AAR, POM, .module, sources jar and javadoc jar present"
    if [[ "$ALLOW_UNSIGNED" -eq 1 ]]; then
        ok "$module: signatures checked where present (unsigned allowed)"
    else
        ok "$module: signed (.asc) for every artifact"
    fi

    pom_path="$dir/$module-$KIT_VERSION.pom"
    pom="$(tr -d '\r' < "$pom_path")"
    # Collapsed single-line copy for element-boundary checks (POM is indented).
    pom_flat="$(tr '\n' ' ' < "$pom_path" | tr -d '\r' | tr -s '[:space:]' ' ')"

    [[ "$pom" == *"<groupId>$GROUP_ID</groupId>"* ]] || fail "$module POM groupId is not $GROUP_ID"
    [[ "$pom" == *"<artifactId>$module</artifactId>"* ]] || fail "$module POM artifactId is not $module"
    [[ "$pom" == *"<version>$KIT_VERSION</version>"* ]] || fail "$module POM version is not $KIT_VERSION"
    [[ "$pom" == *"<packaging>aar</packaging>"* ]] || fail "$module POM packaging is not aar"

    if [[ "$module" == "tokens" ]]; then
        [[ "$pom" == *"<name>ui-components Android tokens</name>"* ]] || fail "tokens POM name mismatch"
    else
        [[ "$pom" == *"<name>ui-components Android kit</name>"* ]] || fail "kit POM name mismatch"
    fi
    grep -Eq '<description>[[:space:]]*[^<]+</description>' <<<"$pom_flat" || fail "$module POM description is missing"
    [[ "$pom" == *"<url>https://github.com/JakePeralta7/ui-components</url>"* ]] || fail "$module POM project URL is missing"

    [[ "$pom" == *"<license>"* && "$pom" == *"<name>MIT License</name>"* ]] || fail "$module POM license is not MIT"
    [[ "$pom" == *"<url>https://opensource.org/license/mit</url>"* ]] || fail "$module POM MIT license URL is missing"
    [[ "$pom" == *"<developer>"* && "$pom" == *"<id>JakePeralta7</id>"* ]] || fail "$module POM developer id is missing"
    [[ "$pom" == *"<name>Elad Levi</name>"* ]] || fail "$module POM developer name is missing"

    # Validate the SCM block itself, not just the shared project URL.
    scm_block="$(sed -n '/<scm>/,/<\/scm>/p' "$pom_path" | tr -d '\r')"
    [[ -n "$scm_block" ]] || fail "$module POM SCM block is missing"
    [[ "$scm_block" == *"<connection>scm:git:https://github.com/JakePeralta7/ui-components.git</connection>"* ]] || fail "$module POM SCM connection is missing"
    [[ "$scm_block" == *"<developerConnection>scm:git:ssh://git@github.com/JakePeralta7/ui-components.git</developerConnection>"* ]] || fail "$module POM SCM developerConnection is missing"
    [[ "$scm_block" == *"<url>https://github.com/JakePeralta7/ui-components</url>"* ]] || fail "$module POM SCM url is missing"
    [[ "$scm_block" == *"<tag>android-v$KIT_VERSION</tag>"* ]] || fail "$module POM SCM tag is not android-v$KIT_VERSION"
    [[ "$pom" == *"<system>GitHub Issues</system>"* ]] || fail "$module POM issueManagement is missing"

    # The Compose BOM must stay implementation/test-internal and never leak
    # into the published POM; api Compose coordinates carry explicit versions.
    if [[ "$pom" == *"compose-bom"* || "$pom" == *"<dependencyManagement>"* ]]; then
        fail "$module POM leaks the Compose BOM platform (compose-bom/dependencyManagement)"
    fi
    deps_section="$(sed -n '/<dependencies>/,/<\/dependencies>/p' "$pom_path" | tr -d '\r')"
    dep_count="$(grep -c '<dependency>' <<<"$deps_section" || true)"
    version_count="$(grep -c '<version>' <<<"$deps_section" || true)"
    [[ "$dep_count" -gt 0 ]] || fail "$module POM has no dependencies"
    [[ "$dep_count" -eq "$version_count" ]] || fail "$module POM has a dependency without an explicit version"

    if [[ "$module" == "kit" ]]; then
        # `:kit` declares api(project(":tokens")); the published POM must point
        # at the published token coordinates, not a project path.
        if ! grep -Eq '<groupId>io\.github\.jakeperalta7\.uicomponents</groupId>[[:space:]]*<artifactId>tokens</artifactId>[[:space:]]*<version>'"${KIT_VERSION//./\\.}"'</version>' <<<"$pom_flat"; then
            fail "kit POM is missing the published tokens dependency ($GROUP_ID:tokens:$KIT_VERSION)"
        fi
        ok "kit POM depends on $GROUP_ID:tokens:$KIT_VERSION"
    fi
    ok "$module POM metadata (coordinates, MIT license, SCM, developers, description)"

    module_json_path="$dir/$module-$KIT_VERSION.module"
    validate_module_json "$module_json_path" "$module"
done

if [[ "$ALLOW_UNSIGNED" -eq 1 ]]; then
    ok "unsigned artifacts allowed ($UNSIGNED_MISSING artifact signature(s) absent)"
else
    ok "all artifacts signed ($SIGNED_COUNT .asc signatures present)"
fi
if [[ "$ALLOW_MISSING_CHECKSUMS" -eq 1 ]]; then
    ok "checksum sidecars verified where present ($CHECKSUM_COUNT verified; $CHECKSUM_MISSING sidecars absent, allowed)"
else
    ok "checksum sidecars verified ($CHECKSUM_COUNT checksum files match artifacts)"
fi

# No secrets, private keys or credential material may be staged or in the
# release metadata. A .asc is a signature, never a private key; private key
# blocks, env-style signing props and Portal tokens are rejected outright.
secret_pattern='-----BEGIN PGP PRIVATE KEY BLOCK-----|-----BEGIN PRIVATE KEY-----|ORG_GRADLE_PROJECT_|CENTRAL_PORTAL_TOKEN|CENTRAL_PORTAL_USERNAME|signingPassword[[:space:]]*='
set +e
secret_matches="$(grep -rIlE -e "$secret_pattern" "$REPO" 2>/dev/null)"
grep_rc=$?
set -e
if [[ "$grep_rc" -eq 0 ]]; then
    fail "potential secret/private-key material found in $REPO: $(tr '\n' ' ' <<<"$secret_matches")"
elif [[ "$grep_rc" -ne 1 ]]; then
    fail "secret scan failed (grep exit $grep_rc) over $REPO"
fi
secret_file="$(find "$REPO" -type f \( -name '.env' -o -name '.env.*' -o -name '*.key' -o -name '*.pem' \) -print -quit)"
[[ -z "$secret_file" ]] || fail "unexpected secret-like file in $REPO: $secret_file"
ok "no private keys, credentials or .env files in staged repository"

if [[ "$GPG_VERIFY" -eq 1 ]]; then
    echo "GPG verification (--gpg-verify): $SIGNED_COUNT signature(s) verified with $GPG_BIN"
fi
echo "PASS: release verification for $GROUP_ID:{tokens,kit}:$KIT_VERSION at $REPO"
