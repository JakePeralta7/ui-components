package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.text.KeyboardActionScope
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldBuffer
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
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

/**
 * The shared text field: token control corners, a 48 dp minimum touch height,
 * an error border from the control-outline role (>= 3:1) and inline supporting
 * text. [label] is required and caller-localized; errors are the caller's
 * user-facing message.
 *
 * State is owned by the caller via [state] (`TextFieldState`), and output
 * formatting/masking uses Compose's non-deprecated [OutputTransformation]
 * (`transformOutput`) instead of the deprecated `VisualTransformation`.
 * [lineLimits] defaults to single-line to match the kit's prior behavior; pass
 * [TextFieldLineLimits.Default] or [TextFieldLineLimits.MultiLine] for
 * multi-line input.
 *
 * A value/onValueChange compatibility overload remains available for existing
 * callers in this file.
 */
@Composable
public fun EcosystemTextField(
    state: TextFieldState,
    label: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    isError: Boolean = false,
    supportingText: String? = null,
    placeholder: String? = null,
    leadingIcon: ImageVector? = null,
    trailingIcon: (@Composable () -> Unit)? = null,
    outputTransformation: OutputTransformation? = null,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    onKeyboardAction: KeyboardActionHandler? = null,
    lineLimits: TextFieldLineLimits = TextFieldLineLimits.SingleLine,
) {
    OutlinedTextField(
        state = state,
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = EcosystemTheme.spacing.touchTarget),
        enabled = enabled,
        label = { Text(text = label) },
        placeholder = placeholder?.let { text -> { Text(text) } },
        supportingText = supportingText?.let { text -> { Text(text) } },
        leadingIcon = leadingIcon?.let { icon ->
            { Icon(icon, contentDescription = null) }
        },
        trailingIcon = trailingIcon,
        isError = isError,
        outputTransformation = outputTransformation,
        keyboardOptions = keyboardOptions,
        onKeyboardAction = onKeyboardAction,
        lineLimits = lineLimits,
        shape = MaterialTheme.shapes.small,
    )
}

/**
 * Value/onValueChange compatibility overload for [EcosystemTextField].
 *
 * Compose's `VisualTransformation` is deprecated in the supported Compose BOM
 * (`2026.11.01` / UI 1.13.0) in favor of `OutputTransformation`. This overload
 * keeps the existing caller API (and its original `EcosystemFieldsKt` source
 * facade) working by backing the field with a remembered [TextFieldState] and
 * adapting [visualTransformation] to [OutputTransformation] (text plus
 * span/paragraph styles; an explicit `OffsetMapping` is not transferred, so
 * callers needing custom cursor mapping should move to the state-based
 * overload with a native `OutputTransformation`).
 *
 * Controlled behavior: [onValueChange] is called only for user edits and
 * receives the untransformed text. If the parent rejects or normalizes an edit
 * by leaving or assigning a different [value], the field restores the parent
 * [value] instead of keeping the rejected text. External [value] updates
 * replace the field text.
 *
 * Keyboard actions: the requested [keyboardOptions].imeAction selects the
 * matching [KeyboardActions] callback; single-line `ImeAction.Default` and
 * `ImeAction.Unspecified` (including `KeyboardOptions.Default`) map to
 * [KeyboardActions.onDone] (the platform default, also normalized onto the
 * wrapped single-line field) and fall back to the default action for
 * multi-line fields. The state-based keyboard action handler does not
 * receive the action the IME actually emitted, so a platform override of
 * the requested action is not reproduced.
 *
 * New callers should use the state-based overload.
 */
@Suppress("DEPRECATION")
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
    visualTransformation: androidx.compose.ui.text.input.VisualTransformation =
        androidx.compose.ui.text.input.VisualTransformation.None,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    singleLine: Boolean = true,
) {
    val state = remember { TextFieldState(initialText = value) }
    val lastKnownValue = remember { mutableStateOf(value) }
    val pendingEdit = remember { mutableStateOf<String?>(null) }
    val latestOnValueChange by rememberUpdatedState(onValueChange)

    // Reconcile parent value and user edits after composition: accepted edits
    // clear the pending marker; a rejected or normalized edit is replaced by
    // the parent value (matching the controlled value/onValueChange contract).
    LaunchedEffect(value, pendingEdit.value) {
        val pending = pendingEdit.value
        when {
            pending == null -> {
                if (value != lastKnownValue.value) {
                    lastKnownValue.value = value
                    if (state.text.toString() != value) {
                        state.edit { replace(0, length, value) }
                    }
                }
            }
            pending == value -> {
                lastKnownValue.value = value
                pendingEdit.value = null
            }
            else -> {
                lastKnownValue.value = value
                if (state.text.toString() != value) {
                    state.edit { replace(0, length, value) }
                }
                pendingEdit.value = null
            }
        }
    }
    LaunchedEffect(state) {
        snapshotFlow { state.text.toString() }.collect { text ->
            if (text != lastKnownValue.value) {
                lastKnownValue.value = text
                pendingEdit.value = text
                latestOnValueChange(text)
            }
        }
    }

    val outputTransformation = if (
        visualTransformation == androidx.compose.ui.text.input.VisualTransformation.None
    ) {
        null
    } else {
        remember(visualTransformation) {
            VisualTransformationOutput(visualTransformation)
        }
    }
    val effectiveKeyboardOptions = remember(keyboardOptions, singleLine) {
        val unspecifiedOrDefault = keyboardOptions.imeAction == ImeAction.Default ||
            keyboardOptions.imeAction == ImeAction.Unspecified
        if (singleLine && unspecifiedOrDefault) {
            keyboardOptions.copy(imeAction = ImeAction.Done)
        } else {
            keyboardOptions
        }
    }
    val actionHandler = remember(keyboardActions, keyboardOptions.imeAction, singleLine) {
        keyboardActions.asActionHandler(
            imeAction = keyboardOptions.imeAction,
            singleLine = singleLine,
        )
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
        keyboardOptions = effectiveKeyboardOptions,
        onKeyboardAction = actionHandler,
        lineLimits = if (singleLine) TextFieldLineLimits.SingleLine else TextFieldLineLimits.Default,
    )
}

private fun KeyboardActions.asActionHandler(
    imeAction: ImeAction,
    singleLine: Boolean,
): KeyboardActionHandler =
    KeyboardActionHandler { performDefaultAction ->
        val callback = when (imeAction) {
            ImeAction.Done -> onDone
            ImeAction.Go -> onGo
            ImeAction.Next -> onNext
            ImeAction.Previous -> onPrevious
            ImeAction.Search -> onSearch
            ImeAction.Send -> onSend
            // KeyboardOptions.Default carries ImeAction.Unspecified in this
            // Compose version; both unspecified and Default resolve to Done
            // for single-line fields, while multi-line falls through to the
            // newline default action.
            ImeAction.Default, ImeAction.Unspecified -> if (singleLine) onDone else null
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

@Suppress("DEPRECATION")
private class VisualTransformationOutput(
    private val transformation: androidx.compose.ui.text.input.VisualTransformation,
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
