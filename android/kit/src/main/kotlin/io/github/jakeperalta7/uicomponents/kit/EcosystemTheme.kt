package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ProvidableCompositionLocal
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import io.github.jakeperalta7.uicomponents.tokens.AccentScale
import io.github.jakeperalta7.uicomponents.tokens.TokenMode

/** The current [EcosystemColors]; provided once by [EcosystemTheme]. */
public val LocalEcosystemColors: ProvidableCompositionLocal<EcosystemColors> =
    staticCompositionLocalOf { EcosystemPalette.resolve(dark = false) }

/** The current [EcosystemTypography]; provided once by [EcosystemTheme]. */
public val LocalEcosystemTypography: ProvidableCompositionLocal<EcosystemTypography> =
    staticCompositionLocalOf { EcosystemTypography() }

/** The current [EcosystemShapes]; provided once by [EcosystemTheme]. */
public val LocalEcosystemShapes: ProvidableCompositionLocal<EcosystemShapes> =
    staticCompositionLocalOf { EcosystemShapes() }

/** The current [EcosystemSpacing]; provided once by [EcosystemTheme]. */
public val LocalEcosystemSpacing: ProvidableCompositionLocal<EcosystemSpacing> =
    staticCompositionLocalOf { EcosystemSpacing() }

/** The current [EcosystemTokens]; provided once by [EcosystemTheme]. */
public val LocalEcosystemTokens: ProvidableCompositionLocal<EcosystemTokens> =
    staticCompositionLocalOf { EcosystemTokens() }

/** Whether decorative animation should be skipped; provided by [EcosystemTheme]. */
public val LocalReduceMotion: ProvidableCompositionLocal<Boolean> =
    staticCompositionLocalOf { false }

/** Whether the high-contrast palette is active; provided by [EcosystemTheme]. */
public val LocalHighContrast: ProvidableCompositionLocal<Boolean> =
    staticCompositionLocalOf { false }

/**
 * The app's single theme, applied once at the root and never per screen.
 *
 * Inputs are the app [accent] (the only token an app may override), the
 * light/dark mode and the accessibility policies. Dynamic color is
 * intentionally absent: the wallpaper palette would replace the app identity.
 *
 * [highContrast] and [reduceMotion] default to the live Android accessibility
 * settings via [rememberHighContrast] and [rememberReduceMotion]; pass explicit
 * values in previews or tests.
 */
@Composable
public fun EcosystemTheme(
    accent: AccentScale = AccentScale.Default,
    darkTheme: Boolean = isSystemInDarkTheme(),
    highContrast: Boolean = rememberHighContrast(),
    reduceMotion: Boolean = rememberReduceMotion(),
    content: @Composable () -> Unit,
) {
    val colors = remember(darkTheme, highContrast, accent) {
        EcosystemPalette.resolve(dark = darkTheme, highContrast = highContrast, accent = accent)
    }
    val typography = remember { EcosystemTypography() }
    val shapes = remember { EcosystemShapes() }
    val spacing = remember { EcosystemSpacing() }
    val tokens = remember(darkTheme, highContrast, reduceMotion) {
        EcosystemTokens(
            mode = if (darkTheme) TokenMode.Dark else TokenMode.Light,
            highContrast = highContrast,
            reduceMotion = reduceMotion,
        )
    }
    EcosystemSystemBarAppearance(isDark = darkTheme)
    CompositionLocalProvider(
        LocalEcosystemColors provides colors,
        LocalEcosystemTypography provides typography,
        LocalEcosystemShapes provides shapes,
        LocalEcosystemSpacing provides spacing,
        LocalEcosystemTokens provides tokens,
        LocalReduceMotion provides reduceMotion,
        LocalHighContrast provides highContrast,
    ) {
        MaterialTheme(
            colorScheme = remember(colors) { colors.toColorScheme() },
            typography = typography.material,
            shapes = shapes.material,
            content = content,
        )
    }
}

/** Design-system accessors: `EcosystemTheme.colors`, `EcosystemTheme.spacing`, ... */
public object EcosystemTheme {
    public val colors: EcosystemColors
        @Composable @ReadOnlyComposable get() = LocalEcosystemColors.current

    public val typography: EcosystemTypography
        @Composable @ReadOnlyComposable get() = LocalEcosystemTypography.current

    public val shapes: EcosystemShapes
        @Composable @ReadOnlyComposable get() = LocalEcosystemShapes.current

    public val spacing: EcosystemSpacing
        @Composable @ReadOnlyComposable get() = LocalEcosystemSpacing.current

    public val tokens: EcosystemTokens
        @Composable @ReadOnlyComposable get() = LocalEcosystemTokens.current

    public val reduceMotion: Boolean
        @Composable @ReadOnlyComposable get() = LocalReduceMotion.current

    public val highContrast: Boolean
        @Composable @ReadOnlyComposable get() = LocalHighContrast.current
}
