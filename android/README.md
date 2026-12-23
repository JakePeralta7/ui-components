# Android design system

Android build for the shared design tokens and the Compose kit. The web
library stays at the repository root; this directory is a separate Gradle
build so the DTCG source can be compiled and tested on the JVM.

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
  `io.github.jakeperalta7.uicomponents.kit`. Depends on `api(project(":tokens"))`
  and the Compose BOM's `ui`, `foundation`, `material3` and `core-ktx`.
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
  - `EcosystemIcons.kt` -- the few generic icons the primitives need, as local
    1.8 dp round-stroke `ImageVector`s on a 24 dp grid (no
    `material-icons-extended`, no brand mark). The expanded shared icon set
    remains a follow-up.
  - `src/test/kotlin/...` -- JVM tests for the palette/ColorScheme contrast
    matrix (light/dark/high-contrast, default and overridden accent), the
    typography/shape/spacing/token mappings, icon instantiation/path data, and
    the pure helpers.
- `gradle/libs.versions.toml` -- single source of dependency versions.
- `gradle/wrapper/` -- Gradle 9.8.2 wrapper (same as the ecosystem Android apps).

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

## Shared vs app-owned

| Layer | Shared (`:kit`) | App-owned |
| --- | --- | --- |
| Design tokens | Every semantic token from the DTCG source | The accent scale and brand assets |
| Theme | `EcosystemTheme` resolver, Material 3 scheme, system bars, insets | App name, launcher/splash, illustrations |
| Primitives | Scaffold/content wrapper, top bar, rows, buttons, fields, chip/badge/pill/avatar/key badge, states | Domain composites (status/priority/due mapping), feature screens |
| Platform helpers | Edge-to-edge insets, high-contrast/reduce-motion detection, tone palette | User-facing strings/localization, navigation, ViewModels, deep links |
| Icons | Generic 1.8 dp round-stroke line icons needed by the primitives; expanded set follow-up | Brand mark and app-only icons |

The kit ships **no user-facing English copy**: callers pass localized
strings/resources (`EcosystemLoadingState(label = ...)`,
`EcosystemBackButton(contentDescription = ...)`, `EcosystemErrorState(title,
message, ...)`) or content slots. Tones are generic
(`Neutral/Accent/Success/Warning/Danger`); an app maps its own statuses onto
them. Interactive primitives, filter pills, the error-banner retry, and the
text field enforce the 48 dp touch-target floor; `touchTarget` and
`rowMinHeight` are literal accessibility floors, not spacing-token values.

## Mapping

The generator header documents the full representation table. In short:

| DTCG representation | Kotlin |
| --- | --- |
| `hsl-channels` | `HslColor(h, s%, l%)`; `.color` maps to Compose `Color.hsl(h, s/100, l/100)` |
| `css-var-reference` | alias getter to the referenced token, resolved per mode |
| `dimension` (`rem`) | `Dp` (1rem = 16dp), or `TextUnit` sp for typography (1rem = 16sp) |
| `dimension` (`em`) | tracking factor `Float` (relative to font size) |
| `font-family` / `font-weight` | `FontStack` / `Int` |
| `duration` | `Int` milliseconds |
| `cubic-bezier` | `Easing(x1, y1, x2, y2)` (the kit maps it to `CubicBezierEasing`) |
| `number` | `Int` (z-index) |
| `shadow` | `TokenShadow(listOf(ShadowLayer(...)))` |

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

| Component | Pin | Note |
| --- | --- | --- |
| Gradle wrapper | 9.8.2 | Same as the ecosystem Android apps. |
| Android Gradle Plugin | 9.4.1 | `com.android.library` only; no build-logic in this stage. |
| Kotlin | **2.2.10** (AGP built-in) | The ecosystem matrix pins 2.4.21, but `org.jetbrains.kotlin.android` 2.4.21 is incompatible with AGP 9's new DSL (`android.newDsl=true`); the only bypass is the deprecated `android.newDsl=false`. This is a deliberate, tracked skew: revisit when AGP ships newer built-in Kotlin or AGP 10 removes the bypass. Verified through `:tokens:kotlinCompilerClasspath` -> `kotlin-compiler-embeddable:2.2.10`. |
| Compose compiler plugin | **2.2.10** | Must match the built-in Kotlin compiler, not the ecosystem's 2.4.21 pin. |
| Compose BOM | 2026.11.01 | `:tokens`: `ui-graphics` + `ui-unit`. `:kit`: `ui`, `foundation`, `material3`. |
| core-ktx | 1.19.1 | `:kit` only (window insets controller, main executor). |
| compileSdk / minSdk | 37.1 / 24 | Platform `android-37.1`. |
| JVM target | 17 | No toolchain and no JDK auto-download. |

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
the generated Kotlin; it runs in the web verify CI job (Node only, no Android
SDK). The Gradle build is local-only until an Android CI job lands.

## Scope and phases

Stage A (landed) generated the Kotlin token layer from the DTCG source with
parity and contrast gates. This change adds the first Stage B slice: the
generic presentational `:kit` module (theme, primitives, states, JVM tests)
built on `:tokens`. No app consumes it yet, and this stage deliberately adds
no Maven publishing, version tags, signing or Android CI job.

Remaining phases: migrate Dispatch's `:core` design/UI onto `:tokens`/`:kit`
(keeping its amber accent as an `AccentScale` and its domain composites
app-owned), then consume the kit as an exact-pinned AAR
(`includeBuild`/submodule only as a developer/offline fallback). AAR
consumption requires an ADR extending ADR 0026 and a typed `edges:` entry in
the hub's `repos.yaml`; those files are not changed here.
