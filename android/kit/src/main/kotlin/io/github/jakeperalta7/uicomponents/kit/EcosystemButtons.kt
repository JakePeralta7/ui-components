package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp

/**
 * The primary action: a 48 dp Material button with an optional in-place
 * progress indicator. While [loading] the button is disabled (no double tap)
 * and only its label is announced.
 */
@Composable
public fun EcosystemPrimaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
) {
    Button(
        onClick = onClick,
        modifier = modifier.heightIn(min = EcosystemTheme.spacing.touchTarget),
        enabled = enabled && !loading,
        shape = MaterialTheme.shapes.small,
    ) {
        ButtonContent(text = text, loading = loading)
    }
}

/** The secondary action: an outlined 48 dp button. */
@Composable
public fun EcosystemSecondaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
) {
    OutlinedButton(
        onClick = onClick,
        modifier = modifier.heightIn(min = EcosystemTheme.spacing.touchTarget),
        enabled = enabled && !loading,
        shape = MaterialTheme.shapes.small,
    ) {
        ButtonContent(text = text, loading = loading)
    }
}

/** A quiet 48 dp text action. */
@Composable
public fun EcosystemTextButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    TextButton(
        onClick = onClick,
        modifier = modifier.heightIn(min = EcosystemTheme.spacing.touchTarget),
        enabled = enabled,
    ) {
        Text(text)
    }
}

/**
 * A 48 dp icon action. [contentDescription] is required: pass a localized
 * label, or `null` only when a surrounding merged row already announces the
 * action.
 */
@Composable
public fun EcosystemIconButton(
    icon: ImageVector,
    contentDescription: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    tint: Color = LocalContentColor.current,
) {
    IconButton(
        onClick = onClick,
        modifier = modifier.size(EcosystemTheme.spacing.touchTarget),
        enabled = enabled,
    ) {
        Icon(icon, contentDescription = contentDescription, tint = tint)
    }
}

@Composable
private fun ButtonContent(text: String, loading: Boolean) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        if (loading) {
            CircularProgressIndicator(
                modifier = Modifier
                    .size(18.dp)
                    .clearAndSetSemantics {},
                strokeWidth = 2.dp,
                color = LocalContentColor.current,
            )
            Spacer(Modifier.width(EcosystemTheme.spacing.sm))
        }
        Text(text)
    }
}
