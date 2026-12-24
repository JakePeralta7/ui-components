#!/usr/bin/env bash
# Stages the verified Android release for the Maven Central Publisher Portal
# (Sonatype Central Portal API, USER_MANAGED). No Secrets are needed for the
# default dry-run; no network call happens without `--upload`.
#
# Background (2026): OSSRH is shut down; Central only accepts uploads through
# the Publisher Portal. There is no official Gradle plugin and no OIDC /
# trusted-publishing path, so this flow uses the Portal user token
# (`CENTRAL_PORTAL_USERNAME` + `CENTRAL_PORTAL_TOKEN`, sent as
# `Authorization: Bearer base64(user:token)`) and the PGP key that already
# signed the artifacts. `USER_MANAGED` means the validated deployment is NOT
# published automatically: a human must review it and click Publish in the
# Portal UI (https://central.sonatype.com/publishing/deployments).
#
# Usage (from android/ or anywhere):
#   scripts/central-portal-upload.sh [--repo <dir>] [--bundle <zip>]
#                                    [--dry-run | --upload]
#     --dry-run (default)  validate the staging tree and build the zip bundle
#                          locally; no token, no network.
#     --upload             first run scripts/verify-release.sh against --repo
#                          (requires signed, checksummed, metadata-clean
#                          staging), then build the bundle, POST it to
#                          /api/v1/publisher/upload?publishingType=USER_MANAGED
#                          and poll /api/v1/publisher/status until VALIDATED
#                          (or FAILED / timeout). Requires
#                          CENTRAL_PORTAL_USERNAME and CENTRAL_PORTAL_TOKEN.
#                          The final Publish remains a manual Portal action.
#   --bundle <zip>         relative paths resolve against the caller's cwd.
#
# Environment (upload only; never printed, never committed):
#   CENTRAL_PORTAL_USERNAME  Central Portal user token username
#   CENTRAL_PORTAL_TOKEN     Central Portal user token password
# Optional:
#   CENTRAL_PORTAL_POLL_SECONDS (default 900), CENTRAL_PORTAL_POLL_INTERVAL
#   (default 15), JAR_BIN (fallback zip builder; default `jar` on PATH)
set -euo pipefail

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ANDROID_DIR="$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)"
REPO="$ANDROID_DIR/build/staging-deploy"
BUNDLE="$ANDROID_DIR/build/central-publishing-bundle.zip"
MODE="dry-run"
GROUP_ID="io.github.jakeperalta7.uicomponents"
PORTAL_BASE="https://central.sonatype.com"
PUBLISH_ENDPOINT="$PORTAL_BASE/api/v1/publisher/upload"
POLL_SECONDS="${CENTRAL_PORTAL_POLL_SECONDS:-900}"
POLL_INTERVAL="${CENTRAL_PORTAL_POLL_INTERVAL:-15}"

usage() {
    awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"
}

while [[ $# -gt 0 ]]; do
    case "$1" in
        --repo)
            [[ $# -ge 2 ]] || { echo "error: --repo needs a directory" >&2; exit 2; }
            REPO="$2"; shift 2 ;;
        --bundle)
            [[ $# -ge 2 ]] || { echo "error: --bundle needs a path" >&2; exit 2; }
            BUNDLE="$2"; shift 2 ;;
        --dry-run) MODE="dry-run"; shift ;;
        --upload) MODE="upload"; shift ;;
        -h|--help) usage; exit 0 ;;
        *) echo "error: unknown argument: $1" >&2; usage >&2; exit 2 ;;
    esac
done

fail() { echo "FAIL: $*" >&2; exit 1; }
ok() { echo "OK: $*"; }

version="$(sed -n 's/^[[:space:]]*kitVersion[[:space:]]*=[[:space:]]*//p' "$ANDROID_DIR/gradle.properties" | head -n1 | tr -d '\r' | sed 's/[[:space:]]*$//')"
[[ -n "$version" ]] || fail "kitVersion is not set in android/gradle.properties"
[[ -d "$REPO" ]] || fail "staging repository not found: $REPO (run publishAllPublicationsToStagingDeployRepository first)"
REPO="$(CDPATH= cd -- "$REPO" && pwd)"

if [[ "$MODE" == "upload" ]]; then
    bash "$SCRIPT_DIR/verify-release.sh" --repo "$REPO" --version "$version" \
        || fail "--upload requires a verified, signed, checksummed release (scripts/verify-release.sh failed)"
    ok "release verification passed before upload (signatures, checksums and metadata required)"
fi

group_root="$REPO/${GROUP_ID//.//}"
[[ -d "$group_root" ]] || fail "missing staged group directory: $group_root"
for entry in "$group_root"/*; do
    [[ -e "$entry" ]] || continue
    entry_name="${entry##*/}"
    if [[ ! -d "$entry" || ( "$entry_name" != "tokens" && "$entry_name" != "kit" ) ]]; then
        fail "unexpected entry in staged group directory: $entry (only tokens/kit are published)"
    fi
done
for module in tokens kit; do
    unexpected_version="$(find "$group_root/$module" -mindepth 1 -maxdepth 1 -type d ! -name "$version" -print -quit 2>/dev/null || true)"
    [[ -z "$unexpected_version" ]] \
        || fail "$module staging has unexpected version directory: $unexpected_version (clean android/build/staging-deploy before changing kitVersion)"
    dir="$group_root/$module/$version"
    [[ -d "$dir" ]] || fail "missing staged module directory: $dir"
    for artifact in "$module-$version.pom" "$module-$version.module" "$module-$version.aar" "$module-$version-sources.jar" "$module-$version-javadoc.jar"; do
        [[ -s "$dir/$artifact" ]] || fail "missing/empty staged artifact: $dir/$artifact"
    done
done
ok "staged repository contains only :tokens and :kit $version (run scripts/verify-release.sh for full validation)"

bundle_dir="$(dirname -- "$BUNDLE")"
mkdir -p "$bundle_dir"
BUNDLE="$(CDPATH= cd -- "$bundle_dir" && pwd)/$(basename -- "$BUNDLE")"
rm -f "$BUNDLE"
if command -v zip >/dev/null 2>&1; then
    (cd "$REPO" && zip -qr "$BUNDLE" .)
    ZIP_TOOL="zip"
elif command -v "${JAR_BIN:-jar}" >/dev/null 2>&1; then
    # jar --no-manifest keeps the archive free of META-INF/MANIFEST.MF, so the
    # Maven layout sits at the bundle root (the Central bundle contract).
    (cd "$REPO" && "${JAR_BIN:-jar}" --create --file "$BUNDLE" --no-manifest -C "$REPO" .)
    ZIP_TOOL="${JAR_BIN:-jar}"
else
    fail "neither 'zip' nor '${JAR_BIN:-jar}' is available to build the Central bundle"
fi
[[ -s "$BUNDLE" ]] || fail "bundle was not created: $BUNDLE"
ok "built Central bundle with $ZIP_TOOL: $BUNDLE ($(wc -c < "$BUNDLE" | tr -d ' ') bytes)"

# Confirm the archive really carries the Maven layout under the group path.
if command -v unzip >/dev/null 2>&1; then
    LIST_TOOL="unzip"
    entries="$(unzip -Z1 "$BUNDLE")"
elif command -v "${JAR_BIN:-jar}" >/dev/null 2>&1; then
    LIST_TOOL="${JAR_BIN:-jar}"
    entries="$("${JAR_BIN:-jar}" --list --file "$BUNDLE")"
else
    fail "neither unzip nor '${JAR_BIN:-jar}' is available to validate the bundle layout"
fi
[[ -n "$entries" ]] || fail "$LIST_TOOL returned no entries for $BUNDLE"
for module in tokens kit; do
    grep -Eq "^\.?/?io/github/jakeperalta7/uicomponents/$module/${version//./\\.}/$module-${version//./\\.}\.pom$" <<<"$entries" \
        || fail "bundle does not contain the expected $module Maven layout (io/github/jakeperalta7/uicomponents/$module/...)"
done
if grep -q 'META-INF/MANIFEST.MF' <<<"$entries"; then
    fail "bundle contains META-INF/MANIFEST.MF; Central bundles must be the Maven layout only"
fi
ok "bundle layout checked with $LIST_TOOL (io/github/jakeperalta7/uicomponents/{tokens,kit}/$version)"

if [[ "$MODE" == "dry-run" ]]; then
    echo "DRY RUN: bundle ready for the Central Publisher Portal; nothing was uploaded."
    echo "  Next (human-gated): run with --upload in the approved environment, then"
    echo "  review the VALIDATED deployment and click Publish in"
    echo "  https://central.sonatype.com/publishing/deployments (USER_MANAGED)."
    exit 0
fi

# --- upload (network; approved environment only) ---------------------------
username="${CENTRAL_PORTAL_USERNAME:-}"
token="${CENTRAL_PORTAL_TOKEN:-}"
[[ -n "$username" ]] || fail "CENTRAL_PORTAL_USERNAME is required for --upload"
[[ -n "$token" ]] || fail "CENTRAL_PORTAL_TOKEN is required for --upload"
command -v curl >/dev/null 2>&1 || fail "curl is required for --upload"
command -v base64 >/dev/null 2>&1 || fail "base64 is required for --upload"

# Bearer <base64(user:token)>; never echo the header or its inputs.
auth="$(printf '%s:%s' "$username" "$token" | base64 | tr -d '\r\n')"
unset username token

deployment_name="ui-components-android-${version}"
upload_url="${PUBLISH_ENDPOINT}?publishingType=USER_MANAGED&name=${deployment_name}"
echo "Uploading $BUNDLE to the Central Publisher Portal (publishingType=USER_MANAGED)..."

raw_response="$(curl --fail --silent --show-error --retry 3 --retry-delay 5 --max-time 300 \
    -H "Authorization: Bearer ${auth}" \
    -F "bundle=@${BUNDLE};type=application/octet-stream" \
    "$upload_url")"

deployment_id="$(printf '%s' "$raw_response" | tr -d '\r\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
if [[ "$deployment_id" == \{* ]]; then
    deployment_id="$(printf '%s' "$deployment_id" | sed -n 's/.*"deploymentId"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')"
fi
[[ -n "$deployment_id" ]] || fail "Central Portal upload returned no deployment id (response: ${raw_response:0:200})"
[[ "$deployment_id" =~ ^[A-Za-z0-9-]+$ ]] || fail "unexpected deployment id from Central Portal"

ok "uploaded; deployment id: $deployment_id"
echo "Polling Central Portal status (up to ${POLL_SECONDS}s, every ${POLL_INTERVAL}s)..."

state="UNKNOWN"
deadline=$((SECONDS + POLL_SECONDS))
while (( SECONDS < deadline )); do
    status_url="$PORTAL_BASE/api/v1/publisher/status?id=${deployment_id}"
    # The derived bearer is only held in memory (no xtrace) and never printed.
    response="$(curl --fail --silent --show-error --retry 2 --retry-delay 5 --max-time 60 \
        -H "Authorization: Bearer ${auth}" "$status_url")"
    state="$(printf '%s' "$response" | tr -d '\r\n' | sed -n 's/.*"deploymentState"[[:space:]]*:[[:space:]]*"\([A-Z_]*\)".*/\1/p')"
    if [[ -z "$state" ]]; then
        state="$(printf '%s' "$response" | tr -d '\r\n' | sed -n 's/.*"state"[[:space:]]*:[[:space:]]*"\([A-Z_]*\)".*/\1/p')"
    fi
    [[ -n "$state" ]] || state="UNKNOWN"
    echo "  deployment $deployment_id state: $state"
    case "$state" in
        VALIDATED|PUBLISHED) break ;;
        FAILED) unset auth; fail "Central Portal deployment $deployment_id FAILED; inspect https://central.sonatype.com/publishing/deployments" ;;
        *) sleep "$POLL_INTERVAL" ;;
    esac
done
unset auth

case "$state" in
    VALIDATED)
        ok "deployment $deployment_id is VALIDATED (USER_MANAGED; not published yet)"
        echo "HUMAN GATE: review the deployment, then click Publish in the Central Publisher Portal:"
        echo "  https://central.sonatype.com/publishing/deployments"
        echo "Do not expect the same version to be re-uploaded after publishing; confirm anonymous resolution from Maven Central afterwards."
        ;;
    PUBLISHED)
        ok "deployment $deployment_id is PUBLISHED"
        ;;
    *)
        fail "deployment $deployment_id did not reach VALIDATED within ${POLL_SECONDS}s (last state: $state); check the Portal UI"
        ;;
esac

if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
    {
        echo "### Android Central Portal deployment"
        echo ""
        echo "- Version: \`$version\` (USER_MANAGED)"
        echo "- Deployment: \`$deployment_id\`"
        echo "- State: \`$state\`"
        echo "- Final Publish is a manual human action in https://central.sonatype.com/publishing/deployments"
    } >> "$GITHUB_STEP_SUMMARY"
fi
