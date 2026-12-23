package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.runtime.Immutable
import io.github.jakeperalta7.uicomponents.tokens.DarkShadows
import io.github.jakeperalta7.uicomponents.tokens.Easing
import io.github.jakeperalta7.uicomponents.tokens.LightShadows
import io.github.jakeperalta7.uicomponents.tokens.MotionDurations
import io.github.jakeperalta7.uicomponents.tokens.MotionEasings
import io.github.jakeperalta7.uicomponents.tokens.TokenMode
import io.github.jakeperalta7.uicomponents.tokens.TokenShadow

/** Elevation levels the kit exposes, mapped to the generated shadow tokens. */
public enum class EcosystemElevation {
    Low,
    Medium,
    High,
    Overlay,
}

/**
 * Non-color tokens for the current theme: the token mode plus the
 * reduced-motion/high-contrast policy, with helpers that resolve generated
 * tokens into Compose values.
 */
@Immutable
public data class EcosystemTokens(
    public val mode: TokenMode = TokenMode.Light,
    public val highContrast: Boolean = false,
    public val reduceMotion: Boolean = false,
) {
    public val isDark: Boolean get() = mode == TokenMode.Dark

    /** [millis] collapsed to the reduced-motion duration when requested. */
    public fun duration(millis: Int): Int =
        if (reduceMotion) MotionDurations.motionReduced else millis

    public val easingStandard: CubicBezierEasing get() = MotionEasings.easeStandard.toCubicBezierEasing()
    public val easingEnter: CubicBezierEasing get() = MotionEasings.easeEnter.toCubicBezierEasing()
    public val easingExit: CubicBezierEasing get() = MotionEasings.easeExit.toCubicBezierEasing()
    public val easingEmphasized: CubicBezierEasing get() = MotionEasings.easeEmphasized.toCubicBezierEasing()

    /** The resolved shadow for [elevation] in the current mode. */
    public fun shadow(elevation: EcosystemElevation): TokenShadow = when (elevation) {
        EcosystemElevation.Low -> if (isDark) DarkShadows.tokenShadowSm else LightShadows.tokenShadowSm
        EcosystemElevation.Medium -> if (isDark) DarkShadows.tokenShadowMd else LightShadows.tokenShadowMd
        EcosystemElevation.High -> if (isDark) DarkShadows.tokenShadowLg else LightShadows.tokenShadowLg
        EcosystemElevation.Overlay ->
            if (isDark) DarkShadows.tokenShadowOverlay else LightShadows.tokenShadowOverlay
    }
}

/** Maps the DTCG cubic-bezier control points to a Compose easing. */
public fun Easing.toCubicBezierEasing(): CubicBezierEasing = CubicBezierEasing(x1, y1, x2, y2)
