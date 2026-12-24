# Android design system

Shared Android design tokens (`:tokens`) and Compose kit (`:kit`) for the
ui-components product family, published as
`io.github.jakeperalta7.uicomponents:{tokens,kit}` through the human-gated
`android-v<kitVersion>` Maven Central release flow. The web npm library stays
at the repository root; `android/` is a separate Gradle build.

- Full documentation: [docs/android.md](../docs/android.md)
- Agent commands and conventions: [AGENTS.md](AGENTS.md)
- Release history: [CHANGELOG.md](CHANGELOG.md)
- Single version source: `kitVersion` in `gradle.properties` (`0.1.0`, live
  release `android-v0.1.0`)
- Ecosystem decision: hub ADR 0028

Quick checks from this directory (JDK 17 + Android SDK 37.1/build-tools
37.0.0):

```sh
./gradlew :tokens:test :tokens:assembleDebug :kit:test :kit:assembleDebug :kit:lintDebug
./gradlew :tokens:publishAllPublicationsToStagingDeployRepository :kit:publishAllPublicationsToStagingDeployRepository
bash scripts/verify-release.sh --allow-unsigned
```

Nothing publishes automatically; never push `android-v*` tags or upload to
Maven Central without explicit human approval.
