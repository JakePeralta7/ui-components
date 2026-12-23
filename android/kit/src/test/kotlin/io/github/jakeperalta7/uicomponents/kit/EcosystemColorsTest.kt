package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.material3.ColorScheme
import androidx.compose.ui.graphics.Color
import io.github.jakeperalta7.uicomponents.tokens.AccentColors
import io.github.jakeperalta7.uicomponents.tokens.AccentScale
import io.github.jakeperalta7.uicomponents.tokens.DarkColors
import io.github.jakeperalta7.uicomponents.tokens.HslColor
import io.github.jakeperalta7.uicomponents.tokens.LightColors
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class EcosystemColorsTest {
    /** A second, non-default accent (amber-like) to prove the override path. */
    private val customAccent = AccentScale(
        light = AccentColors(
            accent50 = HslColor(26f, 92f, 95f).color,
            accent100 = HslColor(26f, 90f, 88f).color,
            accent500 = HslColor(26f, 90f, 37f).color,
            accent600 = HslColor(26f, 90f, 31f).color,
            accent700 = HslColor(26f, 90f, 25f).color,
            accentFg = HslColor(0f, 0f, 100f).color,
        ),
        dark = AccentColors(
            accent50 = HslColor(38f, 60f, 12f).color,
            accent100 = HslColor(38f, 60f, 20f).color,
            accent500 = HslColor(38f, 85f, 45f).color,
            accent600 = HslColor(38f, 85f, 52f).color,
            accent700 = HslColor(38f, 90f, 55f).color,
            accentFg = HslColor(222f, 25f, 8f).color,
        ),
    )

    private val accents = listOf(AccentScale.Default, customAccent)
    private val modes = listOf(false, true)
    private val contrasts = listOf(false, true)

    @Test
    fun `light palette derives from the generated tokens and default accent`() {
        val colors = EcosystemPalette.resolve(dark = false)
        assertFalse(colors.isDark)
        assertFalse(colors.highContrast)
        assertEquals(LightColors.bgApp.color, colors.canvas)
        assertEquals(LightColors.bgSurface.color, colors.surface)
        assertEquals(LightColors.fgDefault.color, colors.text)
        assertEquals(LightColors.borderDefault.color, colors.hairline)
        assertEquals(AccentScale.Default.light.accent500, colors.accent)
        assertEquals(AccentScale.Default.light.accentFg, colors.onAccent)
        assertEquals(AccentScale.Default.dark.accent500, colors.accentInverse)
    }

    @Test
    fun `dark palette derives from the generated dark tokens`() {
        val colors = EcosystemPalette.resolve(dark = true)
        assertTrue(colors.isDark)
        assertEquals(DarkColors.bgApp.color, colors.canvas)
        assertEquals(DarkColors.fgDefault.color, colors.text)
        assertEquals(AccentScale.Default.dark.accent500, colors.accent)
        assertEquals(AccentScale.Default.light.accent500, colors.accentInverse)
        // Dark danger500 alone fails AA on dark surfaces; resolution lightens it.
        assertTrue(EcosystemContrast.ratio(colors.danger, colors.surface) >= 4.5)
        assertTrue(EcosystemContrast.ratio(colors.danger, colors.canvas) >= 4.5)
    }

    @Test
    fun `accent override replaces only the accent family`() {
        val default = EcosystemPalette.resolve(dark = false)
        val custom = EcosystemPalette.resolve(dark = false, accent = customAccent)
        assertEquals(customAccent.light.accent500, custom.accent)
        assertEquals(customAccent.light.accent50, custom.accentContainer)
        assertEquals(default.canvas, custom.canvas)
        assertEquals(default.text, custom.text)
        assertEquals(default.danger, custom.danger)
    }

    @Test
    fun `high contrast is a flag and strengthens text`() {
        for (dark in modes) {
            val normal = EcosystemPalette.resolve(dark = dark, highContrast = false)
            val high = EcosystemPalette.resolve(dark = dark, highContrast = true)
            assertTrue(high.highContrast)
            assertTrue(
                "text contrast must not drop in high contrast (dark=$dark)",
                EcosystemContrast.ratio(high.text, high.canvas) >=
                    EcosystemContrast.ratio(normal.text, normal.canvas),
            )
        }
    }

    @Test
    fun `every on colour pair meets aa in every mode and accent`() {
        for (dark in modes) {
            for (highContrast in contrasts) {
                for (accent in accents) {
                    val colors = EcosystemPalette.resolve(dark, highContrast, accent)
                    val label = "dark=$dark hc=$highContrast accent=${accent === customAccent}"
                    for (check in pairs(colors)) {
                        val minimum = if (highContrast) check.highContrastMinimum else check.minimum
                        val ratio = EcosystemContrast.ratio(check.foreground, check.background)
                        assertTrue(
                            "$label ${check.name}: $ratio < $minimum",
                            ratio >= minimum,
                        )
                    }
                }
            }
        }
    }

    @Test
    fun `material scheme maps the palette roles`() {
        val colors = EcosystemPalette.resolve(dark = true, accent = customAccent)
        val scheme = colors.toColorScheme()
        assertEquals(colors.accent, scheme.primary)
        assertEquals(colors.onAccent, scheme.onPrimary)
        assertEquals(colors.accentContainer, scheme.primaryContainer)
        assertEquals(colors.onAccentContainer, scheme.onPrimaryContainer)
        assertEquals(colors.canvas, scheme.background)
        assertEquals(colors.text, scheme.onBackground)
        assertEquals(colors.surface, scheme.surface)
        assertEquals(colors.text, scheme.onSurface)
        assertEquals(colors.danger, scheme.error)
        assertEquals(colors.dangerContainer, scheme.errorContainer)
        assertEquals(colors.onDangerContainer, scheme.onErrorContainer)
        assertEquals(colors.controlBorder, scheme.outline)
        assertEquals(colors.hairline, scheme.outlineVariant)
        assertEquals(colors.surfaceMuted, scheme.surfaceContainer)
        assertEquals(colors.surfaceInset, scheme.surfaceContainerHighest)
        assertEquals(colors.scrim, scheme.scrim)
        assertEquals(Color.Transparent, scheme.surfaceTint)
    }

    @Test
    fun `material scheme on colours meet aa in every mode`() {
        for (dark in modes) {
            for (highContrast in contrasts) {
                val scheme = EcosystemPalette.resolve(dark, highContrast).toColorScheme()
                for (check in schemePairs(scheme)) {
                    val ratio = EcosystemContrast.ratio(check.foreground, check.background)
                    assertTrue(
                        "dark=$dark hc=$highContrast ${check.name}: $ratio < ${check.minimum}",
                        ratio >= check.minimum,
                    )
                }
            }
        }
    }

    @Test
    fun `tone containers are distinct per tone`() {
        val colors = EcosystemPalette.resolve(dark = false)
        val containers = EcosystemTone.entries.map { colors.tone(it).container }
        assertEquals(containers.size, containers.distinct().size)
    }

    private data class PairCheck(
        val name: String,
        val foreground: Color,
        val background: Color,
        val minimum: Double = 4.5,
        val highContrastMinimum: Double = minimum,
    )

    private fun pairs(colors: EcosystemColors): List<PairCheck> = listOf(
        PairCheck("text on canvas", colors.text, colors.canvas, highContrastMinimum = 7.0),
        PairCheck("text on surface", colors.text, colors.surface),
        PairCheck("danger on surface", colors.danger, colors.surface),
        PairCheck("danger on canvas", colors.danger, colors.canvas),
        PairCheck("textMuted on canvas", colors.textMuted, colors.canvas),
        PairCheck("textFaint on canvas", colors.textFaint, colors.canvas),
        PairCheck("onAccent on accent", colors.onAccent, colors.accent),
        PairCheck(
            "onAccentContainer on accentContainer",
            colors.onAccentContainer,
            colors.accentContainer,
        ),
        PairCheck(
            "onSuccessContainer on successContainer",
            colors.onSuccessContainer,
            colors.successContainer,
        ),
        PairCheck(
            "onWarningContainer on warningContainer",
            colors.onWarningContainer,
            colors.warningContainer,
        ),
        PairCheck(
            "onDangerContainer on dangerContainer",
            colors.onDangerContainer,
            colors.dangerContainer,
        ),
        PairCheck(
            "onNeutralContainer on neutralContainer",
            colors.onNeutralContainer,
            colors.neutralContainer,
        ),
        PairCheck("controlBorder on surface", colors.controlBorder, colors.surface, 3.0),
        PairCheck("focus on canvas", colors.focus, colors.canvas, 3.0),
        PairCheck(
            "hairline on surface",
            colors.hairline,
            colors.surface,
            minimum = 0.0,
            highContrastMinimum = 3.0,
        ),
    )

    private fun schemePairs(scheme: ColorScheme): List<PairCheck> = listOf(
        PairCheck("onPrimary/primary", scheme.onPrimary, scheme.primary),
        PairCheck("onPrimaryContainer/primaryContainer", scheme.onPrimaryContainer, scheme.primaryContainer),
        PairCheck("onSecondary/secondary", scheme.onSecondary, scheme.secondary),
        PairCheck(
            "onSecondaryContainer/secondaryContainer",
            scheme.onSecondaryContainer,
            scheme.secondaryContainer,
        ),
        PairCheck("onTertiary/tertiary", scheme.onTertiary, scheme.tertiary),
        PairCheck(
            "onTertiaryContainer/tertiaryContainer",
            scheme.onTertiaryContainer,
            scheme.tertiaryContainer,
        ),
        PairCheck("onBackground/background", scheme.onBackground, scheme.background),
        PairCheck("onSurface/surface", scheme.onSurface, scheme.surface),
        PairCheck("onSurfaceVariant/surfaceVariant", scheme.onSurfaceVariant, scheme.surfaceVariant),
        PairCheck("inverseOnSurface/inverseSurface", scheme.inverseOnSurface, scheme.inverseSurface),
        PairCheck("onError/error", scheme.onError, scheme.error),
        PairCheck("onErrorContainer/errorContainer", scheme.onErrorContainer, scheme.errorContainer),
    )
}
