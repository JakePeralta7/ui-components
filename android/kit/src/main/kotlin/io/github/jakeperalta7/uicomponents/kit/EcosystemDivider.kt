package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp

/** The hairline divider used between rows and sections. */
@Composable
public fun EcosystemDivider(
    modifier: Modifier = Modifier,
    color: Color = EcosystemTheme.colors.hairline,
    thickness: Dp = EcosystemTheme.spacing.hairline,
) {
    HorizontalDivider(modifier = modifier, thickness = thickness, color = color)
}
