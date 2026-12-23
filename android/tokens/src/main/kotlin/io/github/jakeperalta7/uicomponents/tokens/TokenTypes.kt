package io.github.jakeperalta7.uicomponents.tokens

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp

/** A CSS font stack: the families in priority order (the generic family included). */
public data class FontStack(public val families: List<String>) {
    init {
        require(families.isNotEmpty()) { "a font stack needs at least one family" }
    }

    /** The first (preferred) family. */
    public val primary: String get() = families.first()
}

/** Cubic-bezier control points; the kit maps these to `CubicBezierEasing`. */
public data class Easing(
    public val x1: Float,
    public val y1: Float,
    public val x2: Float,
    public val y2: Float,
)

/** One CSS box-shadow layer mapped to Compose units. */
public data class ShadowLayer(
    public val offsetX: Dp,
    public val offsetY: Dp,
    public val blur: Dp,
    public val spread: Dp,
    public val color: Color,
    public val inset: Boolean = false,
)

/** A CSS box-shadow list (multiple layers, in source order). */
public data class TokenShadow(public val layers: List<ShadowLayer>)

/** The two color-scheme modes the token source declares. */
public enum class TokenMode { Light, Dark }
