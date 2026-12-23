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
    WCAG contrast pairs.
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
collapses every animated duration to the reduced value.

## Build

The build needs Android Studio's JBR and the Studio-managed SDK (platform
`android-37.1`, build-tools `37.0.0`):

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd android
.\gradlew.bat :tokens:test :tokens:assembleDebug
```

From the repository root, `pnpm check:tokens-android` is the freshness gate for
the generated Kotlin.
