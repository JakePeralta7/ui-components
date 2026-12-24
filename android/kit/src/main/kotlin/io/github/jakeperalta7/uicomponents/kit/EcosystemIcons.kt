package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathBuilder
import androidx.compose.ui.unit.dp

/**
 * Shared generic line icons, built as local [ImageVector]s.
 *
 * Keeping them local avoids the `material-icons-extended` dependency (a very
 * large artifact) and keeps the kit free of any app's brand mark. Every icon
 * is a 1.8 dp round-cap/round-join stroke on a 24 dp grid; `Icon` tints them.
 * The set covers common navigation, editing, action and status glyphs shared
 * across apps and primitives (for example [Search], [Refresh], [Close],
 * [Check], [Info], [Warning], [Lock], [Visibility], [Key], [Add], [Delete],
 * [Edit], [Copy], [ExternalLink], [Settings], [Shield], [Person],
 * [MoreVert] and [MoreHoriz]). Domain, status-mapping, app-specific and brand
 * icons stay app-owned.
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

    public val ArrowForward: ImageVector = ecosystemIcon("arrow_forward") {
        stroke {
            moveTo(4f, 12f)
            lineTo(20f, 12f)
            moveTo(14f, 6f)
            lineTo(20f, 12f)
            lineTo(14f, 18f)
        }
    }

    public val ChevronRight: ImageVector = ecosystemIcon("chevron_right") {
        stroke {
            moveTo(9f, 6f)
            lineTo(15f, 12f)
            lineTo(9f, 18f)
        }
    }

    public val ChevronLeft: ImageVector = ecosystemIcon("chevron_left") {
        stroke {
            moveTo(15f, 6f)
            lineTo(9f, 12f)
            lineTo(15f, 18f)
        }
    }

    public val ChevronDown: ImageVector = ecosystemIcon("chevron_down") {
        stroke {
            moveTo(6f, 9f)
            lineTo(12f, 15f)
            lineTo(18f, 9f)
        }
    }

    public val Search: ImageVector = ecosystemIcon("search") {
        stroke {
            circle(10.5f, 10.5f, 6.5f)
            moveTo(15.3f, 15.3f)
            lineTo(20f, 20f)
        }
    }

    public val Refresh: ImageVector = ecosystemIcon("refresh") {
        stroke {
            moveTo(5f, 9f)
            lineTo(17f, 9f)
            moveTo(14f, 6f)
            lineTo(17f, 9f)
            lineTo(14f, 12f)
            moveTo(19f, 15f)
            lineTo(7f, 15f)
            moveTo(10f, 12f)
            lineTo(7f, 15f)
            lineTo(10f, 18f)
        }
    }

    public val Close: ImageVector = ecosystemIcon("close") {
        stroke {
            moveTo(6f, 6f)
            lineTo(18f, 18f)
            moveTo(18f, 6f)
            lineTo(6f, 18f)
        }
    }

    public val Check: ImageVector = ecosystemIcon("check") {
        stroke {
            moveTo(5f, 12.5f)
            lineTo(10f, 17.5f)
            lineTo(19f, 7f)
        }
    }

    public val Info: ImageVector = ecosystemIcon("info") {
        stroke {
            circle(12f, 12f, 9f)
            moveTo(12f, 11f)
            lineTo(12f, 16.5f)
        }
        fill { circle(12f, 8f, 1.1f) }
    }

    public val Warning: ImageVector = ecosystemIcon("warning") {
        stroke {
            moveTo(12f, 4.5f)
            lineTo(20.5f, 19f)
            lineTo(3.5f, 19f)
            close()
            moveTo(12f, 10f)
            lineTo(12f, 14f)
        }
        fill { circle(12f, 16.5f, 1.1f) }
    }

    public val Lock: ImageVector = ecosystemIcon("lock") {
        stroke {
            moveTo(6f, 11f)
            lineTo(6f, 20f)
            lineTo(18f, 20f)
            lineTo(18f, 11f)
            close()
            moveTo(9f, 11f)
            lineTo(9f, 8f)
            curveTo(9f, 4.4f, 15f, 4.4f, 15f, 8f)
            lineTo(15f, 11f)
        }
    }

    public val Visibility: ImageVector = ecosystemIcon("visibility") {
        stroke {
            moveTo(2.5f, 12f)
            curveTo(6f, 6.5f, 18f, 6.5f, 21.5f, 12f)
            curveTo(18f, 17.5f, 6f, 17.5f, 2.5f, 12f)
            close()
            circle(12f, 12f, 3f)
        }
    }

    public val VisibilityOff: ImageVector = ecosystemIcon("visibility_off") {
        stroke {
            moveTo(2.5f, 12f)
            curveTo(6f, 6.5f, 18f, 6.5f, 21.5f, 12f)
            curveTo(18f, 17.5f, 6f, 17.5f, 2.5f, 12f)
            close()
            circle(12f, 12f, 3f)
            moveTo(4f, 4f)
            lineTo(20f, 20f)
        }
    }

    public val Key: ImageVector = ecosystemIcon("key") {
        stroke {
            circle(8f, 12f, 3.5f)
            moveTo(11.5f, 12f)
            lineTo(20f, 12f)
            moveTo(17f, 12f)
            lineTo(17f, 15f)
            moveTo(20f, 12f)
            lineTo(20f, 14.5f)
        }
    }

    public val MoreVert: ImageVector = ecosystemIcon("more_vert") {
        stroke {
            circle(12f, 5.5f, 1f)
            circle(12f, 12f, 1f)
            circle(12f, 18.5f, 1f)
        }
    }

    public val MoreHoriz: ImageVector = ecosystemIcon("more_horiz") {
        stroke {
            circle(5.5f, 12f, 1f)
            circle(12f, 12f, 1f)
            circle(18.5f, 12f, 1f)
        }
    }

    public val Add: ImageVector = ecosystemIcon("add") {
        stroke {
            moveTo(12f, 5f)
            lineTo(12f, 19f)
            moveTo(5f, 12f)
            lineTo(19f, 12f)
        }
    }

    public val Delete: ImageVector = ecosystemIcon("delete") {
        stroke {
            moveTo(4f, 7f)
            lineTo(20f, 7f)
            moveTo(9f, 7f)
            lineTo(9f, 4.5f)
            lineTo(15f, 4.5f)
            lineTo(15f, 7f)
            moveTo(6f, 7f)
            lineTo(7f, 20f)
            lineTo(17f, 20f)
            lineTo(18f, 7f)
            moveTo(10f, 11f)
            lineTo(10f, 16f)
            moveTo(14f, 11f)
            lineTo(14f, 16f)
        }
    }

    public val Edit: ImageVector = ecosystemIcon("edit") {
        stroke {
            moveTo(4f, 20f)
            lineTo(8.5f, 19f)
            lineTo(19.5f, 8f)
            lineTo(16f, 4.5f)
            lineTo(5f, 15.5f)
            close()
            moveTo(14f, 6.5f)
            lineTo(17.5f, 10f)
        }
    }

    public val Copy: ImageVector = ecosystemIcon("copy") {
        stroke {
            moveTo(9f, 9f)
            lineTo(20f, 9f)
            lineTo(20f, 20f)
            lineTo(9f, 20f)
            close()
            moveTo(5f, 15f)
            lineTo(5f, 4f)
            lineTo(16f, 4f)
        }
    }

    public val ExternalLink: ImageVector = ecosystemIcon("external_link") {
        stroke {
            moveTo(13f, 5f)
            lineTo(19f, 5f)
            lineTo(19f, 11f)
            moveTo(19f, 5f)
            lineTo(11f, 13f)
            moveTo(10f, 6f)
            lineTo(5f, 6f)
            lineTo(5f, 19f)
            lineTo(18f, 19f)
            lineTo(18f, 14f)
        }
    }

    public val Settings: ImageVector = ecosystemIcon("settings") {
        stroke {
            moveTo(4f, 7f)
            lineTo(20f, 7f)
            moveTo(4f, 12f)
            lineTo(20f, 12f)
            moveTo(4f, 17f)
            lineTo(20f, 17f)
            circle(9f, 7f, 2f)
            circle(15f, 12f, 2f)
            circle(8f, 17f, 2f)
        }
    }

    public val Shield: ImageVector = ecosystemIcon("shield") {
        stroke {
            moveTo(12f, 3.5f)
            lineTo(19.5f, 6.5f)
            lineTo(19.5f, 12f)
            curveTo(19.5f, 16.5f, 16f, 19.5f, 12f, 21f)
            curveTo(8f, 19.5f, 4.5f, 16.5f, 4.5f, 12f)
            lineTo(4.5f, 6.5f)
            close()
            moveTo(8.8f, 12.2f)
            lineTo(11f, 14.4f)
            lineTo(15.4f, 9.6f)
        }
    }

    public val Person: ImageVector = ecosystemIcon("person") {
        stroke {
            circle(12f, 8f, 3.5f)
            moveTo(5f, 20f)
            curveTo(5f, 15.5f, 19f, 15.5f, 19f, 20f)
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
