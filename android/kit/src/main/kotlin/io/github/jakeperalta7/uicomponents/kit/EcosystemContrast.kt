package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.ui.graphics.Color
import io.github.jakeperalta7.uicomponents.tokens.HslColor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * WCAG 2 relative-luminance contrast helpers.
 *
 * The theme uses them to strengthen the high-contrast palette and the test
 * suite uses them to gate every foreground/background pair. Host apps can use
 * them to check their own [io.github.jakeperalta7.uicomponents.tokens.AccentScale]
 * before passing it to [EcosystemTheme].
 */
public object EcosystemContrast {
    /** WCAG relative luminance of [color] (0 = black, 1 = white). */
    public fun relativeLuminance(color: Color): Double {
        fun channel(value: Float): Double {
            val v = value.toDouble()
            return if (v <= 0.03928) v / 12.92 else ((v + 0.055) / 1.055).pow(2.4)
        }
        return 0.2126 * channel(color.red) +
            0.7152 * channel(color.green) +
            0.0722 * channel(color.blue)
    }

    /** WCAG relative luminance of [color], converted from its exact HSL channels. */
    public fun relativeLuminance(color: HslColor): Double = relativeLuminance(color.color)

    /** WCAG contrast ratio between two opaque colors (1..21). */
    public fun ratio(first: Color, second: Color): Double {
        val a = relativeLuminance(first)
        val b = relativeLuminance(second)
        return (max(a, b) + 0.05) / (min(a, b) + 0.05)
    }

    /** WCAG contrast ratio between two token colors. */
    public fun ratio(first: HslColor, second: HslColor): Double = ratio(first.color, second.color)

    /**
     * Whether the pair meets [minimum]: 4.5 for normal text, 3 for large text
     * and non-text UI (WCAG 2.2 AA).
     */
    public fun passes(first: Color, second: Color, minimum: Double): Boolean =
        ratio(first, second) >= minimum
}

/**
 * Moves [this] color toward black or white until it reaches [minimum]
 * contrast against [against], or the extreme is reached. Only the
 * high-contrast palette calls this.
 */
internal fun Color.ensureContrast(
    against: Color,
    minimum: Double,
    step: Float = 0.025f,
): Color {
    if (EcosystemContrast.ratio(this, against) >= minimum) return this
    // Pick the extreme with the better achievable contrast so a mid-tone
    // background always gets a readable foreground.
    val target = if (
        EcosystemContrast.ratio(Color.Black, against) >=
        EcosystemContrast.ratio(Color.White, against)
    ) {
        Color.Black
    } else {
        Color.White
    }
    var fraction = 0f
    while (fraction < 1f) {
        fraction = (fraction + step).coerceAtMost(1f)
        val candidate = androidx.compose.ui.graphics.lerp(this, target, fraction)
        if (EcosystemContrast.ratio(candidate, against) >= minimum) return candidate
    }
    return target
}
