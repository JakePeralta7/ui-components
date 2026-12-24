# AGENTS.md (android/)

This nearest `AGENTS.md` governs the separate Gradle build under `android/`;
the root [AGENTS.md](../AGENTS.md) covers the web library.

## Purpose

Build, test and publish the Android design-system artifacts `:tokens`
(`io.github.jakeperalta7.uicomponents.tokens`) and `:kit`
(`io.github.jakeperalta7.uicomponents.kit`) from the shared DTCG tokens and
Compose primitives. `kitVersion` in `gradle.properties` is the single version
source; the matching release tag is `android-v<kitVersion>` and is independent
of the root npm `v*` tags.

## Repository layout

- `tokens/` -- `:tokens` library; `Generated*Tokens.kt` is generated from
  `../src/styles/tokens.tokens.json` by `../scripts/generate-android-tokens.mjs`.
- `kit/` -- `:kit` Compose UI library; depends `api(project(":tokens"))`.
- `gradle/` -- version catalog (`libs.versions.toml`), shared
  `publishing.gradle`, and the Gradle 9.8.2 wrapper.
- `scripts/` -- release verification (`verify-release.sh`/`.ps1`) and the
  Central Portal bundle/upload helper (`central-portal-upload.sh`).
- Long-form docs live in [docs/android.md](../docs/android.md); package-local
  metadata lives here in `README.md`, `CHANGELOG.md` and `gradle.properties`.
- CI owns `.github/workflows/android.yml` (path-filtered verify) and
  `.github/workflows/android-publish.yml` (tag-only, protected
  `android-maven-central` environment) at the repository root.

## Commands

Run from the `android/` directory (JDK 17 + Android SDK platform 37.1 /
build-tools 37.0.0; Robolectric tests are JVM-only, no emulator or device).

```sh
# Token generation from the repository root
pnpm run generate:tokens-android
pnpm run check:tokens-android

# Tests, assemble and lint
./gradlew :tokens:test :tokens:assembleDebug :kit:test :kit:assembleDebug :kit:lintDebug

# Unsigned publishing dry-run (file repo + metadata check)
./gradlew :tokens:publishAllPublicationsToStagingDeployRepository :kit:publishAllPublicationsToStagingDeployRepository
bash scripts/verify-release.sh --allow-unsigned
bash scripts/central-portal-upload.sh --dry-run
```

Windows uses `.\gradlew.bat` and `pwsh -File scripts/verify-release.ps1`
(with `-AllowUnsigned`, `-AllowMissingChecksums` or `-GpgVerify` as needed).

## Conventions

- Never hand-edit `tokens/src/main/kotlin/.../Generated*Tokens.kt`; change
  `src/styles/tokens.tokens.json` at the repository root and regenerate both
  web CSS and Kotlin tokens.
- Keep `:tokens` web-free and `:kit` app-independent (no English copy, domain
  semantics, brand marks or dynamic color). App accents are an `AccentScale`
  parameter, never a token fork.
- The AGP 9.4.1 built-in Kotlin 2.2.10 vs ecosystem 2.4.21 skew is deliberate
  and documented in `docs/android.md`; re-check it on every AGP/Compose BOM
  bump.
- Publishing is human-gated: never commit keys, tokens, passphrases or signed
  release artifacts, and never push `android-v*` tags, publish to Maven
  Central or bump `kitVersion` without explicit human approval.
- Publish/release contracts (coordinates, POM/module metadata, signatures,
  Central Portal `USER_MANAGED` flow and the consumer verification-metadata
  contract) are documented in `docs/android.md` and hub ADR 0028; keep them in
  sync with any publishing change.
