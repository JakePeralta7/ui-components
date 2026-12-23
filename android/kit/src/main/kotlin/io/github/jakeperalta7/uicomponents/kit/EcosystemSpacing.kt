package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.runtime.Immutable
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import io.github.jakeperalta7.uicomponents.tokens.Spacing

/**
 * The 4 dp spacing grid derived from the generated spacing tokens, plus the
 * layout constants the kit's scaffolding uses.
 *
 * [touchTarget] and [rowMinHeight] are 48 dp accessibility floors (WCAG 2.5.8
 * and Material), not design-token values. [contentMaxWidth] is a readable
 * measure for forms and lists on expanded windows; the DTCG
 * `size-content-max` token is a page-shell width, not a text measure.
 */
@Immutable
public data class EcosystemSpacing(
    public val xxs: Dp = Spacing.space1 / 2,
    public val xs: Dp = Spacing.space1,
    public val sm: Dp = Spacing.space2,
    public val md: Dp = Spacing.space3,
    public val lg: Dp = Spacing.space4,
    public val xl: Dp = Spacing.space5,
    public val xxl: Dp = Spacing.space6,
    public val xxxl: Dp = Spacing.space8,
    public val huge: Dp = Spacing.space12,
    public val screenInset: Dp = Spacing.space4,
    public val cardPadding: Dp = Spacing.space4,
    public val sectionGap: Dp = Spacing.space6,
    public val touchTarget: Dp = Spacing.space12,
    public val rowMinHeight: Dp = Spacing.space12,
    public val topBarHeight: Dp = 56.dp,
    public val contentMaxWidth: Dp = 720.dp,
    public val hairline: Dp = 1.dp,
)
