package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.VectorPath
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class EcosystemIconsTest {
    private val icons = listOf(
        EcosystemIcons.ArrowBack,
        EcosystemIcons.ArrowForward,
        EcosystemIcons.ChevronRight,
        EcosystemIcons.ChevronLeft,
        EcosystemIcons.ChevronDown,
        EcosystemIcons.Search,
        EcosystemIcons.Refresh,
        EcosystemIcons.Close,
        EcosystemIcons.Check,
        EcosystemIcons.Info,
        EcosystemIcons.Warning,
        EcosystemIcons.Lock,
        EcosystemIcons.Visibility,
        EcosystemIcons.VisibilityOff,
        EcosystemIcons.Key,
        EcosystemIcons.MoreVert,
        EcosystemIcons.MoreHoriz,
        EcosystemIcons.Add,
        EcosystemIcons.Delete,
        EcosystemIcons.Edit,
        EcosystemIcons.Copy,
        EcosystemIcons.ExternalLink,
        EcosystemIcons.Settings,
        EcosystemIcons.Shield,
        EcosystemIcons.Person,
        EcosystemIcons.ErrorCircle,
        EcosystemIcons.Folder,
        EcosystemIcons.CloudOff,
    )

    @Test
    fun `every icon builds with non-empty path data`() {
        icons.forEach { icon ->
            assertEquals(24.dp, icon.defaultWidth)
            assertEquals(24.dp, icon.defaultHeight)
            assertEquals(24f, icon.viewportWidth, 0f)
            assertEquals(24f, icon.viewportHeight, 0f)

            val paths = icon.root.filterIsInstance<VectorPath>()
            assertTrue("${icon.name} has paths", paths.isNotEmpty())
            assertTrue(
                "${icon.name} paths are non-empty",
                paths.all { it.pathData.isNotEmpty() },
            )
            assertTrue(
                "${icon.name} uses the 1.8dp round-stroke line style",
                paths.any { path ->
                    path.stroke != null &&
                        path.strokeLineWidth == 1.8f &&
                        path.strokeLineCap == StrokeCap.Round &&
                        path.strokeLineJoin == StrokeJoin.Round
                },
            )
        }
    }

    @Test
    fun `icon names are present and distinct`() {
        val names = icons.map { it.name }
        assertEquals(28, icons.size)
        assertTrue(names.all { it.isNotBlank() })
        assertEquals(names.size, names.distinct().size)
    }

    @Test
    fun `existing primitive icons remain available under their original names`() {
        assertEquals("arrow_back", EcosystemIcons.ArrowBack.name)
        assertEquals("chevron_right", EcosystemIcons.ChevronRight.name)
        assertEquals("error_circle", EcosystemIcons.ErrorCircle.name)
        assertEquals("folder", EcosystemIcons.Folder.name)
        assertEquals("cloud_off", EcosystemIcons.CloudOff.name)
    }
}
