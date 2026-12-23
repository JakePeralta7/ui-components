package io.github.jakeperalta7.uicomponents.tokens

import androidx.compose.ui.graphics.Color

/**
 * The only tokens an app may override, mirroring the web accent contract
 * (`--accent-50/100/500/600/700` and `--accent-fg`, in light and dark).
 */
public data class AccentColors(
    public val accent50: Color,
    public val accent100: Color,
    public val accent500: Color,
    public val accent600: Color,
    public val accent700: Color,
    public val accentFg: Color,
)

/**
 * An app-provided accent scale for one light and one dark mode.
 *
 * The shared design language owns every other token; apps (for example
 * Dispatch's amber) pass their own [AccentScale] instead of forking the token
 * source. [Default] is the library's blue accent generated from the DTCG source.
 */
public data class AccentScale(
    public val light: AccentColors,
    public val dark: AccentColors,
) {
    /** The accent colors for [mode]. */
    public fun colors(mode: TokenMode): AccentColors =
        when (mode) {
            TokenMode.Light -> light
            TokenMode.Dark -> dark
        }

    public companion object {
        /** The library's default accent (the web tokens' blue). */
        public val Default: AccentScale =
            AccentScale(
                light =
                    AccentColors(
                        accent50 = LightColors.accent50.color,
                        accent100 = LightColors.accent100.color,
                        accent500 = LightColors.accent500.color,
                        accent600 = LightColors.accent600.color,
                        accent700 = LightColors.accent700.color,
                        accentFg = LightColors.accentFg.color,
                    ),
                dark =
                    AccentColors(
                        accent50 = DarkColors.accent50.color,
                        accent100 = DarkColors.accent100.color,
                        accent500 = DarkColors.accent500.color,
                        accent600 = DarkColors.accent600.color,
                        accent700 = DarkColors.accent700.color,
                        accentFg = DarkColors.accentFg.color,
                    ),
            )
    }
}
