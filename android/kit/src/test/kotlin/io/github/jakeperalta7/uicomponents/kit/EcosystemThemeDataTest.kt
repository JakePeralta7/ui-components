package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.jakeperalta7.uicomponents.tokens.DarkShadows
import io.github.jakeperalta7.uicomponents.tokens.LightShadows
import io.github.jakeperalta7.uicomponents.tokens.MotionDurations
import io.github.jakeperalta7.uicomponents.tokens.MotionEasings
import io.github.jakeperalta7.uicomponents.tokens.Radii
import io.github.jakeperalta7.uicomponents.tokens.Spacing
import io.github.jakeperalta7.uicomponents.tokens.TokenMode
import io.github.jakeperalta7.uicomponents.tokens.Typography
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class EcosystemThemeDataTest {
    @Test
    fun `typography uses the generated sizes and line heights`() {
        val typography = EcosystemTypography()
        assertEquals(Typography.FontSizes.fontSizePageTitle, typography.display.fontSize)
        assertEquals(Typography.LineHeights.lineHeightPageTitle, typography.display.lineHeight)
        assertEquals(Typography.FontSizes.fontSizeSectionTitle, typography.titleLarge.fontSize)
        assertEquals(Typography.LineHeights.lineHeightSectionTitle, typography.titleLarge.lineHeight)
        assertEquals(Typography.FontSizes.fontSizeBody, typography.bodyLarge.fontSize)
        assertEquals(Typography.LineHeights.lineHeightBody, typography.bodyLarge.lineHeight)
        assertEquals(Typography.FontSizes.fontSizeSmall, typography.bodyMedium.fontSize)
        assertEquals(Typography.FontSizes.fontSizeCaption, typography.bodySmall.fontSize)
        assertEquals(Typography.FontSizes.fontSizeLabel, typography.labelMedium.fontSize)
        assertEquals(Typography.LineHeights.lineHeightLabel, typography.labelMedium.lineHeight)
    }

    @Test
    fun `typography uses system sans and mono and token weights`() {
        val typography = EcosystemTypography()
        assertEquals(FontFamily.Default, typography.sans)
        assertEquals(FontFamily.Monospace, typography.mono)
        assertEquals(FontFamily.Default, typography.bodyLarge.fontFamily)
        assertEquals(FontFamily.Monospace, typography.monoSmall.fontFamily)
        assertEquals(
            FontWeight(Typography.FontWeights.fontWeightPageTitle),
            typography.display.fontWeight,
        )
        assertEquals(
            FontWeight(Typography.FontWeights.fontWeightBody),
            typography.bodyLarge.fontWeight,
        )
    }

    @Test
    fun `typography tracking is the em token times the font size`() {
        val typography = EcosystemTypography()
        val caps = Typography.Tracking.trackingCaps * typography.labelSmall.fontSize.value
        assertEquals(caps, typography.labelSmall.letterSpacing.value, 0.001f)
        val display = Typography.Tracking.trackingDisplay * typography.display.fontSize.value
        assertEquals(display, typography.display.letterSpacing.value, 0.001f)
    }

    @Test
    fun `material typography maps the kit scale`() {
        val typography = EcosystemTypography()
        assertEquals(typography.display, typography.material.displayLarge)
        assertEquals(typography.headline, typography.material.headlineMedium)
        assertEquals(typography.titleLarge, typography.material.titleLarge)
        assertEquals(typography.titleMedium, typography.material.titleMedium)
        assertEquals(typography.bodyMedium, typography.material.bodyMedium)
        assertEquals(typography.labelSmall, typography.material.labelSmall)
    }

    @Test
    fun `shapes use the generated radii`() {
        val shapes = EcosystemShapes()
        assertEquals(androidx.compose.foundation.shape.RoundedCornerShape(Radii.tokenRadiusSm), shapes.chip)
        assertEquals(androidx.compose.foundation.shape.RoundedCornerShape(Radii.tokenRadiusControl), shapes.control)
        assertEquals(androidx.compose.foundation.shape.RoundedCornerShape(Radii.tokenRadiusCard), shapes.card)
        assertEquals(androidx.compose.foundation.shape.RoundedCornerShape(Radii.tokenRadiusOverlay), shapes.sheet)
        assertEquals(shapes.chip, shapes.material.extraSmall)
        assertEquals(shapes.control, shapes.material.small)
        assertEquals(shapes.card, shapes.material.medium)
        assertEquals(shapes.sheet, shapes.material.large)
    }

    @Test
    fun `spacing uses the generated grid`() {
        val spacing = EcosystemSpacing()
        assertEquals(Spacing.space1, spacing.xs)
        assertEquals(Spacing.space2, spacing.sm)
        assertEquals(Spacing.space3, spacing.md)
        assertEquals(Spacing.space4, spacing.lg)
        assertEquals(Spacing.space5, spacing.xl)
        assertEquals(Spacing.space6, spacing.xxl)
        assertEquals(Spacing.space8, spacing.xxxl)
        assertEquals(Spacing.space12, spacing.huge)
        assertEquals(Spacing.space12, spacing.touchTarget)
        assertEquals(48.dp, spacing.rowMinHeight)
        assertEquals(720.dp, spacing.contentMaxWidth)
    }

    @Test
    fun `tokens expose the mode and reduce motion policy`() {
        val light = EcosystemTokens()
        assertFalse(light.isDark)
        assertFalse(light.highContrast)
        assertEquals(TokenMode.Light, light.mode)
        assertTrue(EcosystemTokens(mode = TokenMode.Dark).isDark)
        assertTrue(EcosystemTokens(highContrast = true).highContrast)
    }

    @Test
    fun `reduce motion collapses durations but not the source`() {
        val normal = EcosystemTokens(reduceMotion = false)
        val reduced = EcosystemTokens(reduceMotion = true)
        assertEquals(MotionDurations.motionSlow, normal.duration(MotionDurations.motionSlow))
        assertEquals(MotionDurations.motionReduced, reduced.duration(MotionDurations.motionSlow))
        assertEquals(0, MotionDurations.motionReduced)
    }

    @Test
    fun `elevation resolves the shadow for the current mode`() {
        val light = EcosystemTokens()
        val dark = EcosystemTokens(mode = TokenMode.Dark)
        assertEquals(LightShadows.tokenShadowSm, light.shadow(EcosystemElevation.Low))
        assertEquals(LightShadows.tokenShadowMd, light.shadow(EcosystemElevation.Medium))
        assertEquals(LightShadows.tokenShadowLg, light.shadow(EcosystemElevation.High))
        assertEquals(LightShadows.tokenShadowOverlay, light.shadow(EcosystemElevation.Overlay))
        assertEquals(DarkShadows.tokenShadowSm, dark.shadow(EcosystemElevation.Low))
        assertEquals(DarkShadows.tokenShadowOverlay, dark.shadow(EcosystemElevation.Overlay))
    }

    @Test
    fun `easings map to compose cubic bezier`() {
        val tokens = EcosystemTokens()
        val expected = CubicBezierEasing(
            MotionEasings.easeStandard.x1,
            MotionEasings.easeStandard.y1,
            MotionEasings.easeStandard.x2,
            MotionEasings.easeStandard.y2,
        )
        assertEquals(expected.transform(0.25f), tokens.easingStandard.transform(0.25f), 1e-6f)
        assertEquals(expected.transform(0.5f), tokens.easingStandard.transform(0.5f), 1e-6f)
        assertEquals(0f, tokens.easingEnter.transform(0f), 1e-6f)
        assertEquals(1f, tokens.easingExit.transform(1f), 1e-6f)
    }

    @Test
    fun `initials come from up to two words`() {
        assertEquals("AL", initialsOf("Ada Lovelace"))
        assertEquals("AL", initialsOf("  ada   lovelace  "))
        assertEquals("A", initialsOf("ada"))
        assertEquals("?", initialsOf(null))
        assertEquals("?", initialsOf("   "))
        assertEquals("GH", initialsOf("grace hopper extra"))
    }

    @Test
    fun `tokens are sp based so the user font scale applies`() {
        val typography = EcosystemTypography()
        assertEquals(16f.sp.value, typography.bodyLarge.fontSize.value, 0f)
    }
}
