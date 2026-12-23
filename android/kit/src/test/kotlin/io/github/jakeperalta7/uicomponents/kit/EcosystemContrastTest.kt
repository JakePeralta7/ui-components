package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.ui.graphics.Color
import io.github.jakeperalta7.uicomponents.tokens.HslColor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class EcosystemContrastTest {
    @Test
    fun `black and white are twenty one to one`() {
        assertEquals(21.0, EcosystemContrast.ratio(Color.Black, Color.White), 0.01)
        assertEquals(1.0, EcosystemContrast.ratio(Color.Black, Color.Black), 0.001)
    }

    @Test
    fun `hsl overload matches the compose color conversion`() {
        val hsl = HslColor(220f, 16f, 97.5f)
        assertEquals(
            EcosystemContrast.relativeLuminance(hsl.color),
            EcosystemContrast.relativeLuminance(hsl),
            1e-9,
        )
    }

    @Test
    fun `passes uses the wcag thresholds`() {
        assertTrue(EcosystemContrast.passes(Color.Black, Color.White, 4.5))
        assertFalse(EcosystemContrast.passes(Color.White, Color.White, 4.5))
    }

    @Test
    fun `ensure contrast reaches the target without overshooting hue-free extremes`() {
        val background = Color.White
        val weak = Color(0xFFCCCCCC)
        assertTrue(EcosystemContrast.ratio(weak, background) < 4.5)
        val strong = weak.ensureContrast(background, 4.5)
        assertTrue(EcosystemContrast.ratio(strong, background) >= 4.5)
        // Already-passing colors are returned unchanged.
        assertEquals(Color.Black, Color.Black.ensureContrast(background, 4.5))
    }

    @Test
    fun `ensure contrast picks the readable extreme for a mid tone background`() {
        val midGrey = Color(0xFF777777)
        val adjusted = Color(0xFF888888).ensureContrast(midGrey, 4.5)
        assertTrue(EcosystemContrast.ratio(adjusted, midGrey) >= 4.5)
    }
}
