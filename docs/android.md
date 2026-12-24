# Android design system

Android build for the shared design tokens and the Compose kit. The web
library stays at the repository root; `android/` is a separate Gradle
build so the DTCG source can be compiled and tested on the JVM.

Paths below are relative to `android/` unless noted as repository-root
paths. Package-local Android metadata lives in `android/README.md`,
`android/AGENTS.md`, `android/CHANGELOG.md` and `android/gradle.properties`.

## Layout

- `tokens/` -- `:tokens` Android library, namespace
  `io.github.jakeperalta7.uicomponents.tokens`.
  - `src/main/kotlin/.../Generated*Tokens.kt` -- **generated** from
    `../src/styles/tokens.tokens.json` by
    `../scripts/generate-android-tokens.mjs`. Never hand-edit; edit the DTCG
    JSON and run `pnpm generate:tokens-android`.
  - `src/main/kotlin/.../{HslColor,TokenTypes,AccentScale}.kt` -- hand-written
    support types (HSL channel holder, font/easing/shadow data, app accent
    override).
  - `src/test/kotlin/.../TokenValuesTest.kt` -- JVM proof that the generated
    layer compiles, maps units, resolves aliases/modes and keeps representative
    WCAG contrast pairs (including the tightest non-text pair).
- `kit/` -- `:kit` Android library (Compose UI), namespace
  `io.github.jakeperalta7.uicomponents.kit`. Depends on `api(project(":tokens"))`;
  its published `api` Compose dependencies (`ui`, `foundation`, `material3`) and
  runtime `core-ktx` carry explicit versions (the Compose BOM is internal
  compile/test alignment only and is never published).
  - `EcosystemTheme.kt` -- `EcosystemTheme` composable, `EcosystemTheme`
    accessors and the composition locals (colors, typography, shapes, spacing,
    tokens, reduce motion, high contrast).
  - `EcosystemColors.kt`, `EcosystemTypography.kt`, `EcosystemShapes.kt`,
    `EcosystemSpacing.kt`, `EcosystemTokens.kt` -- the theme data resolved from
    the generated tokens plus the app `AccentScale`, and the complete
    Material 3 `ColorScheme` mapping.
  - `EcosystemSystemBars.kt` -- system-bar icon appearance, safe-drawing
    insets, live high-contrast and reduce-motion detection.
  - `EcosystemScaffold.kt`, `EcosystemTopAppBar.kt`, `EcosystemRows.kt`,
    `EcosystemButtons.kt`, `EcosystemFields.kt`, `EcosystemChips.kt`,
    `EcosystemAvatar.kt`, `EcosystemStates.kt`, `EcosystemDivider.kt` -- the
    generic presentational primitives.
  - `EcosystemFields.kt` -- `EcosystemTextField` on Compose's state-based
    text field (`TextFieldState` + `OutputTransformation`, no deprecated
    `VisualTransformation` in its API), with the 48 dp minimum height and kit
    shape, plus the former `value`/`onValueChange`/`VisualTransformation`
    overload as a source-compatible adapter in the same file (preserving the
    `EcosystemFieldsKt` facade; deprecation suppression is scoped to the
    compatibility declarations and its compatibility tests). See the text-field
    migration note below.
  - `EcosystemIcons.kt` -- shared generic line icons as local 1.8 dp
    round-cap/round-join-stroke `ImageVector`s on a 24 dp grid (no
    `material-icons-extended`, no brand mark): navigation (`ArrowBack`,
    `ArrowForward`, `ChevronLeft`, `ChevronRight`, `ChevronDown`), actions
    (`Search`, `Refresh`, `Close`, `Check`, `Add`, `Delete`, `Edit`, `Copy`,
    `ExternalLink`, `Settings`, `MoreVert`, `MoreHoriz`), status/security
    (`Info`, `Warning`, `ErrorCircle`, `Lock`, `Shield`, `Visibility`,
    `VisibilityOff`, `Key`, `CloudOff`) and objects (`Folder`, `Person`).
    Domain, status-mapping, app-specific and brand icons stay app-owned.
  - `src/test/kotlin/...` -- JVM tests for the palette/ColorScheme contrast
    matrix (light/dark/high-contrast, default and overridden accent), the
    typography/shape/spacing/token mappings, icon instantiation/path data, and
    the pure helpers, plus Robolectric-backed Compose UI tests for merged row
    semantics/`onClickLabel`, 48 dp touch targets, avatar/chip layout at 200%
    font scale, top-bar inset background padding, live regions, reduced-motion
    skeleton, and state/compat text field transformations.
- `gradle/libs.versions.toml` -- single source of dependency versions.
- `gradle/publishing.gradle` -- shared `maven-publish` + `signing` convention
  applied by `:tokens` and `:kit` (coordinates, POM, sources/javadoc jars,
  conditional PGP signing, `StagingDeploy` file repo at
  `android/build/staging-deploy`).
- `gradle/wrapper/` -- Gradle 9.8.2 wrapper (same as the ecosystem Android apps).
- `scripts/verify-release.sh` / `scripts/verify-release.ps1` -- offline release
  verification (tag/version parity, coordinates, POM/Module Metadata metadata,
  artifact and `.asc` presence; optional `gpg --verify`).
- `scripts/central-portal-upload.sh` -- builds the Central bundle; `--dry-run`
  needs no token/network, `--upload` sends the `USER_MANAGED` Portal API upload
  and polls validation (never auto-publishes).
- `.github/workflows/android.yml` and `android-publish.yml` (repository root)
  -- path-filtered Android CI and the human-gated `android-v*` publish job.

## Consuming the modules

Inside this build:

```kotlin
dependencies {
    implementation(project(":kit")) // brings :tokens transitively
}
```

A host app applies the theme once at the root:

```kotlin
EcosystemTheme {
    EcosystemScaffold(topBar = { EcosystemTopAppBar(title = { Text(title) }) }) { padding ->
        EcosystemContent(Modifier.padding(padding)) {
            EcosystemPrimaryButton(text = saveLabel, onClick = ::save)
            EcosystemListRow(title = rowTitle, subtitle = rowDetail, onClick = ::open)
        }
    }
}
```

An app overrides **only** its accent, never the shared tokens
(`AccentScale.Default` is the shared blue accent):

```kotlin
val appAccent = AccentScale(
    light = AccentColors(/* accent-50/100/500/600/700 + accent-fg */),
    dark = AccentColors(/* ... */),
)

EcosystemTheme(accent = appAccent) { /* app */ }
```

Mode and accessibility inputs are parameters (`darkTheme`, `highContrast`,
`reduceMotion`); the last two default to the live Android settings and can be
forced in previews and tests. There is no dynamic color: the wallpaper palette
would replace the app identity.

For counted section headers, pass a host-localized description so assistive
technologies do not announce a bare number:

```kotlin
EcosystemSectionHeader(
    title = localizedTitle,
    count = 3,
    countDescription = localizedCountDescription,
)
```

This is the intended Dispatch migration usage for counted headers: Dispatch
keeps its localized plural/count strings app-owned, while the kit only carries
the optional description through semantics.

### Text input

`EcosystemTextField` uses Compose's state-based text field API on the
supported BOM (2026.11.01 / UI 1.13.0). The caller owns a `TextFieldState`:

```kotlin
val state = rememberTextFieldState()
EcosystemTextField(state = state, label = title)

// Password/masking or formatting is an OutputTransformation.
val mask = remember {
    OutputTransformation { replace(0, length, "•".repeat(length)) }
}
EcosystemTextField(state = passwordState, label = tokenLabel, outputTransformation = mask)
```

Existing value/onValueChange callers remain source-compatible through the
overload in `EcosystemFields.kt`:

```kotlin
var value by remember { mutableStateOf("") }
EcosystemTextField(
    value = value,
    onValueChange = { value = it },
    label = label,
    visualTransformation = PasswordVisualTransformation(),
)
```

The compatibility overload adapts `VisualTransformation` to
`OutputTransformation` (transformed text plus span/paragraph styles) and maps
`KeyboardActions` to `KeyboardActionHandler`; `singleLine` maps to
`TextFieldLineLimits.SingleLine`/`Default`. It preserves controlled semantics:
`onValueChange` fires only for user edits with untransformed text, and when the
parent rejects or normalizes an edit (leaves or assigns a different `value`)
the field restores the parent `value` instead of keeping the rejected text.
For keyboard actions, the requested `imeAction` selects the matching callback;
single-line `ImeAction.Default`/`ImeAction.Unspecified` (including
`KeyboardOptions.Default`) maps to `onDone`, while multi-line falls through to
the default action. New callers should prefer the state-based overload,
especially when custom cursor mapping is required.

## Text field transformation migration (2026-12-24)

- **Finding:** Compose BOM `2026.11.01` (UI/Foundation `1.13.0`, Material3
  `1.5.0`) deprecates `androidx.compose.ui.text.input.VisualTransformation`
  (and `TransformedText`/`OffsetMapping`) with the message _"The TextField
  flavors that use VisualTransformation are deprecated. Please refer to
  OutputTransformation."_
- **Replacement availability:** `androidx.compose.foundation.text.input.OutputTransformation`
  and the `OutlinedTextField(state = ...)` overload are present in this BOM
  and compile without opt-in/experimental warnings at `minSdk 24` /
  `compileSdk 37.1`; bytecode inspection of foundation `1.13.0` and material3
  `1.5.0` shows no experimental annotations on the new `OutlinedTextField`
  overload or `OutputTransformation`.
- **Decision:** migrated the preferred `EcosystemTextField` API to
  `TextFieldState` + `OutputTransformation` + `KeyboardActionHandler` +
  `TextFieldLineLimits` (no deprecated types in the state-based API; compiler
  warnings removed) and retained the previous
  `value`/`onValueChange`/`VisualTransformation` signature as a
  source-compatible overload in `EcosystemFields.kt` (preserving the original
  `EcosystemFieldsKt` facade; deprecation suppression is scoped to the
  compatibility declarations there and the compatibility tests in
  `EcosystemTextFieldUiTest.kt`). Password and formatting behavior, controlled
  reject/accept/normalize behavior, raw `onValueChange` text, keyboard actions
  (every explicit `ImeAction`, plus default options resolving to `onDone` on
  single-line fields) are covered by UI tests.
- **Compatibility limits:** the adapter transfers only the transformed text
  and span/paragraph styles; an explicit `OffsetMapping` is not transferred,
  and external `value` updates replace the field text (callbacks fire only for
  user edits; rejected or normalized edits restore the parent `value`). The
  state-based keyboard action handler does not receive the action the IME
  actually emitted, so legacy's "platform may emit a different action than
  requested" dispatch cannot be reproduced. Callers needing exact custom cursor
  mapping should use the state-based overload with a native
  `OutputTransformation` and `KeyboardActionHandler`.
- **Review trigger:** remove the compatibility overload in the next kit major
  version after host consumers (e.g., the Dispatch migration) move to the
  state-based overload and when a supported Compose BOM drops the deprecated
  `VisualTransformation` types; re-check these APIs on every Compose BOM bump.

## Shared vs app-owned

| Layer            | Shared (`:kit`)                                                                                                        | App-owned                                                            |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Design tokens    | Every semantic token from the DTCG source                                                                              | The accent scale and brand assets                                    |
| Theme            | `EcosystemTheme` resolver, Material 3 scheme, system bars, insets                                                      | App name, launcher/splash, illustrations                             |
| Primitives       | Scaffold/content wrapper, top bar, rows, buttons, fields, chip/badge/pill/avatar/key badge, states                     | Domain composites (status/priority/due mapping), feature screens     |
| Platform helpers | Edge-to-edge insets, high-contrast/reduce-motion detection, tone palette                                               | User-facing strings/localization, navigation, ViewModels, deep links |
| Icons            | Shared generic 1.8 dp round-stroke line icons (navigation, actions, status/security and objects; see `EcosystemIcons`) | Brand mark, app-specific, domain-status and app-only icons           |

The kit ships **no user-facing English copy**: callers pass localized
strings/resources (`EcosystemLoadingState(label = ...)`,
`EcosystemBackButton(contentDescription = ...)`, `EcosystemErrorState(title,
message, ...)`) or content slots. Tones are generic
(`Neutral/Accent/Success/Warning/Danger`); an app maps its own statuses onto
them. Interactive primitives, filter pills, the error-banner retry, and the
text field enforce the 48 dp touch-target floor; `touchTarget` and
`rowMinHeight` are literal accessibility floors, not spacing-token values.

`EcosystemIcons` holds hand-authored vectors sharing one stroke language
(1.8 dp, round cap/join, 24 dp viewport, `Icon`-tinted) so primitives and host
apps do not pull `material-icons-extended`. Host apps keep their own domain,
status/priority mapping and brand icons local (for example a Dispatch
priority/due/status icon or brand mark) and may pass any `ImageVector` into
kit slots; add an icon to the kit only when it is generic across hosts. There
is no generator script for these vectors; edit `EcosystemIcons.kt` directly
and extend `EcosystemIconsTest`, which instantiates every icon and asserts
non-empty paths, the stroke style and distinct names.

## Mapping

The generator header documents the full representation table. In short:

| DTCG representation           | Kotlin                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------- |
| `hsl-channels`                | `HslColor(h, s%, l%)`; `.color` maps to Compose `Color.hsl(h, s/100, l/100)` |
| `css-var-reference`           | alias getter to the referenced token, resolved per mode                      |
| `dimension` (`rem`)           | `Dp` (1rem = 16dp), or `TextUnit` sp for typography (1rem = 16sp)            |
| `dimension` (`em`)            | tracking factor `Float` (relative to font size)                              |
| `font-family` / `font-weight` | `FontStack` / `Int`                                                          |
| `duration`                    | `Int` milliseconds                                                           |
| `cubic-bezier`                | `Easing(x1, y1, x2, y2)` (the kit maps it to `CubicBezierEasing`)            |
| `number`                      | `Int` (z-index)                                                              |
| `shadow`                      | `TokenShadow(listOf(ShadowLayer(...)))`                                      |

Light is the base set; `DarkColors`/`DarkShadows` are fully resolved layered
views and `*Overrides` expose only the dark deltas. `ReducedMotionDurations`
collapses every animated duration to the reduced value (literal reduced-motion
durations stay literals; only references delegate).

Compose stores sRGB channels at 8-bit precision, so `HslColor.color` is
quantized (alpha `0.5` reads back as `0.5019608`). Use the `HslColor` channels
when exact values matter.

The kit's high-contrast palette is a generic transformation of the same
tokens: text and on-container colors are moved toward black/white only until
they pass WCAG AA (text 7:1, on-colors 4.5:1, borders 3:1). The `danger`
foreground is additionally normalized in both standard palettes so destructive
text/icons and the Material error role meet 4.5:1 on surface and canvas: the
light token value already passes and is unchanged, while dark danger lightens
until it passes. The raw `success`/`warning` 500 foregrounds are retained as
accents and are not guaranteed as text colors; kit text uses their
on-container pairs. The kit never changes an app's accent; `AccentScale` must
itself be contrast-safe (`EcosystemContrast` is available to check it).

## Toolchain

| Component               | Pin                                          | Note                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gradle wrapper          | 9.8.2                                        | Same as the ecosystem Android apps.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Android Gradle Plugin   | 9.4.1                                        | `com.android.library` only; no build-logic in this stage.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Kotlin                  | **2.2.10** (AGP built-in)                    | The ecosystem matrix pins **2.4.21**, but `org.jetbrains.kotlin.android` 2.4.21 is incompatible with AGP 9's new DSL (`android.newDsl=true`); the only bypass is the deprecated `android.newDsl=false`. This is a deliberate, tracked skew. **Convergence trigger:** revisit when AGP ships built-in Kotlin `>= 2.4.x` (or supports an explicit external KGP 2.4.x on the new DSL), and re-check this pin on every AGP bump; until then this module stays on 2.2.10. Verified through `:kit:kotlinCompilerClasspath` -> `kotlin-compiler-embeddable:2.2.10`. The hub `docs/toolchain-baseline.md` currently has no Android/Kotlin rows, so a hub follow-up should register this Android exception there. |
| Compose compiler plugin | **2.2.10**                                   | Must match the built-in Kotlin compiler (`2.2.10`), not the ecosystem's `2.4.21` pin; same convergence trigger as Kotlin above.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Compose BOM             | 2026.11.01                                   | Internal build/test alignment only (`compileOnly`/`testImplementation`); never published. Published `api` Compose coordinates pin explicit versions (ui/foundation/ui-graphics/ui-unit 1.13.0, material3 1.5.0), so POM and Gradle Module Metadata carry concrete dependencies and no compose-bom import/platform.                                                                                                                                                                                                                                                                                                                                                                                       |
| core-ktx                | 1.19.1                                       | `:kit` only (window insets controller, main executor).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Robolectric             | 4.18.1                                       | `:kit` `testImplementation` only (runs Compose UI tests on the JVM; tests pin Robolectric SDK 34 and download `android-all` on first run). Never published.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Compose UI test         | `ui-test-junit4` / `ui-test-manifest` 1.13.0 | Test/debug-only, aligned to the BOM (`composeUi` 1.13.0); `ui-test-manifest` is `debugImplementation` only. Never published.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| compileSdk / minSdk     | 37.1 / 24                                    | Platform `android-37.1`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| JVM target              | 17                                           | No toolchain and no JDK auto-download.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

## Tests

`.\gradlew.bat :tokens:test :kit:test` runs the JVM unit tests plus
Robolectric-backed Compose UI tests under `kit/src/test` (no emulator, no
connected/instrumented tests):

- `EcosystemKitUiTest` -- merged row semantics and `onClickLabel`; 48 dp touch
  targets for buttons, icon button, filter pill, error-banner retry and text
  field; avatar initials invariant at 200% font scale inside the 32 dp circle;
  top-bar 24 dp status-bar inset padding over a continuous background; `FlowRow`
  chip wrapping at 200% font scale; assertive error / polite offline and loading
  live regions; skeleton static under reduced motion and pulsing otherwise.
- `EcosystemTextFieldUiTest` -- state-based `OutputTransformation` masking with
  raw state, `KeyboardActionHandler`, and the value-compat overload's password
  and formatting transforms, external value sync, controlled rejected/normalized
  edit restoration, accepted edits, keyboard action forwarding for every
  `ImeAction`, and default keyboard options mapping to `onDone`.

The UI harness uses Robolectric 4.18.1 (tests pin SDK 34) with
`androidx.compose.ui:ui-test-junit4` and `ui-test-manifest` 1.13.0 from the
BOM; all are test/debug-only and never enter published metadata. The first run
needs network access for Robolectric and its `android-all` jar; after that the
Gradle cache covers it. Limitation: Robolectric is a JVM Android simulation, so
this does not replace on-device TalkBack, visual or instrumented checks.

## Build

The build needs Android Studio's JBR and the Studio-managed SDK (platform
`android-37.1`, build-tools `37.0.0`):

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd android
.\gradlew.bat :tokens:test :tokens:assembleDebug :kit:test :kit:assembleDebug :kit:lintDebug
```

From the repository root, `pnpm check:tokens-android` is the freshness gate for
the generated Kotlin; it also runs in the Android CI workflow (`.github/workflows/android.yml`, path-filtered on `android/**` and token-pipeline inputs, Node + JDK 17 + SDK 37.1/build-tools 37.0.0) alongside the Gradle tests,
assemble and lint tasks, an unsigned staging publish and
`scripts/verify-release.sh --allow-unsigned`. The web verify job in `ci.yml`
keeps running `check:tokens-android` too.

## Publishing (Maven Central, human-gated)

`ui-components/android` publishes both Android libraries to Maven Central as
exact-pinned, PGP-signed AARs. Publishing is configured with plain Gradle
`maven-publish` + `signing` (not a third-party publish plugin: AGP 9.4.1
compatibility is verified only for the built-in `publishing { singleVariant }`
DSL).

| Coordinate                                             | Module    | Namespace                                    |
| ------------------------------------------------------ | --------- | -------------------------------------------- |
| `io.github.jakeperalta7.uicomponents:tokens:<version>` | `:tokens` | `io.github.jakeperalta7.uicomponents.tokens` |
| `io.github.jakeperalta7.uicomponents:kit:<version>`    | `:kit`    | `io.github.jakeperalta7.uicomponents.kit`    |

- **Single version source:** `kitVersion` in `android/gradle.properties`
  (`0.1.0` for the first proof). Android release tags are
  `android-v<kitVersion>` (for example `android-v0.1.0`), independent of the
  web npm `v*` tags and `package.json` version. `:tokens` and `:kit` always
  publish the same version.
- **Central namespace:** `io.github.jakeperalta7` is confirmed in the
  Central Publisher Portal (GitHub sign-up namespaces are case-sensitive in
  the Portal check, even though Maven coordinates are lowercase). The first
  release `android-v0.1.0` (`0.1.0`) was published on 2026-12-24; the
  namespace stays an operator-confirmed human gate for future releases.
- **Artifacts per module/version:** `<module>-<v>.aar` (`tokens-<v>.aar`,
  `kit-<v>.aar`), `.pom`, `.module` (Gradle Module Metadata),
  `-sources.jar`, `-javadoc.jar`, `.md5`/`.sha1`/`.sha256`/`.sha512` checksum
  sidecars, and an `.asc` detached signature for every published file when
  signing is enabled. `scripts/verify-release.sh` checks the core files,
  verifies signatures (unless `--allow-unsigned`), and hashes the artifact
  bytes against all four checksum sidecars (unless `--allow-missing-checksums`,
  for a `mavenLocal` tree that Gradle does not write checksums for). Archive
  tasks are reproducible (`preserveFileTimestamps = false`,
  `reproducibleFileOrder = true`).
- **Staging cleanliness:** publish into a clean `android/build/staging-deploy`;
  verification rejects unexpected module directories or other versions under
  `io/github/jakeperalta7/uicomponents/{tokens,kit}`, so remove that directory
  before changing `kitVersion`. `scripts/central-portal-upload.sh --upload`
  re-runs `verify-release.sh` (signatures, checksums, metadata) before building
  the bundle; `--dry-run` also rejects stale version/module directories.
- **POM metadata:** MIT license, project URL (`https://github.com/JakePeralta7/ui-components`),
  developer (`JakePeralta7` / Elad Levi), SCM (`connection`, `developerConnection`,
  `url`, `tag = android-v<v>`), issue management, module name/description.
  `:kit`'s POM depends on `io.github.jakeperalta7.uicomponents:tokens:<v>`.
- **Dependencies in published metadata:** the Compose BOM is build/test-internal
  and never appears in the POM or `.module`; published API dependencies carry
  explicit versions (`androidx.compose.ui`/`ui-graphics`/`ui-unit`/`foundation`
  1.13.0, `androidx.compose.material3:material3` 1.5.0, runtime
  `androidx.core:core-ktx` 1.19.1, `kotlin-stdlib` 2.2.10). `:tokens` is
  `api` in `:kit` and published as a compile dependency.

### Local dry-run proof (no network, no real secrets)

Signing is conditional so ordinary builds and the Android CI job need no
secrets:

- **In-memory PGP key (CI and signed dry runs):** set
  `ORG_GRADLE_PROJECT_signingKey` (ASCII-armored private key) and
  `ORG_GRADLE_PROJECT_signingPassword` (Gradle maps these env vars to the
  `signingKey`/`signingPassword` project properties, so `useInMemoryPgpKeys`
  is used; the key is never written into this repo or logged).
- **Local gpg keyring (optional developer path):** put
  `signing.gnupg.keyName=<fingerprint>` in `~/.gradle/gradle.properties` and
  keep the key in gpg; the convention calls `useGpgCmd()`.
- **Neither set:** publishing works unsigned; `scripts/verify-release.sh`
  rejects unsigned artifacts unless `--allow-unsigned` is passed.

```bash
cd android

# Unsigned staging repo (what .github/workflows/android.yml does on every Android change)
./gradlew :tokens:publishAllPublicationsToStagingDeployRepository \
          :kit:publishAllPublicationsToStagingDeployRepository
bash scripts/verify-release.sh --allow-unsigned

# Signed staging repo (in-memory PGP props; never commit the key/passphrase)
ORG_GRADLE_PROJECT_signingKey=... ORG_GRADLE_PROJECT_signingPassword=... \
  ./gradlew :tokens:publishAllPublicationsToStagingDeployRepository \
            :kit:publishAllPublicationsToStagingDeployRepository
bash scripts/verify-release.sh --tag android-v0.1.0 --gpg-verify

# mavenLocal without touching ~/.m2 (override the local repo path)
./gradlew -Dmaven.repo.local=/tmp/ui-components-m2 \
          :tokens:publishToMavenLocal :kit:publishToMavenLocal
# mavenLocal writes no checksum sidecars and this unsigned tree needs both flags
# (omit --allow-unsigned if you published it with the signing env above)
bash scripts/verify-release.sh --repo /tmp/ui-components-m2 --allow-unsigned --allow-missing-checksums

# Central bundle dry-run (builds build/central-publishing-bundle.zip; no token, no upload)
bash scripts/central-portal-upload.sh --dry-run
```

Remove `android/build/staging-deploy` before publishing a different
`kitVersion` (verification and the dry-run reject leftover version/module
directories).

Windows PowerShell uses `.\gradlew.bat` and
`pwsh -File scripts/verify-release.ps1 -Tag android-v0.1.0` (add
`-AllowUnsigned` for the unsigned CI smoke, `-AllowMissingChecksums` for a
`mavenLocal` tree; `-GpgVerify` verifies `.asc` against the caller's keyring).
`verify-release.sh` can be run from Git Bash or WSL; it parses `.module` JSON
with `node` or `python3`, hashes with `md5sum`/`sha1sum`/`sha256sum`/`sha512sum`,
and `--gpg-verify` requires `gpg` with the signing public key in `GNUPGHOME`.
The original local proof used an ephemeral throwaway key generated under the
session temp directory and deleted afterwards. The live `android-v0.1.0`
release was then approved and executed with the operator-custodied release key
and Central Portal token described below; no key, token or passphrase belongs
in this repository or any consumer build.

### Release flow (Central Publisher Portal, `USER_MANAGED`)

OSSRH is retired (2025-06-30); Central accepts uploads through the Central
Publisher Portal API only. There is no official Gradle publishing plugin and no
OIDC/Sigstore trusted-publishing assumption: the flow uses the Portal user
token plus the PGP key that signs the artifacts. This repo drives the Portal
API staging flow directly with `android/scripts/central-portal-upload.sh`
(`POST /api/v1/publisher/upload?publishingType=USER_MANAGED&name=...`,
`Authorization: Bearer base64(user:token)`, then
`GET /api/v1/publisher/status?id=...` until `VALIDATED`); JReleaser 1.27.0 is
not required for this proof and no JReleaser config is committed.

**Live release `0.1.0` (published 2026-12-24, human-gated):**

- Release tag: annotated `android-v0.1.0` at ui-components `e625d1f`
  (`kitVersion=0.1.0`).
- Central deployment: `17cc6c14-8240-4db9-9dbf-fc9ac9291b8a` (PUBLISHED via
  the Central Portal `USER_MANAGED` flow after manual Publish).
- Coordinates: `io.github.jakeperalta7.uicomponents:{tokens,kit}:0.1.0`.
- Release PGP key: primary `D029DB1C1A45D41AECB9B583BB64C3F5CD029787`,
  signing subkey `7E900E149F82FEF29A2CB793CBDD775D0B1E9FB5`.
- Anonymous repo1 resolution verified: POM, Gradle Module Metadata, AAR,
  sources jar and javadoc jar all resolve without credentials; 40/40 checksum
  files matched and 10/10 PGP signatures verified.

Human-gated release contract (required for every release; nothing publishes
automatically):

1. Keep the `io.github.jakeperalta7` namespace confirmed in Central Portal;
   custody the Portal user token and PGP release key outside this repo and
   keep the public key published to a keyserver
   (`keyserver.ubuntu.com`/`keys.openpgp.org`).
2. Keep the GitHub environment `android-maven-central` with **required
   reviewers** and a deployment tag rule limited to `android-v*`; store
   `CENTRAL_PORTAL_USERNAME`, `CENTRAL_PORTAL_TOKEN`,
   `ORG_GRADLE_PROJECT_signingKey`, `ORG_GRADLE_PROJECT_signingPassword` as
   environment secrets only. Protect `android-v*` tags.
3. After separate human approval, push the `android-v<kitVersion>` tag. The
   tag-only `.github/workflows/android-publish.yml` job verifies
   `tag == kitVersion`, runs `:tokens:test :tokens:assembleDebug :kit:test
   :kit:assembleDebug :kit:lintDebug`, signs and stages the release to
   `android/build/staging-deploy` (clean directory for each new version),
   runs `scripts/verify-release.sh --tag "$GITHUB_REF_NAME"`, builds the
   bundle, runs verification again before uploading it with
   `publishingType=USER_MANAGED`, and polls until `VALIDATED`.
4. A human reviews the validated deployment in
   `https://central.sonatype.com/publishing/deployments` and clicks Publish in
   the Portal. The script/workflow never publishes automatically. Afterwards
   verify anonymous resolution, checksums and signatures for the released
   `io.github.jakeperalta7.uicomponents:{tokens,kit}:<version>`, then bump
   consumers (one consumer at a time, exact pin + verification metadata).
   Snapshots are not supported by this release flow.

### Consuming the published AARs

```kotlin
// Host app build.gradle.kts (Maven Central; exact pin, no submodule needed)
dependencies {
    implementation("io.github.jakeperalta7.uicomponents:kit:0.1.0") // brings :tokens transitively
}
```

- Consumers need no credentials: Maven Central is anonymous. Gradle consumes
  the `.module` (variant-aware); Maven consumes the POM. Hosts keep their own
  Compose BOM (`implementation(platform("androidx.compose:compose-bom:<v>"))`)
  to align Compose transitives; this library no longer publishes a BOM import,
  and its `api` Compose dependencies carry explicit versions. Requirements:
  `minSdk 24`, JVM 17 bytecode, Compose UI/foundation 1.13.0 and Material3
  1.5.0 (or host BOM alignment), `androidx.core:core-ktx` 1.19.1 at runtime.
- **Verification contract (committed metadata + keyring):** release
  `android-v0.1.0` (`0.1.0`) is live, so each Android host that consumes it
  commits:
  - `gradle/verification-metadata.xml` plus
    `gradle/verification-keyring.keys`, bootstrapped with resolving gate
    tasks, **not `help`** (which may miss resolving Android configurations):
    `./gradlew --write-verification-metadata sha256,pgp --export-keys
    assembleDebug lintDebug testDebugUnitTest` (substitute the host's real gate
    tasks). Review the bootstrapped entries; never trust repositories blindly.
  - a `<trusted-key>` entry scoped to
    `group="io.github.jakeperalta7.uicomponents"` that accounts for the
    signing subkey as well as the primary key: include
    `id="D029DB1C1A45D41AECB9B583BB64C3F5CD029787"` (primary) and/or
    `id="7E900E149F82FEF29A2CB793CBDD775D0B1E9FB5"` (signing subkey) as needed
    for Gradle key matching; the version is stripped from the group/id.
  - `<trusted-artifacts>` entries allowing `-sources.jar` and `-javadoc.jar`
    so IDE sync and source attachment do not fail verification.
  - Gradle dependency verification stays enabled in CI; never pass
    `--dependency-verification=off` in CI. Checksums and PGP signatures are
    enforced for the published coordinates, and consumers need no credentials.
- **Current host status:** Dispatch consumes the published `0.1.0` artifacts
  as an exact pin (EAB-136; local Dispatch main `f353b87`). Committing
  Dispatch's `gradle/verification-metadata.xml` and
  `gradle/verification-keyring.keys` is currently an operator-approved
  **deferred follow-up**; until it lands, Gradle verification is not enforced
  for these artifacts in Dispatch CI.
- **Local development override (`-PuseLocalKit`):** strictly opt-in,
  local-only development path (never CI, never committed as the release path;
  CI always resolves the exact published artifact under verification
  metadata). For iterating against a local ui-components checkout, a host may
  opt in to a composite build in its `settings.gradle.kts`:

  ```kotlin
  // Consumer settings.gradle.kts -- local development only
  if (providers.gradleProperty("useLocalKit").isPresent) {
      includeBuild("../ui-components/android") {
          dependencySubstitution {
              substitute(module("io.github.jakeperalta7.uicomponents:kit")).using(project(":kit"))
              substitute(module("io.github.jakeperalta7.uicomponents:tokens")).using(project(":tokens"))
          }
      }
  }
  ```

  Run only with `-PuseLocalKit` (for example `./gradlew -PuseLocalKit
  assembleDebug`); omit it in CI so the exact published artifact and
  verification metadata govern. Included builds are configuration-isolated
  and the host build's verification metadata still applies.

## Scope and phases

Stage A (landed) generated the Kotlin token layer from the DTCG source with
parity and contrast gates. Stage B's first slice added the generic
presentational `:kit` module (theme, primitives, states, JVM tests) built on
`:tokens`; maintenance added the Robolectric Compose UI test harness and moved
`EcosystemTextField` onto the state-based `TextFieldState`/`OutputTransformation`
API with a compat overload. The human-gated `android-v0.1.0` release (`0.1.0`)
was published to Maven Central on 2026-12-24 (deployment
`17cc6c14-8240-4db9-9dbf-fc9ac9291b8a`, anonymous repo1 resolution, checksums
and signatures verified). Dispatch's Android companion consumes the
exact-pinned `0.1.0` artifacts (EAB-136; local Dispatch main `f353b87`),
keeping its amber accent as an `AccentScale` and its domain composites
app-owned.

Remaining phases: commit Dispatch's Gradle verification metadata and keyring
(currently an operator-approved deferred follow-up) using the gate-task
bootstrap above, keeping `--dependency-verification` enabled and
`-PuseLocalKit` local-only/never CI. A second Android consumer revisits the
kit's API and release-cadence decision; the consumption contract is recorded
in hub ADR 0028 and the typed `edges:` entry in `repos.yaml`.
