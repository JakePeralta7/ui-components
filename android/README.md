# Android design system (Stage A)

Minimal Android build for the shared design tokens. The web library stays at
the repository root; this directory is a separate Gradle build so the DTCG
source can be compiled and tested on the JVM.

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
- `gradle/libs.versions.toml` -- single source of dependency versions.
- `gradle/wrapper/` -- Gradle 9.8.2 wrapper (same as the ecosystem Android apps).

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
| `cubic-bezier` | `Easing(x1, y1, x2, y2)` |
| `number` | `Int` (z-index) |
| `shadow` | `TokenShadow(listOf(ShadowLayer(...)))` |

Light is the base set; `DarkColors`/`DarkShadows` are fully resolved layered
views and `*Overrides` expose only the dark deltas. `ReducedMotionDurations`
collapses every animated duration to the reduced value (literal reduced-motion
durations stay literals; only references delegate).

Compose stores sRGB channels at 8-bit precision, so `HslColor.color` is
quantized (alpha `0.5` reads back as `0.5019608`). Use the `HslColor` channels
when exact values matter.

## Toolchain

| Component | Pin | Note |
| --- | --- | --- |
| Gradle wrapper | 9.8.2 | Same as the ecosystem Android apps. |
| Android Gradle Plugin | 9.4.1 | `com.android.library` only; no build-logic in this stage. |
| Kotlin | **2.2.10** (AGP built-in) | The ecosystem matrix pins 2.4.21, but `org.jetbrains.kotlin.android` 2.4.21 is incompatible with AGP 9's new DSL (`android.newDsl=true`); the only bypass is the deprecated `android.newDsl=false`. This is a deliberate, tracked skew: revisit when AGP ships newer built-in Kotlin or AGP 10 removes the bypass. Verified through `:tokens:kotlinCompilerClasspath` -> `kotlin-compiler-embeddable:2.2.10`. |
| Compose BOM | 2026.11.01 | `ui-graphics` + `ui-unit` only. |
| compileSdk / minSdk | 37.1 / 24 | Platform `android-37.1`. |
| JVM target | 17 | No toolchain and no JDK auto-download. |

## Build

The build needs Android Studio's JBR and the Studio-managed SDK (platform
`android-37.1`, build-tools `37.0.0`):

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd android
.\gradlew.bat :tokens:test :tokens:assembleDebug :tokens:lintDebug
```

From the repository root, `pnpm check:tokens-android` is the freshness gate for
the generated Kotlin; it runs in the web verify CI job (Node only, no Android
SDK). The Gradle `:tokens` build is local-only until an Android CI job lands.

## Stage A scope

The research note scoped Stage A to Dispatch `:core`; this module instead starts
the shared token layer in `ui-components`, the design-language authority, so the
DTCG source and its parity/contrast gates stay in one repository. No app
consumes it yet, and this stage deliberately adds no kit, publishing, signing or
Android CI job.

Stage B (an app consuming the AAR) requires an ADR extending ADR 0026 and a
typed `edges:` entry in the hub's `repos.yaml`; those files are not changed
here.
