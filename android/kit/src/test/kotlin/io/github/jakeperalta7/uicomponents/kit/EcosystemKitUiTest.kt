package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w411dp-h891dp")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class EcosystemKitUiTest {
    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun `list row merges semantics and exposes onClickLabel`() {
        var clicked = false
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemListRow(
                    title = "Row title",
                    subtitle = "Row detail",
                    onClick = { clicked = true },
                    onClickLabel = "Open row",
                )
            }
        }
        val row = composeRule.onNodeWithText("Row title")
        val config = row.fetchSemanticsNode().config
        assertEquals(Role.Button, config[SemanticsProperties.Role])
        val texts = config[SemanticsProperties.Text].map { it.text }
        assertTrue("merged row carries title and subtitle: $texts", texts.containsAll(listOf("Row title", "Row detail")))
        assertEquals("Open row", config[SemanticsActions.OnClick].label)
        row.performClick()
        assertTrue(clicked)
    }

    @Test
    fun `interactive primitives enforce 48 dp touch targets`() {
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                Column {
                    EcosystemPrimaryButton(
                        text = "Primary",
                        onClick = {},
                        modifier = Modifier.testTag("primary"),
                    )
                    EcosystemSecondaryButton(
                        text = "Secondary",
                        onClick = {},
                        modifier = Modifier.testTag("secondary"),
                    )
                    EcosystemTextButton(
                        text = "Text",
                        onClick = {},
                        modifier = Modifier.testTag("text"),
                    )
                    EcosystemIconButton(
                        icon = EcosystemIcons.Add,
                        contentDescription = "Add",
                        onClick = {},
                        modifier = Modifier.testTag("icon"),
                    )
                    EcosystemFilterPill(
                        label = "Filter",
                        selected = false,
                        onClick = {},
                        modifier = Modifier.testTag("filter"),
                    )
                    EcosystemErrorBanner(
                        message = "Something failed",
                        retryLabel = "Retry",
                        onRetry = {},
                    )
                    EcosystemTextField(
                        state = remember { TextFieldState() },
                        label = "Field",
                        modifier = Modifier.testTag("field"),
                    )
                }
            }
        }
        listOf("primary", "secondary", "text", "filter", "field").forEach { tag ->
            composeRule.onNodeWithTag(tag).assertHeightIsAtLeast(48.dp)
        }
        composeRule.onNodeWithTag("icon").assertWidthIsAtLeast(48.dp)
        composeRule.onNodeWithTag("icon").assertHeightIsAtLeast(48.dp)
        composeRule.onNodeWithText("Retry").assertHeightIsAtLeast(48.dp)
    }

    @Test
    fun `avatar initials stay inside the 32 dp circle at 200 percent font scale`() {
        var fontScale by mutableFloatStateOf(1f)
        composeRule.setContent {
            CompositionLocalProvider(LocalDensity provides Density(density = 1f, fontScale = fontScale)) {
                EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                    EcosystemAvatar(name = "Ada Lovelace", contentDescription = "Ada Lovelace")
                }
            }
        }
        val avatar = composeRule.onNodeWithContentDescription("Ada Lovelace")
        avatar.assertWidthIsEqualTo(32.dp)
        avatar.assertHeightIsEqualTo(32.dp)
        val normal = avatar.captureToImage()

        composeRule.runOnIdle { fontScale = 2f }
        composeRule.waitForIdle()
        avatar.assertWidthIsEqualTo(32.dp)
        avatar.assertHeightIsEqualTo(32.dp)
        val large = avatar.captureToImage()

        assertTrue(
            "avatar rendering must not change with font scale (initials sized from diameter)",
            imagesEqual(normal, large),
        )
    }

    @Test
    fun `top bar pads status bar insets over continuous background`() {
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                Box(modifier = Modifier.fillMaxSize().background(Color.White)) {
                    EcosystemTopAppBar(
                        title = { Text("Top bar title") },
                        modifier = Modifier.testTag("topbar"),
                        containerColor = Color.Red,
                        windowInsets = WindowInsets(top = 24.dp),
                    )
                }
            }
        }
        val barBounds = composeRule.onNodeWithTag("topbar").getUnclippedBoundsInRoot()
        assertTrue(
            "top bar height includes 24 dp inset + 56 dp row: $barBounds",
            (barBounds.bottom - barBounds.top) >= 80.dp,
        )
        assertEquals(0.dp, barBounds.top)

        val titleBounds = composeRule.onNodeWithText("Top bar title").getUnclippedBoundsInRoot()
        assertTrue("title starts below the status-bar inset: $titleBounds", titleBounds.top >= 24.dp)
        assertTrue("title stays inside the bar row: $titleBounds", titleBounds.bottom <= 80.dp)

        val image = composeRule.onNodeWithTag("topbar").captureToImage()
        val pixels = image.toPixelMap()
        val topInsetPixel = pixels[pixels.width / 2, 2]
        assertEquals(Color.Red.toArgb(), topInsetPixel.toArgb())
    }

    @Test
    fun `chip group wraps chips when font scale grows to 200 percent`() {
        var fontScale by mutableFloatStateOf(1f)
        var containerWidth by mutableStateOf(400.dp)
        composeRule.setContent {
            CompositionLocalProvider(LocalDensity provides Density(density = 1f, fontScale = fontScale)) {
                EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                    EcosystemChipGroup(
                        modifier = Modifier.width(containerWidth).testTag("chips"),
                    ) {
                        EcosystemChip(
                            text = "Label One",
                            modifier = Modifier.testTag("chipA"),
                        )
                        EcosystemChip(
                            text = "Label Two",
                            modifier = Modifier.testTag("chipB"),
                        )
                    }
                }
            }
        }
        composeRule.waitForIdle()
        val initialGroup = composeRule.onNodeWithTag("chips").getUnclippedBoundsInRoot()
        val initialA = composeRule.onNodeWithTag("chipA").getUnclippedBoundsInRoot()
        val initialB = composeRule.onNodeWithTag("chipB").getUnclippedBoundsInRoot()
        assertTrue("chips sit side by side at 100%: A=$initialA B=$initialB", initialB.left >= initialA.right)
        assertTrue("chips share one row at 100%: A=$initialA B=$initialB", initialB.top < initialA.bottom)

        // Fit the container tightly to both chips at 100% so only font scale drives wrapping.
        val fittedWidth = (initialB.right - initialGroup.left) + 1.dp
        composeRule.runOnIdle { containerWidth = fittedWidth }
        composeRule.waitForIdle()
        val fittedA = composeRule.onNodeWithTag("chipA").getUnclippedBoundsInRoot()
        val fittedB = composeRule.onNodeWithTag("chipB").getUnclippedBoundsInRoot()
        assertTrue("both chips still fit at 100%: A=$fittedA B=$fittedB", fittedB.left >= fittedA.right)
        assertTrue("chips still share one row at 100%: A=$fittedA B=$fittedB", fittedB.top < fittedA.bottom)

        composeRule.runOnIdle { fontScale = 2f }
        composeRule.waitForIdle()
        val scaledGroup = composeRule.onNodeWithTag("chips").getUnclippedBoundsInRoot()
        val scaledA = composeRule.onNodeWithTag("chipA").getUnclippedBoundsInRoot()
        val scaledB = composeRule.onNodeWithTag("chipB").getUnclippedBoundsInRoot()
        val scaledGroupWidth = scaledGroup.right - scaledGroup.left
        assertTrue("group width stays at the fitted container: $scaledGroup", scaledGroupWidth <= fittedWidth + 0.1.dp)
        assertTrue("second chip wraps below the first at 200%: A=$scaledA B=$scaledB", scaledB.top >= scaledA.bottom)
        assertTrue("first chip is not clipped at 200%: A=$scaledA group=$scaledGroup", scaledA.left >= scaledGroup.left && scaledA.right <= scaledGroup.right + 0.1.dp)
        assertTrue("second chip is not clipped at 200%: B=$scaledB group=$scaledGroup", scaledB.left >= scaledGroup.left && scaledB.right <= scaledGroup.right + 0.1.dp)
    }

    @Test
    fun `error banner is an assertive live region and offline banner is polite`() {
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                Column {
                    EcosystemErrorBanner(
                        message = "Sync failed",
                        retryLabel = "Retry",
                        onRetry = {},
                    )
                    EcosystemOfflineBanner(text = "Connection lost")
                }
            }
        }
        val errorConfig = composeRule.onNodeWithText("Sync failed").fetchSemanticsNode().config
        assertEquals(LiveRegionMode.Assertive, errorConfig[SemanticsProperties.LiveRegion])
        val offlineConfig = composeRule.onNodeWithText("Connection lost").fetchSemanticsNode().config
        assertEquals(LiveRegionMode.Polite, offlineConfig[SemanticsProperties.LiveRegion])
    }

    @Test
    fun `loading state exposes one polite described node`() {
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemLoadingState(label = "Loading tasks")
            }
        }
        val loading = composeRule.onNodeWithContentDescription("Loading tasks")
        val config = loading.fetchSemanticsNode().config
        assertEquals(listOf("Loading tasks"), config[SemanticsProperties.ContentDescription])
        assertEquals(LiveRegionMode.Polite, config[SemanticsProperties.LiveRegion])
    }

    @Test
    fun `skeleton pulse is skipped under reduced motion`() {
        assertSkeletonFramesDiffer(reduceMotion = true, expectedDifferent = false)
    }

    @Test
    fun `skeleton pulse animates without reduced motion`() {
        assertSkeletonFramesDiffer(reduceMotion = false, expectedDifferent = true)
    }

    private fun assertSkeletonFramesDiffer(reduceMotion: Boolean, expectedDifferent: Boolean) {
        composeRule.mainClock.autoAdvance = false
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = reduceMotion) {
                EcosystemSkeletonList(label = "Loading skeleton", rows = 2)
            }
        }
        composeRule.mainClock.advanceTimeByFrame()
        val skeleton = composeRule.onNodeWithContentDescription("Loading skeleton")
        val first = skeleton.captureToImage()
        composeRule.mainClock.advanceTimeBy(450)
        val second = skeleton.captureToImage()
        if (expectedDifferent) {
            assertFalse("skeleton should pulse when reduce motion is off", imagesEqual(first, second))
        } else {
            assertTrue("skeleton should stay static when reduce motion is on", imagesEqual(first, second))
        }
    }

    private fun imagesEqual(first: ImageBitmap, second: ImageBitmap): Boolean {
        if (first.width != second.width || first.height != second.height) return false
        val firstPixels = first.toPixelMap()
        val secondPixels = second.toPixelMap()
        for (y in 0 until first.height) {
            for (x in 0 until first.width) {
                if (firstPixels[x, y] != secondPixels[x, y]) return false
            }
        }
        return true
    }
}
