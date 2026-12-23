package io.github.jakeperalta7.uicomponents.tokens

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * Proves the generated token layer compiles on the JVM and that the key values
 * match the DTCG source. The full source-to-Kotlin parity and the complete WCAG
 * pair matrix live in scripts/generate-android-tokens.test.mjs; this test pins
 * the Compose-side units and a representative contrast sample.
 */
class TokenValuesTest {
    private fun relativeLuminance(color: Color): Double {
        fun channel(value: Float): Double {
            val channel = value.toDouble()
            return if (channel <= 0.03928) channel / 12.92 else ((channel + 0.055) / 1.055).pow(2.4)
        }
        return 0.2126 * channel(color.red) + 0.7152 * channel(color.green) + 0.0722 * channel(color.blue)
    }

    private fun contrast(foreground: Color, background: Color): Double {
        val fg = relativeLuminance(foreground)
        val bg = relativeLuminance(background)
        return (max(fg, bg) + 0.05) / (min(fg, bg) + 0.05)
    }

    @Test
    fun `hsl channels map to Compose Color hsl`() {
        val red = HslColor(0f, 100f, 50f).color
        assertEquals(1f, red.red, 1e-6f)
        assertEquals(0f, red.green, 1e-6f)
        assertEquals(0f, red.blue, 1e-6f)
        assertEquals(1f, red.alpha, 1e-6f)

        val halfAlpha = HslColor(220f, 16f, 97.5f).color(alpha = 0.5f)
        // Compose Color packs sRGB channels into 8 bits, so alpha is quantized.
        assertEquals(0.5f, halfAlpha.alpha, 1f / 255f)
        assertEquals(HslColor(220f, 16f, 97.5f).color, halfAlpha.copy(alpha = 1f))
    }

    @Test
    fun `light and dark colors match the DTCG values`() {
        assertEquals(HslColor(220f, 16f, 97.5f), LightColors.bgApp)
        assertEquals(HslColor(0f, 0f, 100f), LightColors.bgSurface)
        assertEquals(HslColor(224f, 67f, 51f), LightColors.accent500)

        assertEquals(HslColor(228f, 14f, 6.5f), DarkColors.bgApp)
        assertEquals(HslColor(210f, 20f, 96f), DarkColors.fgDefault)
        assertEquals(HslColor(220f, 90f, 60f), DarkColors.accent500)
        // A light-only token is still resolved in the dark map.
        assertEquals(DarkColors.bgSurface, DarkColors.graphNodeBg)
    }

    @Test
    fun `aliases resolve to the referenced token`() {
        assertSame(LightColors.accentFg, LightColors.fgOnAccent)
        assertSame(LightColors.fgDefault, LightColors.fg)
        assertSame(DarkColors.accentFg, DarkColors.fgOnAccent)
        assertSame(MotionDurations.motionReduced, ReducedMotionDurations.motionFast)
    }

    @Test
    fun `typography dimensions map rem to sp`() {
        assertEquals(24f.sp, Typography.FontSizes.fontSizePageTitle)
        assertEquals(16f.sp, Typography.FontSizes.fontSizeBody)
        assertEquals(13f.sp, Typography.FontSizes.fontSizeLabel)
        assertEquals(24f.sp, Typography.LineHeights.lineHeightBody)
        assertEquals(600, Typography.FontWeights.fontWeightPageTitle)
        assertEquals(400, Typography.FontWeights.fontWeightBody)
        assertEquals(-0.011f, Typography.Tracking.trackingDisplay, 0f)
        assertEquals("sans-serif", Typography.FontStacks.fontSans.genericOrNull())
    }

    @Test
    fun `spacing radius and interaction dimensions map rem to dp`() {
        assertEquals(0.dp, Spacing.space0)
        assertEquals(16.dp, Spacing.space4)
        assertEquals(64.dp, Spacing.space16)
        assertEquals(44.dp, Sizes.sizeControlTouch)
        assertEquals(12.dp, Radii.tokenRadiusCard)
        assertEquals(2.dp, Interaction.focusRingWidth)
        assertEquals(10.dp, Interaction.scrollbarWidth)
    }

    @Test
    fun `motion and stacking tokens keep their numeric values`() {
        assertEquals(120, MotionDurations.motionFast)
        assertEquals(180, MotionDurations.motionBase)
        assertEquals(0, MotionDurations.motionReduced)
        assertEquals(Easing(0.4f, 0f, 0.2f, 1f), MotionEasings.easeStandard)
        assertEquals(Easing(0.16f, 1f, 0.3f, 1f), MotionEasings.easeEmphasized)
        assertEquals(0, ReducedMotionDurations.motionBase)
        assertEquals(60, ZIndex.zModal)
        assertEquals(80, ZIndex.zTooltip)
    }

    @Test
    fun `shadows keep layer structure`() {
        assertEquals(2, LightShadows.tokenShadowMd.layers.size)
        assertEquals(4.dp, LightShadows.tokenShadowMd.layers[0].offsetY)
        assertEquals(12.dp, LightShadows.tokenShadowMd.layers[0].blur)
        assertEquals((-2).dp, LightShadows.tokenShadowMd.layers[0].spread)
        assertTrue(DarkShadows.tokenShadowSm.layers[1].inset)
        assertEquals(1.dp, DarkShadows.tokenShadowSm.layers[1].offsetY)
    }

    @Test
    fun `accent scale defaults to the generated accent and accepts an app scale`() {
        assertEquals(LightColors.accent500.color, AccentScale.Default.light.accent500)
        assertEquals(DarkColors.accentFg.color, AccentScale.Default.dark.accentFg)
        assertEquals(AccentScale.Default.light, AccentScale.Default.colors(TokenMode.Light))
        assertEquals(AccentScale.Default.dark, AccentScale.Default.colors(TokenMode.Dark))

        val amber =
            AccentColors(
                accent50 = Color(0xFFFFF7E6),
                accent100 = Color(0xFFFFEDCC),
                accent500 = Color(0xFFF59E0B),
                accent600 = Color(0xFFD97706),
                accent700 = Color(0xFFB45309),
                accentFg = Color(0xFF1F1300),
            )
        val custom = AccentScale(light = amber, dark = amber)
        assertEquals(amber, custom.colors(TokenMode.Light))
        assertEquals(amber, custom.colors(TokenMode.Dark))
    }

    private fun assertContrast(label: String, foreground: Color, background: Color, minimum: Double) {
        val ratio = contrast(foreground, background)
        assertTrue("$label: $ratio < $minimum", ratio >= minimum)
    }

    private fun assertModePairs(
        mode: String,
        fgDefault: Color,
        bgApp: Color,
        fgMuted: Color,
        bgSurface: Color,
        accentFg: Color,
        accent500: Color,
        accent600: Color,
        borderFocus: Color,
        borderControl: Color,
    ) {
        assertContrast("$mode fg-default on bg-app", fgDefault, bgApp, 4.5)
        assertContrast("$mode fg-muted on bg-surface", fgMuted, bgSurface, 4.5)
        assertContrast("$mode accent-fg on accent-500", accentFg, accent500, 4.5)
        assertContrast("$mode accent-fg on accent-600", accentFg, accent600, 4.5)
        assertContrast("$mode border-focus on bg-app", borderFocus, bgApp, 3.0)
        assertContrast("$mode border-control on bg-app", borderControl, bgApp, 3.0)
        assertContrast("$mode border-control on bg-surface", borderControl, bgSurface, 3.0)
    }

    @Test
    fun `representative WCAG pairs pass in both modes`() {
        assertModePairs(
            "light",
            fgDefault = LightColors.fgDefault.color,
            bgApp = LightColors.bgApp.color,
            fgMuted = LightColors.fgMuted.color,
            bgSurface = LightColors.bgSurface.color,
            accentFg = LightColors.accentFg.color,
            accent500 = LightColors.accent500.color,
            accent600 = LightColors.accent600.color,
            borderFocus = LightColors.borderFocus.color,
            borderControl = LightColors.borderControl.color,
        )
        assertModePairs(
            "dark",
            fgDefault = DarkColors.fgDefault.color,
            bgApp = DarkColors.bgApp.color,
            fgMuted = DarkColors.fgMuted.color,
            bgSurface = DarkColors.bgSurface.color,
            accentFg = DarkColors.accentFg.color,
            accent500 = DarkColors.accent500.color,
            accent600 = DarkColors.accent600.color,
            borderFocus = DarkColors.borderFocus.color,
            borderControl = DarkColors.borderControl.color,
        )
        // Tightest non-text pair: light border-control on bg-app. The exact-channel
        // ratio is 3.0438 (margin 0.0438 over 3:1); 8-bit sRGB quantization gives
        // ~3.030 (margin 0.030). Dark is ~3.83. Keep the quantized floor pinned.
        assertTrue(
            "light border-control on bg-app stays above the quantized floor",
            contrast(LightColors.borderControl.color, LightColors.bgApp.color) >= 3.03,
        )
    }
}

/** Test-only helper: the generic family in the stack, if one is present. */
private fun FontStack.genericOrNull(): String? =
    families.firstOrNull { it in setOf("sans-serif", "serif", "monospace") }
