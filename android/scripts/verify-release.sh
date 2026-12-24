#!/usr/bin/env bash
# Verifies a staging-deploy Maven repository produced by the Android build
# (android/gradle/publishing.gradle) before anything is uploaded to Maven
# Central. Read-only and offline: no network calls, no secrets printed.
#
# Usage (from android/ or anywhere):
#   scripts/verify-release.sh [--repo <dir>] [--tag android-v<version>]
#                             [--version <version>] [--allow-unsigned]
#                             [--gpg-verify]
#
# Checks:
#   - version comes from android/gradle.properties (single source, `kitVersion`)
#   - if --tag is given: `android-v<version>` tag matches kitVersion exactly
#   - --version, if given, must equal kitVersion (catches drift)
#   - io.github.jakeperalta7.uicomponents:{tokens,kit}:<version> files exist:
#       <module>-<version>.pom, .module, .aar, -sources.jar, -javadoc.jar
#       and an .asc signature for every one of them (unless --allow-unsigned)
#   - POM metadata: coordinates, packaging aar, name, description, project
#     URL, MIT license, developer, SCM (connection/developerConnection/url/tag),
#     issue management, no Compose BOM leak, and the :kit -> :tokens dependency
#   - Gradle Module Metadata: component group/module/version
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

for module in tokens kit; do
    echo "--- $module ---"
    dir="$REPO/${GROUP_ID//.//}/$module/$KIT_VERSION"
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

    [[ "$pom" == *"<connection>scm:git:https://github.com/JakePeralta7/ui-components.git</connection>"* ]] || fail "$module POM SCM connection is missing"
    [[ "$pom" == *"<developerConnection>scm:git:ssh://git@github.com/JakePeralta7/ui-components.git</developerConnection>"* ]] || fail "$module POM SCM developerConnection is missing"
    [[ "$pom" == *"<url>https://github.com/JakePeralta7/ui-components</url>"* ]] || fail "$module POM SCM url is missing"
    [[ "$pom" == *"<tag>android-v$KIT_VERSION</tag>"* ]] || fail "$module POM SCM tag is not android-v$KIT_VERSION"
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
    module_json="$(tr -d '\r' < "$module_json_path")"
    [[ "$module_json" == *'"formatVersion"'* ]] || fail "$module .module is not Gradle Module Metadata"
    if ! grep -Eq '"group"[[:space:]]*:[[:space:]]*"io\.github\.jakeperalta7\.uicomponents"' <<<"$module_json"; then
        fail "$module .module component group is wrong"
    fi
    if ! grep -Eq '"module"[[:space:]]*:[[:space:]]*"'"$module"'"' <<<"$module_json"; then
        fail "$module .module component module is wrong"
    fi
    if ! grep -Eq '"version"[[:space:]]*:[[:space:]]*"'"${KIT_VERSION//./\\.}"'"' <<<"$module_json"; then
        fail "$module .module component version is wrong"
    fi
    if [[ "$module_json" == *"compose-bom"* ]]; then
        fail "$module .module leaks the Compose BOM platform"
    fi
    ok "$module Gradle Module Metadata ($GROUP_ID:$module:$KIT_VERSION)"
done

if [[ "$ALLOW_UNSIGNED" -eq 1 ]]; then
    ok "unsigned artifacts allowed ($UNSIGNED_MISSING artifact signature(s) absent)"
else
    ok "all artifacts signed ($SIGNED_COUNT .asc signatures present)"
fi

# No secrets, private keys or credential material may be staged or in the
# release metadata. A .asc is a signature, never a private key; private key
# blocks, env-style signing props and Portal tokens are rejected outright.
secret_pattern='-----BEGIN PGP PRIVATE KEY BLOCK-----|-----BEGIN PRIVATE KEY-----|ORG_GRADLE_PROJECT_|CENTRAL_PORTAL_TOKEN|CENTRAL_PORTAL_USERNAME|signingPassword[[:space:]]*='
if grep -rIlE "$secret_pattern" "$REPO" >/dev/null 2>&1; then
    fail "potential secret/private-key material found in $REPO: $(grep -rIlE "$secret_pattern" "$REPO" | tr '\n' ' ')"
fi
if find "$REPO" -type f \( -name '.env' -o -name '.env.*' -o -name '*.key' -o -name '*.pem' \) | grep -q .; then
    fail "unexpected secret-like file in $REPO"
fi
ok "no private keys, credentials or .env files in staged repository"

if [[ "$GPG_VERIFY" -eq 1 ]]; then
    echo "GPG verification (--gpg-verify): $SIGNED_COUNT signature(s) verified with $GPG_BIN"
fi
echo "PASS: release verification for $GROUP_ID:{tokens,kit}:$KIT_VERSION at $REPO"
