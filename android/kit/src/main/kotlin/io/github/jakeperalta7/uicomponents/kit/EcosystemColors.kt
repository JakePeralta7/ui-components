package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import io.github.jakeperalta7.uicomponents.tokens.AccentScale
import io.github.jakeperalta7.uicomponents.tokens.DarkColors
import io.github.jakeperalta7.uicomponents.tokens.LightColors

/**
 * The kit's semantic colors for one theme state, beyond the roles Material 3
 * has names for: the neutral surface ladder, the text ladder, the
 * control-vs-decorative border split, the app accent and the generic tone
 * containers.
 *
 * Every value derives from the generated DTCG token layer
 * (`io.github.jakeperalta7.uicomponents.tokens`) plus the app's
 * [AccentScale]; the kit hardcodes no app colors. Material roles remain
 * available through `MaterialTheme`.
 *
 * [danger] is normalized during palette resolution so destructive text/icons
 * and the Material error role meet 4.5:1 on both [surface] and [canvas] in
 * light and dark modes. [success] and [warning] retain their token 500 values
 * and are not guaranteed to meet text contrast on surfaces; kit text uses the
 * matching on-container colors instead.
 *
 * [hairline] is decorative (row dividers, card edges); [controlBorder] is the
 * boundary of interactive controls and keeps at least 3:1 against surfaces.
 */
@Immutable
public data class EcosystemColors(
    public val isDark: Boolean,
    public val highContrast: Boolean,
    public val canvas: Color,
    public val surface: Color,
    public val surfaceMuted: Color,
    public val surfaceInset: Color,
    public val text: Color,
    public val textMuted: Color,
    public val textFaint: Color,
    public val hairline: Color,
    public val controlBorder: Color,
    public val focus: Color,
    public val accent: Color,
    public val onAccent: Color,
    public val accentContainer: Color,
    public val onAccentContainer: Color,
    public val accentInverse: Color,
    public val success: Color,
    public val successContainer: Color,
    public val onSuccessContainer: Color,
    public val warning: Color,
    public val warningContainer: Color,
    public val onWarningContainer: Color,
    public val danger: Color,
    public val dangerContainer: Color,
    public val onDangerContainer: Color,
    public val neutralContainer: Color,
    public val onNeutralContainer: Color,
    public val scrim: Color,
) {
    /** A [alpha] tint of [color] over [surface], for quiet fills. */
    public fun tint(color: Color, alpha: Float = 0.12f): Color =
        color.copy(alpha = alpha).compositeOver(surface)

    /** The container/content pair for [tone]. */
    public fun tone(tone: EcosystemTone): EcosystemToneColors = when (tone) {
        EcosystemTone.Neutral -> EcosystemToneColors(neutralContainer, onNeutralContainer)
        EcosystemTone.Accent -> EcosystemToneColors(accentContainer, onAccentContainer)
        EcosystemTone.Success -> EcosystemToneColors(successContainer, onSuccessContainer)
        EcosystemTone.Warning -> EcosystemToneColors(warningContainer, onWarningContainer)
        EcosystemTone.Danger -> EcosystemToneColors(dangerContainer, onDangerContainer)
    }
}

/**
 * Resolves the light, dark and high-contrast palettes from the generated token
 * layer and an app accent. Pure functions: no Android or Compose runtime is
 * needed, so the whole matrix is unit-testable.
 */
public object EcosystemPalette {
    /** The light palette. [accent] defaults to the shared [AccentScale.Default]. */
    public fun light(accent: AccentScale = AccentScale.Default): EcosystemColors {
        val a = accent.light
        val danger = LightColors.danger500.color
            .ensureContrast(LightColors.bgSurface.color, 4.5)
            .ensureContrast(LightColors.bgApp.color, 4.5)
        return EcosystemColors(
            isDark = false,
            highContrast = false,
            canvas = LightColors.bgApp.color,
            surface = LightColors.bgSurface.color,
            surfaceMuted = LightColors.bgMuted.color,
            surfaceInset = LightColors.bgInset.color,
            text = LightColors.fgDefault.color,
            textMuted = LightColors.fgMuted.color,
            textFaint = LightColors.fgFaint.color,
            hairline = LightColors.borderDefault.color,
            controlBorder = LightColors.borderControl.color,
            focus = LightColors.borderFocus.color,
            accent = a.accent500,
            onAccent = a.accentFg,
            accentContainer = a.accent50,
            onAccentContainer = a.accent700,
            accentInverse = accent.dark.accent500,
            success = LightColors.success500.color,
            successContainer = LightColors.success50.color,
            onSuccessContainer = LightColors.success700.color,
            warning = LightColors.warning500.color,
            warningContainer = LightColors.warning50.color,
            onWarningContainer = LightColors.warning700.color,
            danger = danger,
            dangerContainer = LightColors.danger50.color,
            onDangerContainer = LightColors.danger700.color,
            neutralContainer = LightColors.bgMuted.color,
            onNeutralContainer = LightColors.fgMuted.color,
            scrim = LightColors.overlayScrim.color,
        )
    }

    /** The dark palette. [accent] defaults to the shared [AccentScale.Default]. */
    public fun dark(accent: AccentScale = AccentScale.Default): EcosystemColors {
        val a = accent.dark
        val danger = DarkColors.danger500.color
            .ensureContrast(DarkColors.bgSurface.color, 4.5)
            .ensureContrast(DarkColors.bgApp.color, 4.5)
        return EcosystemColors(
            isDark = true,
            highContrast = false,
            canvas = DarkColors.bgApp.color,
            surface = DarkColors.bgSurface.color,
            surfaceMuted = DarkColors.bgMuted.color,
            surfaceInset = DarkColors.bgInset.color,
            text = DarkColors.fgDefault.color,
            textMuted = DarkColors.fgMuted.color,
            textFaint = DarkColors.fgFaint.color,
            hairline = DarkColors.borderDefault.color,
            controlBorder = DarkColors.borderControl.color,
            focus = DarkColors.borderFocus.color,
            accent = a.accent500,
            onAccent = a.accentFg,
            accentContainer = a.accent50,
            onAccentContainer = a.accent700,
            accentInverse = accent.light.accent500,
            success = DarkColors.success500.color,
            successContainer = DarkColors.success50.color,
            onSuccessContainer = DarkColors.success700.color,
            warning = DarkColors.warning500.color,
            warningContainer = DarkColors.warning50.color,
            onWarningContainer = DarkColors.warning700.color,
            danger = danger,
            dangerContainer = DarkColors.danger50.color,
            onDangerContainer = DarkColors.danger700.color,
            neutralContainer = DarkColors.bgMuted.color,
            onNeutralContainer = DarkColors.fgMuted.color,
            scrim = DarkColors.overlayScrim.color,
        )
    }

    /**
     * The palette for [dark], optionally strengthened for high contrast.
     *
     * High contrast is a generic, token-preserving transformation: text and
     * on-container colors are moved toward the nearest extreme until they pass
     * WCAG AA (text 7:1 against the canvas, on-colors 4.5:1, borders 3:1).
     * Apps can request it from the Android accessibility settings with
     * [rememberHighContrast].
     */
    public fun resolve(
        dark: Boolean,
        highContrast: Boolean = false,
        accent: AccentScale = AccentScale.Default,
    ): EcosystemColors {
        val base = if (dark) dark(accent) else light(accent)
        return if (highContrast) base.withHighContrast() else base
    }
}

private fun EcosystemColors.withHighContrast(): EcosystemColors = copy(
    highContrast = true,
    text = text.ensureContrast(canvas, 7.0),
    textMuted = textMuted.ensureContrast(canvas, 4.5).ensureContrast(surface, 4.5),
    textFaint = textFaint.ensureContrast(canvas, 4.5).ensureContrast(surface, 4.5),
    hairline = hairline.ensureContrast(surface, 3.0),
    controlBorder = controlBorder.ensureContrast(surface, 3.0),
    focus = focus.ensureContrast(canvas, 3.0),
    onAccent = onAccent.ensureContrast(accent, 4.5),
    onAccentContainer = onAccentContainer.ensureContrast(accentContainer, 4.5),
    onSuccessContainer = onSuccessContainer.ensureContrast(successContainer, 4.5),
    onWarningContainer = onWarningContainer.ensureContrast(warningContainer, 4.5),
    onDangerContainer = onDangerContainer.ensureContrast(dangerContainer, 4.5),
    onNeutralContainer = onNeutralContainer.ensureContrast(neutralContainer, 4.5),
)

/**
 * Maps the semantic palette onto a *complete* Material 3 scheme: every
 * container role is set and `surfaceTint` is transparent, so Material never
 * paints a tonal-elevation tint that would drift away from the app accent.
 * Dynamic color is deliberately not used anywhere.
 */
public fun EcosystemColors.toColorScheme(): ColorScheme {
    val base = if (isDark) darkColorScheme() else lightColorScheme()
    val focusContainer = focus.copy(alpha = 0.12f).compositeOver(surface)
    // The palette has no guaranteed opposite for these two roles, so pick the
    // token-derived text that actually contrasts best.
    val onFocus = bestOn(focus, LightColors.bgSurface.color, DarkColors.bgApp.color)
    val onDanger = bestOn(danger, LightColors.bgSurface.color, DarkColors.bgApp.color)
    return base.copy(
        primary = accent,
        onPrimary = onAccent,
        primaryContainer = accentContainer,
        onPrimaryContainer = onAccentContainer,
        inversePrimary = accentInverse,
        secondary = textMuted,
        onSecondary = surface,
        secondaryContainer = surfaceMuted,
        onSecondaryContainer = text,
        tertiary = focus,
        onTertiary = onFocus,
        tertiaryContainer = focusContainer,
        onTertiaryContainer = text,
        background = canvas,
        onBackground = text,
        surface = surface,
        onSurface = text,
        surfaceVariant = surfaceMuted,
        onSurfaceVariant = textMuted,
        surfaceTint = Color.Transparent,
        inverseSurface = text,
        inverseOnSurface = canvas,
        error = danger,
        onError = onDanger,
        errorContainer = dangerContainer,
        onErrorContainer = onDangerContainer,
        outline = controlBorder,
        outlineVariant = hairline,
        scrim = scrim,
        surfaceBright = if (isDark) surfaceInset else surface,
        surfaceDim = if (isDark) canvas else surfaceInset,
        surfaceContainerLowest = surface,
        surfaceContainerLow = if (isDark) surface else canvas,
        surfaceContainer = surfaceMuted,
        surfaceContainerHigh = surfaceMuted,
        surfaceContainerHighest = surfaceInset,
    )
}

/** The better-contrasting of [first]/[second] on [background]. */
private fun bestOn(background: Color, first: Color, second: Color): Color =
    if (
        EcosystemContrast.ratio(first, background) >=
        EcosystemContrast.ratio(second, background)
    ) {
        first
    } else {
        second
    }
