package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.material3.Typography
import androidx.compose.runtime.Immutable
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.sp
import io.github.jakeperalta7.uicomponents.tokens.Typography as TokenTypography

/**
 * The kit's type scale, derived from the generated typography tokens.
 *
 * Prose uses the platform UI sans and data (keys, counts, hosts, versions) the
 * platform monospace: the DTCG sans stack is a web font list that resolves to
 * the system font on Android. Every size is in `sp`, so the user's font scale
 * applies; nothing here sets a fixed height.
 *
 * Apps may pass their own [sans]/[mono] families; sizes and line heights stay
 * token-owned.
 */
@Immutable
public class EcosystemTypography(
    public val sans: FontFamily = FontFamily.Default,
    public val mono: FontFamily = FontFamily.Monospace,
) {
    private fun sansStyle(
        size: TextUnit,
        lineHeight: TextUnit,
        weight: FontWeight = FontWeight(TokenTypography.FontWeights.fontWeightBody),
        trackingEm: Float = 0f,
    ): TextStyle = TextStyle(
        fontFamily = sans,
        fontWeight = weight,
        fontSize = size,
        lineHeight = lineHeight,
        letterSpacing = (trackingEm * size.value).sp,
        textDirection = TextDirection.Content,
    )

    private fun monoStyle(size: TextUnit, lineHeight: TextUnit): TextStyle = TextStyle(
        fontFamily = mono,
        fontWeight = FontWeight.Medium,
        fontSize = size,
        lineHeight = lineHeight,
    )

    /** Page title: the largest token size with display tracking. */
    public val display: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizePageTitle,
        lineHeight = TokenTypography.LineHeights.lineHeightPageTitle,
        weight = FontWeight(TokenTypography.FontWeights.fontWeightPageTitle),
        trackingEm = TokenTypography.Tracking.trackingDisplay,
    )

    /** Screen headline: the page-title size without display tracking. */
    public val headline: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizePageTitle,
        lineHeight = TokenTypography.LineHeights.lineHeightPageTitle,
        weight = FontWeight(TokenTypography.FontWeights.fontWeightPageTitle),
    )

    /** Section or card title. */
    public val titleLarge: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizeSectionTitle,
        lineHeight = TokenTypography.LineHeights.lineHeightSectionTitle,
        weight = FontWeight(TokenTypography.FontWeights.fontWeightSectionTitle),
    )

    /** List title and top-bar title. */
    public val titleMedium: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizeBody,
        lineHeight = TokenTypography.LineHeights.lineHeightBody,
        weight = FontWeight.Medium,
    )

    /** Row subtitle emphasis. */
    public val titleSmall: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizeSmall,
        lineHeight = TokenTypography.LineHeights.lineHeightSmall,
        weight = FontWeight.Medium,
    )

    public val bodyLarge: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizeBody,
        lineHeight = TokenTypography.LineHeights.lineHeightBody,
    )

    public val bodyMedium: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizeSmall,
        lineHeight = TokenTypography.LineHeights.lineHeightSmall,
    )

    public val bodySmall: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizeCaption,
        lineHeight = TokenTypography.LineHeights.lineHeightCaption,
    )

    public val labelLarge: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizeSmall,
        lineHeight = TokenTypography.LineHeights.lineHeightSmall,
        weight = FontWeight.Medium,
    )

    public val labelMedium: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizeLabel,
        lineHeight = TokenTypography.LineHeights.lineHeightLabel,
        weight = FontWeight.Medium,
    )

    /** Uppercase-style metadata; callers pass already-cased text. */
    public val labelSmall: TextStyle = sansStyle(
        size = TokenTypography.FontSizes.fontSizeCaption,
        lineHeight = TokenTypography.LineHeights.lineHeightCaption,
        weight = FontWeight.Medium,
        trackingEm = TokenTypography.Tracking.trackingCaps,
    )

    /** Monospace data: keys, counts, hosts, versions. */
    public val monoSmall: TextStyle = monoStyle(
        size = TokenTypography.FontSizes.fontSizeCaption,
        lineHeight = TokenTypography.LineHeights.lineHeightCaption,
    )

    public val monoMedium: TextStyle = monoStyle(
        size = TokenTypography.FontSizes.fontSizeLabel,
        lineHeight = TokenTypography.LineHeights.lineHeightLabel,
    )

    public val monoLarge: TextStyle = monoStyle(
        size = TokenTypography.FontSizes.fontSizeSmall,
        lineHeight = TokenTypography.LineHeights.lineHeightSmall,
    )

    /** Material 3 type roles mapped onto the kit scale. */
    public val material: Typography = Typography(
        displayLarge = display,
        displayMedium = display,
        displaySmall = headline,
        headlineLarge = display,
        headlineMedium = headline,
        headlineSmall = titleLarge,
        titleLarge = titleLarge,
        titleMedium = titleMedium,
        titleSmall = titleSmall,
        bodyLarge = bodyLarge,
        bodyMedium = bodyMedium,
        bodySmall = bodySmall,
        labelLarge = labelLarge,
        labelMedium = labelMedium,
        labelSmall = labelSmall,
    )
}
