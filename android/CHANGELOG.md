# Changelog (Android)

All notable changes to the Android artifacts
`io.github.jakeperalta7.uicomponents:{tokens,kit}` are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/). The root
[CHANGELOG.md](../CHANGELOG.md) records the web npm package; the Android
version source is `kitVersion` in `gradle.properties`.

## [Unreleased]

## [0.1.0] - 2026-12-24

### Added

- Maven Central release `android-v0.1.0` (`0.1.0`): `:tokens` generated DTCG
  color/typography/dimension/motion/shadow/stacking tokens and `:kit` Compose
  design-system layer (`EcosystemTheme`, Material 3 scheme, generic
  presentational primitives, local shared `EcosystemIcons` and Robolectric
  Compose UI test coverage).
- `EcosystemTextField` on Compose's state-based `TextFieldState` +
  `OutputTransformation` API with a source-compatible legacy overload.
- Human-gated release flow: Gradle `maven-publish` + `signing` configuration,
  staging file repo, `verify-release` scripts, Central Portal
  `USER_MANAGED` upload helper, and tag-only protected
  `android-maven-central` publish workflow.
