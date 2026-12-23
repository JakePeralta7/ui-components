package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathBuilder
import androidx.compose.ui.unit.dp

/**
 * The generic line icons the kit's primitives need, as local [ImageVector]s.
 *
 * Keeping them local avoids the `material-icons-extended` dependency (a very
 * large artifact) and keeps the kit free of any app's brand mark. Icons use a
 * 1.8 dp round stroke on a 24 dp grid; `Icon` tints them. This is the small set
 * primitives need today, not the full shared icon set, which remains a
 * follow-up. Apps pass their own icons for anything domain-specific.
 */
public object EcosystemIcons {
    public val ArrowBack: ImageVector = ecosystemIcon("arrow_back") {
        stroke {
            moveTo(20f, 12f)
            lineTo(4f, 12f)
            moveTo(10f, 6f)
            lineTo(4f, 12f)
            lineTo(10f, 18f)
        }
    }

    public val ChevronRight: ImageVector = ecosystemIcon("chevron_right") {
        stroke {
            moveTo(9f, 6f)
            lineTo(15f, 12f)
            lineTo(9f, 18f)
        }
    }

    public val ErrorCircle: ImageVector = ecosystemIcon("error_circle") {
        stroke {
            circle(12f, 12f, 9f)
            moveTo(12f, 7.5f)
            lineTo(12f, 13f)
        }
        fill { circle(12f, 16.5f, 1.1f) }
    }

    public val Folder: ImageVector = ecosystemIcon("folder") {
        stroke {
            moveTo(3.5f, 6f)
            lineTo(9.5f, 6f)
            lineTo(11.5f, 8.5f)
            lineTo(20.5f, 8.5f)
            lineTo(20.5f, 19f)
            lineTo(3.5f, 19f)
            close()
        }
    }

    public val CloudOff: ImageVector = ecosystemIcon("cloud_off") {
        stroke {
            moveTo(6.5f, 19f)
            lineTo(17.5f, 19f)
            curveTo(20f, 19f, 21.3f, 17.1f, 20.9f, 15f)
            curveTo(20.6f, 13.2f, 19.3f, 11.9f, 18f, 11.6f)
            curveTo(17.2f, 8.3f, 14.8f, 6f, 12f, 6f)
            curveTo(9.3f, 6f, 7.1f, 7.9f, 6.4f, 10.5f)
            curveTo(4.4f, 11f, 3f, 12.8f, 3f, 14.9f)
            curveTo(3f, 17.2f, 4.6f, 19f, 6.5f, 19f)
            close()
            moveTo(4f, 4f)
            lineTo(20f, 20f)
        }
    }
}

private class EcosystemIconBuilder(private val name: String) {
    private val builder = ImageVector.Builder(
        name = name,
        defaultWidth = 24.dp,
        defaultHeight = 24.dp,
        viewportWidth = 24f,
        viewportHeight = 24f,
    )

    fun stroke(block: PathBuilder.() -> Unit) {
        builder.addPath(
            pathData = PathBuilder().apply(block).nodes,
            stroke = SolidColor(Color.Black),
            strokeLineWidth = 1.8f,
            strokeLineCap = StrokeCap.Round,
            strokeLineJoin = StrokeJoin.Round,
        )
    }

    fun fill(block: PathBuilder.() -> Unit) {
        builder.addPath(
            pathData = PathBuilder().apply(block).nodes,
            fill = SolidColor(Color.Black),
        )
    }

    fun build(): ImageVector = builder.build()
}

private fun ecosystemIcon(
    name: String,
    block: EcosystemIconBuilder.() -> Unit,
): ImageVector = EcosystemIconBuilder(name).apply(block).build()

/** A circle as four cubic segments (PathBuilder has no addOval). */
private fun PathBuilder.circle(cx: Float, cy: Float, r: Float) {
    val k = r * 0.5522848f
    moveTo(cx, cy - r)
    curveTo(cx + k, cy - r, cx + r, cy - k, cx + r, cy)
    curveTo(cx + r, cy + k, cx + k, cy + r, cx, cy + r)
    curveTo(cx - k, cy + r, cx - r, cy + k, cx - r, cy)
    curveTo(cx - r, cy - k, cx - k, cy - r, cx, cy - r)
    close()
}
