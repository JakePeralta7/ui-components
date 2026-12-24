@file:Suppress("DEPRECATION")

package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.text.KeyboardActionScope
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldBuffer
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.VisualTransformation

/**
 * Value/onValueChange compatibility overload for [EcosystemTextField].
 *
 * Compose's `VisualTransformation` is deprecated in the supported Compose BOM
 * (`2026.11.01` / UI 1.13.0) in favor of `OutputTransformation`. This overload
 * keeps the existing caller API working by backing the field with a remembered
 * [TextFieldState] and adapting [visualTransformation] to
 * [OutputTransformation] (text plus span/paragraph styles; an explicit
 * `OffsetMapping` is not transferred, so callers needing custom cursor mapping
 * should move to the state-based overload with a native `OutputTransformation`).
 *
 * External [value] updates replace the field text; callbacks only fire for
 * user edits and receive the untransformed text. New callers should use the
 * state-based overload.
 */
@Composable
public fun EcosystemTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    isError: Boolean = false,
    supportingText: String? = null,
    placeholder: String? = null,
    leadingIcon: ImageVector? = null,
    trailingIcon: (@Composable () -> Unit)? = null,
    visualTransformation: VisualTransformation = VisualTransformation.None,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    singleLine: Boolean = true,
) {
    val state = remember { TextFieldState(initialText = value) }
    val lastKnownValue = remember { mutableStateOf(value) }
    val latestOnValueChange by rememberUpdatedState(onValueChange)

    LaunchedEffect(value) {
        if (value != lastKnownValue.value) {
            lastKnownValue.value = value
            if (state.text.toString() != value) {
                state.edit { replace(0, length, value) }
            }
        }
    }
    LaunchedEffect(state) {
        snapshotFlow { state.text.toString() }.collect { text ->
            if (text != lastKnownValue.value) {
                lastKnownValue.value = text
                latestOnValueChange(text)
            }
        }
    }

    val outputTransformation = if (visualTransformation == VisualTransformation.None) {
        null
    } else {
        remember(visualTransformation) {
            VisualTransformationOutput(visualTransformation)
        }
    }
    EcosystemTextField(
        state = state,
        label = label,
        modifier = modifier,
        enabled = enabled,
        isError = isError,
        supportingText = supportingText,
        placeholder = placeholder,
        leadingIcon = leadingIcon,
        trailingIcon = trailingIcon,
        outputTransformation = outputTransformation,
        keyboardOptions = keyboardOptions,
        onKeyboardAction = keyboardActions.asActionHandler(keyboardOptions.imeAction),
        lineLimits = if (singleLine) TextFieldLineLimits.SingleLine else TextFieldLineLimits.Default,
    )
}

private fun KeyboardActions.asActionHandler(imeAction: ImeAction): KeyboardActionHandler =
    KeyboardActionHandler { performDefaultAction ->
        val callback = when (imeAction) {
            ImeAction.Done -> onDone
            ImeAction.Go -> onGo
            ImeAction.Next -> onNext
            ImeAction.Previous -> onPrevious
            ImeAction.Search -> onSearch
            ImeAction.Send -> onSend
            else -> null
        }
        if (callback != null) {
            val scope = object : KeyboardActionScope {
                override fun defaultKeyboardAction(imeAction: ImeAction) {
                    performDefaultAction()
                }
            }
            scope.callback()
        } else {
            performDefaultAction()
        }
    }

private class VisualTransformationOutput(
    private val transformation: VisualTransformation,
) : OutputTransformation {
    override fun TextFieldBuffer.transformOutput() {
        val original = AnnotatedString(asCharSequence().toString())
        val output = transformation.filter(original).text
        if (output.text != original.text) {
            replace(0, length, output.text)
        }
        output.spanStyles.forEach { range ->
            addStyle(range.item, range.start, range.end)
        }
        output.paragraphStyles.forEach { range ->
            addStyle(range.item, range.start, range.end)
        }
    }
}
