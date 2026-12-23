package io.github.jakeperalta7.uicomponents.tokens

import androidx.compose.ui.graphics.Color

/**
 * An HSL channel triple exactly as the DTCG source stores it (`hue saturation% lightness%`).
 *
 * The web tokens keep the channels verbatim so consumers can compose
 * `hsl(var(--name) / alpha)`; this holder does the same on Android. [color] maps the
 * channels to Compose [Color.hsl], whose saturation and lightness parameters are
 * fractions in `0..1` (unlike the percentages in the source).
 *
 * Compose stores sRGB channels at 8-bit precision, so the returned [Color] is
 * quantized (for example alpha `0.5` reads back as `0.5019608`). When exact channels
 * matter, keep the [HslColor] itself and only convert at the drawing boundary.
 */
public data class HslColor(
    public val hue: Float,
    public val saturationPercent: Float,
    public val lightnessPercent: Float,
) {
    init {
        require(hue in 0f..360f) { "hue must be in 0..360, was $hue" }
        require(saturationPercent in 0f..100f) {
            "saturationPercent must be in 0..100, was $saturationPercent"
        }
        require(lightnessPercent in 0f..100f) {
            "lightnessPercent must be in 0..100, was $lightnessPercent"
        }
    }

    /** The opaque color, or the color composited with [alpha] (`0..1`). */
    public fun color(alpha: Float = 1f): Color =
        Color.hsl(hue, saturationPercent / 100f, lightnessPercent / 100f, alpha)

    /** The opaque color. */
    public val color: Color get() = color()
}
