@file:Suppress("DEPRECATION")

package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldBuffer
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.unit.dp
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.OffsetMapping
import androidx.compose.ui.text.input.TransformedText
import androidx.compose.ui.text.input.VisualTransformation
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w411dp-h891dp")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class EcosystemTextFieldUiTest {
    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun `state based field uses OutputTransformation and preserves raw state`() {
        val state = TextFieldState(initialText = "secret")
        val mask = object : OutputTransformation {
            override fun TextFieldBuffer.transformOutput() {
                replace(0, length, "•".repeat(length))
            }
        }
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemTextField(
                    state = state,
                    label = "Token",
                    modifier = Modifier.testTag("token"),
                    outputTransformation = mask,
                )
            }
        }
        val field = composeRule.onNodeWithTag("token")
        field.assertHeightIsAtLeast(48.dp)
        val config = field.fetchSemanticsNode().config
        assertEquals("••••••", config[SemanticsProperties.EditableText].text)
        assertEquals("secret", config[SemanticsProperties.InputText].text)
        assertEquals("secret", state.text.toString())

        field.performTextReplacement("new-token")
        composeRule.waitForIdle()
        val updated = composeRule.onNodeWithTag("token").fetchSemanticsNode().config
        assertEquals("•••••••••", updated[SemanticsProperties.EditableText].text)
        assertEquals("new-token", state.text.toString())
    }

    @Test
    fun `state based field supports keyboard action handler`() {
        val state = TextFieldState()
        var doneCount = 0
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemTextField(
                    state = state,
                    label = "Search",
                    modifier = Modifier.testTag("search"),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                    onKeyboardAction = { doneCount++ },
                )
            }
        }
        val node = composeRule.onNodeWithTag("search")
        node.assertHeightIsAtLeast(48.dp)
        node.performTextInput("query")
        node.performImeAction()
        composeRule.waitForIdle()
        assertEquals("query", state.text.toString())
        assertEquals(1, doneCount)
    }

    @Test
    fun `value compat overload keeps password transformation and raw callbacks`() {
        val rawValue = mutableStateOf("")
        val emitted = mutableListOf<String>()
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemTextField(
                    value = rawValue.value,
                    onValueChange = {
                        emitted += it
                        rawValue.value = it
                    },
                    label = "Password",
                    modifier = Modifier.testTag("password"),
                    visualTransformation = VisualTransformation { text ->
                        TransformedText(AnnotatedString("•".repeat(text.length)), OffsetMapping.Identity)
                    },
                )
            }
        }
        val field = composeRule.onNodeWithTag("password")
        field.assertHeightIsAtLeast(48.dp)
        field.performTextInput("hunter2")
        composeRule.waitForIdle()
        assertEquals("hunter2", rawValue.value)
        assertEquals(listOf("hunter2"), emitted)
        val config = composeRule.onNodeWithTag("password").fetchSemanticsNode().config
        assertEquals("•••••••", config[SemanticsProperties.EditableText].text)
        assertEquals("hunter2", config[SemanticsProperties.InputText].text)

        composeRule.runOnIdle { rawValue.value = "ext" }
        composeRule.waitForIdle()
        val synced = composeRule.onNodeWithTag("password").fetchSemanticsNode().config
        assertEquals("•••", synced[SemanticsProperties.EditableText].text)
        assertEquals("ext", synced[SemanticsProperties.InputText].text)
        assertEquals("external update must not call onValueChange", listOf("hunter2"), emitted)
    }

    @Test
    fun `value compat overload forwards every keyboard action`() {
        val rawValue = mutableStateOf("")
        val events = mutableListOf<String>()
        val keyboardActions = KeyboardActions(
            onDone = { events += "done" },
            onGo = { events += "go" },
            onNext = { events += "next" },
            onPrevious = { events += "previous" },
            onSearch = { events += "search" },
            onSend = { events += "send" },
        )
        val options = mutableStateOf(KeyboardOptions(imeAction = ImeAction.Done))
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemTextField(
                    value = rawValue.value,
                    onValueChange = { rawValue.value = it },
                    label = "Query",
                    modifier = Modifier.testTag("query"),
                    keyboardOptions = options.value,
                    keyboardActions = keyboardActions,
                )
            }
        }
        val field = composeRule.onNodeWithTag("query")
        field.performTextInput("abc")
        composeRule.waitForIdle()
        assertEquals("abc", rawValue.value)

        listOf(
            ImeAction.Done to "done",
            ImeAction.Go to "go",
            ImeAction.Next to "next",
            ImeAction.Previous to "previous",
            ImeAction.Search to "search",
            ImeAction.Send to "send",
        ).forEach { (action, expected) ->
            composeRule.runOnIdle {
                options.value = KeyboardOptions(imeAction = action)
            }
            composeRule.waitForIdle()
            composeRule.onNodeWithTag("query").performImeAction()
            assertEquals("callback for $action", expected, events.last())
        }
        assertEquals(6, events.size)
    }

    @Test
    fun `value compat overload maps default keyboard options to onDone`() {
        val rawValue = mutableStateOf("")
        var doneCount = 0
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemTextField(
                    value = rawValue.value,
                    onValueChange = { rawValue.value = it },
                    label = "Query",
                    modifier = Modifier.testTag("query"),
                    keyboardOptions = KeyboardOptions.Default,
                    keyboardActions = KeyboardActions(onDone = { doneCount++ }),
                    singleLine = true,
                )
            }
        }
        val field = composeRule.onNodeWithTag("query")
        field.performTextInput("abc")
        field.performImeAction()
        composeRule.waitForIdle()
        assertEquals("abc", rawValue.value)
        assertEquals(1, doneCount)
    }

    @Test
    fun `value compat overload restores parent value when edit is rejected`() {
        val rawValue = mutableStateOf("abc")
        val emitted = mutableListOf<String>()
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemTextField(
                    value = rawValue.value,
                    onValueChange = { emitted += it },
                    label = "Code",
                    modifier = Modifier.testTag("code"),
                )
            }
        }
        val field = composeRule.onNodeWithTag("code")
        field.performTextReplacement("abcX")
        composeRule.waitForIdle()
        assertEquals("abc", rawValue.value)
        assertEquals(listOf("abcX"), emitted)
        val config = composeRule.onNodeWithTag("code").fetchSemanticsNode().config
        assertEquals("abc", config[SemanticsProperties.EditableText].text)
        assertEquals("abc", config[SemanticsProperties.InputText].text)
    }

    @Test
    fun `value compat overload restores normalized parent value`() {
        val rawValue = mutableStateOf("")
        val emitted = mutableListOf<String>()
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemTextField(
                    value = rawValue.value,
                    onValueChange = { candidate ->
                        emitted += candidate
                        rawValue.value = candidate.uppercase()
                    },
                    label = "Upper",
                    modifier = Modifier.testTag("upper"),
                )
            }
        }
        val field = composeRule.onNodeWithTag("upper")
        field.performTextInput("abc")
        composeRule.waitForIdle()
        assertEquals("ABC", rawValue.value)
        assertEquals(listOf("abc"), emitted)
        val config = composeRule.onNodeWithTag("upper").fetchSemanticsNode().config
        assertEquals("ABC", config[SemanticsProperties.EditableText].text)
        assertEquals("ABC", config[SemanticsProperties.InputText].text)
    }

    @Test
    fun `value compat overload reconciles accepted and rejected formatted edits`() {
        val rawValue = mutableStateOf("")
        val emitted = mutableListOf<String>()
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemTextField(
                    value = rawValue.value,
                    onValueChange = { candidate ->
                        emitted += candidate
                        if (candidate.length <= 4) rawValue.value = candidate
                    },
                    label = "Card",
                    modifier = Modifier.testTag("card"),
                    visualTransformation = object : VisualTransformation {
                        override fun filter(text: AnnotatedString): TransformedText {
                            val raw = text.text
                            if (raw.length <= 3) return TransformedText(text, OffsetMapping.Identity)
                            val formatted = raw.substring(0, 3) + "-" + raw.substring(3)
                            return TransformedText(AnnotatedString(formatted), OffsetMapping.Identity)
                        }
                    },
                )
            }
        }
        val field = composeRule.onNodeWithTag("card")
        field.performTextInput("1234")
        composeRule.waitForIdle()
        assertEquals("1234", rawValue.value)
        assertEquals(listOf("1234"), emitted)
        val accepted = composeRule.onNodeWithTag("card").fetchSemanticsNode().config
        assertEquals("123-4", accepted[SemanticsProperties.EditableText].text)
        assertEquals("1234", accepted[SemanticsProperties.InputText].text)

        field.performTextInput("5")
        composeRule.waitForIdle()
        assertEquals("1234", rawValue.value)
        assertEquals(listOf("1234", "12345"), emitted)
        val rejected = composeRule.onNodeWithTag("card").fetchSemanticsNode().config
        assertEquals("123-4", rejected[SemanticsProperties.EditableText].text)
        assertEquals("1234", rejected[SemanticsProperties.InputText].text)
    }

    @Test
    fun `value compat overload adapts formatting transformation`() {
        val rawValue = mutableStateOf("")
        composeRule.setContent {
            EcosystemTheme(darkTheme = false, highContrast = false, reduceMotion = true) {
                EcosystemTextField(
                    value = rawValue.value,
                    onValueChange = { rawValue.value = it },
                    label = "Card",
                    modifier = Modifier.testTag("card"),
                    visualTransformation = object : VisualTransformation {
                        override fun filter(text: AnnotatedString): TransformedText {
                            val raw = text.text
                            if (raw.length <= 3) return TransformedText(text, OffsetMapping.Identity)
                            val formatted = raw.substring(0, 3) + "-" + raw.substring(3)
                            return TransformedText(AnnotatedString(formatted), OffsetMapping.Identity)
                        }
                    },
                )
            }
        }
        val field = composeRule.onNodeWithTag("card")
        field.performTextInput("123456")
        composeRule.waitForIdle()
        assertEquals("123456", rawValue.value)
        val config = composeRule.onNodeWithTag("card").fetchSemanticsNode().config
        assertEquals("123-456", config[SemanticsProperties.EditableText].text)
        assertEquals("123456", config[SemanticsProperties.InputText].text)
    }
}
