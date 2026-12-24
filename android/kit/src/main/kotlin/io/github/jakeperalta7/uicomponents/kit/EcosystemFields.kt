package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector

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
 * callers; see `EcosystemTextFieldCompat.kt`.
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
