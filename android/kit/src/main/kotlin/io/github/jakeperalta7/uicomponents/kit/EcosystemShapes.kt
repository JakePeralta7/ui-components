package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.CornerBasedShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Shape
import io.github.jakeperalta7.uicomponents.tokens.Radii

/**
 * Named shapes derived from the generated radius tokens: tight chips, 8 dp
 * controls, 12 dp cards and 14 dp sheets. [pill], [avatar] and [dot] are the
 * fully rounded variants.
 */
@Immutable
public data class EcosystemShapes(
    public val chip: CornerBasedShape = RoundedCornerShape(Radii.tokenRadiusSm),
    public val control: CornerBasedShape = RoundedCornerShape(Radii.tokenRadiusControl),
    public val card: CornerBasedShape = RoundedCornerShape(Radii.tokenRadiusCard),
    public val sheet: CornerBasedShape = RoundedCornerShape(Radii.tokenRadiusOverlay),
    public val pill: Shape = RoundedCornerShape(percent = 50),
    public val avatar: Shape = CircleShape,
    public val dot: Shape = CircleShape,
) {
    /** Material 3 shape roles: 4 / 8 / 12 / 14 / 14 dp. */
    public val material: Shapes
        get() = Shapes(
            extraSmall = chip,
            small = control,
            medium = card,
            large = sheet,
            extraLarge = sheet,
        )
}
