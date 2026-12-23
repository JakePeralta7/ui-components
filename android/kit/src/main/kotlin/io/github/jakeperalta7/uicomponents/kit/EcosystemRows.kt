package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import io.github.jakeperalta7.uicomponents.tokens.Sizes

/**
 * The shared list row: optional leading slot, a title and subtitle, optional
 * trailing slot and a hairline divider. When clickable it is one merged button
 * node with an optional spoken action label ([onClickLabel]).
 */
@Composable
public fun EcosystemListRow(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
    onClick: (() -> Unit)? = null,
    onClickLabel: String? = null,
    minHeight: Dp = EcosystemTheme.spacing.rowMinHeight,
    showDivider: Boolean = true,
    titleColor: Color = MaterialTheme.colorScheme.onSurface,
    titleMaxLines: Int = 1,
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .then(
                    if (onClick != null) {
                        Modifier.clickable(
                            onClickLabel = onClickLabel,
                            role = Role.Button,
                            onClick = onClick,
                        )
                    } else {
                        Modifier
                    },
                )
                .heightIn(min = minHeight)
                .padding(
                    horizontal = EcosystemTheme.spacing.screenInset,
                    vertical = EcosystemTheme.spacing.sm,
                ),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(EcosystemTheme.spacing.md),
        ) {
            leading?.invoke()
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    color = titleColor,
                    maxLines = titleMaxLines,
                    overflow = TextOverflow.Ellipsis,
                )
                if (subtitle != null) {
                    Text(
                        text = subtitle,
                        style = MaterialTheme.typography.bodySmall,
                        color = EcosystemTheme.colors.textFaint,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            trailing?.invoke()
        }
        if (showDivider) {
            EcosystemDivider()
        }
    }
}

/**
 * A section label, optionally with a mono count and a trailing slot. The text
 * is rendered exactly as given (callers pass already-cased, localized text).
 *
 * When [countDescription] is supplied, the visible bare count is announced
 * with that caller-provided description instead (for example a localized
 * "3 items" string from the host app).
 */
@Composable
public fun EcosystemSectionHeader(
    title: String,
    modifier: Modifier = Modifier,
    count: Int? = null,
    countDescription: String? = null,
    trailing: (@Composable () -> Unit)? = null,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(
                horizontal = EcosystemTheme.spacing.screenInset,
                vertical = EcosystemTheme.spacing.sm,
            ),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(EcosystemTheme.spacing.sm),
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.labelSmall,
            color = EcosystemTheme.colors.textFaint,
            modifier = Modifier
                .weight(1f)
                .semantics { heading() },
        )
        if (count != null) {
            Text(
                text = count.toString(),
                style = EcosystemTheme.typography.monoSmall,
                color = EcosystemTheme.colors.textFaint,
                modifier = if (countDescription != null) {
                    Modifier.semantics { contentDescription = countDescription }
                } else {
                    Modifier
                },
            )
        }
        trailing?.invoke()
    }
}

/** A grouped settings section: a titled, hairline-bordered card of rows. */
@Composable
public fun EcosystemGroupedSection(
    title: String,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(modifier = modifier.fillMaxWidth()) {
        EcosystemSectionHeader(title)
        Surface(
            color = EcosystemTheme.colors.surface,
            shape = EcosystemTheme.shapes.card,
            border = BorderStroke(EcosystemTheme.spacing.hairline, EcosystemTheme.colors.hairline),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = EcosystemTheme.spacing.screenInset),
        ) {
            Column(content = content)
        }
    }
}

/**
 * A settings row with a leading icon, label, optional value and an automatic
 * chevron when it is clickable (unless destructive or a custom [trailing] is
 * supplied). Destructive rows use the danger tone.
 */
@Composable
public fun EcosystemSettingsRow(
    icon: ImageVector,
    title: String,
    modifier: Modifier = Modifier,
    value: String? = null,
    onClick: (() -> Unit)? = null,
    onClickLabel: String? = null,
    destructive: Boolean = false,
    showDivider: Boolean = true,
    trailing: (@Composable () -> Unit)? = null,
) {
    val colors = EcosystemTheme.colors
    val contentColor = if (destructive) colors.danger else MaterialTheme.colorScheme.onSurface
    EcosystemListRow(
        title = title,
        modifier = modifier,
        subtitle = value,
        leading = {
            Icon(
                icon,
                contentDescription = null,
                modifier = Modifier.size(Sizes.sizeIconMd),
                tint = if (destructive) colors.danger else colors.textMuted,
            )
        },
        trailing = trailing ?: if (onClick != null && !destructive) {
            {
                Icon(
                    EcosystemIcons.ChevronRight,
                    contentDescription = null,
                    modifier = Modifier.size(Sizes.sizeIconSm),
                    tint = colors.textFaint,
                )
            }
        } else {
            null
        },
        onClick = onClick,
        onClickLabel = onClickLabel,
        minHeight = 56.dp,
        showDivider = showDivider,
        titleColor = contentColor,
    )
}

/**
 * One aligned label/value pair for a property grid. The label column is fixed
 * so values line up; the value can be a chip, text or any slot.
 */
@Composable
public fun EcosystemPropertyRow(
    label: String,
    modifier: Modifier = Modifier,
    labelWidth: Dp = 104.dp,
    value: @Composable () -> Unit,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = EcosystemTheme.spacing.rowMinHeight),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(modifier = Modifier.width(labelWidth)) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = EcosystemTheme.colors.textFaint,
            )
        }
        Box(modifier = Modifier.weight(1f)) { value() }
    }
}
