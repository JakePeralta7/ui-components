package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.FlowRowScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import io.github.jakeperalta7.uicomponents.tokens.Sizes

/**
 * A compact tone chip: pill surface, optional leading icon and one line of
 * caller-provided text (never generated copy). The icon is decorative; the
 * text carries the meaning.
 */
@Composable
public fun EcosystemChip(
    text: String,
    modifier: Modifier = Modifier,
    tone: EcosystemTone = EcosystemTone.Neutral,
    leadingIcon: ImageVector? = null,
) {
    val colors = EcosystemTheme.colors.tone(tone)
    EcosystemChipSurface(
        containerColor = colors.container,
        contentColor = colors.content,
        modifier = modifier,
    ) {
        if (leadingIcon != null) {
            Icon(
                leadingIcon,
                contentDescription = null,
                modifier = Modifier.size(Sizes.sizeIconSm),
            )
        }
        Text(
            text = text,
            style = MaterialTheme.typography.labelMedium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

/**
 * The chip layout without tone policy: a merged row on a rounded surface.
 * Use it when a host needs colors the tone palette does not express.
 */
@Composable
public fun EcosystemChipSurface(
    containerColor: Color,
    contentColor: Color,
    modifier: Modifier = Modifier,
    shape: Shape = EcosystemTheme.shapes.pill,
    content: @Composable RowScope.() -> Unit,
) {
    Surface(
        color = containerColor,
        contentColor = contentColor,
        shape = shape,
        modifier = modifier,
    ) {
        Row(
            modifier = Modifier
                .padding(
                    horizontal = EcosystemTheme.spacing.sm,
                    vertical = EcosystemTheme.spacing.xs,
                )
                .semantics(mergeDescendants = true) {},
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(EcosystemTheme.spacing.xs),
            content = content,
        )
    }
}

/** A small tonal label without an icon, for counts and short metadata. */
@Composable
public fun EcosystemBadge(
    text: String,
    modifier: Modifier = Modifier,
    tone: EcosystemTone = EcosystemTone.Neutral,
) {
    val colors = EcosystemTheme.colors.tone(tone)
    Surface(
        color = colors.container,
        contentColor = colors.content,
        shape = EcosystemTheme.shapes.pill,
        modifier = modifier.semantics(mergeDescendants = true) {},
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelSmall,
            maxLines = 1,
            modifier = Modifier.padding(
                horizontal = EcosystemTheme.spacing.sm,
                vertical = 2.dp,
            ),
        )
    }
}

/** A selectable filter pill: filled accent when selected, outlined otherwise. */
@Composable
public fun EcosystemFilterPill(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    FilterChip(
        selected = selected,
        onClick = onClick,
        label = { Text(label, maxLines = 1) },
        shape = EcosystemTheme.shapes.pill,
        colors = FilterChipDefaults.filterChipColors(
            selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
            selectedLabelColor = MaterialTheme.colorScheme.onPrimaryContainer,
        ),
        modifier = modifier.heightIn(min = EcosystemTheme.spacing.touchTarget),
    )
}

/** A monospace key badge (`ABC-123`) in a tight tinted rectangle. */
@Composable
public fun EcosystemKeyBadge(text: String, modifier: Modifier = Modifier) {
    Surface(
        color = EcosystemTheme.colors.surfaceMuted,
        contentColor = EcosystemTheme.colors.textMuted,
        shape = EcosystemTheme.shapes.chip,
        modifier = modifier,
    ) {
        Text(
            text = text,
            style = EcosystemTheme.typography.monoSmall,
            maxLines = 1,
            modifier = Modifier.padding(
                horizontal = EcosystemTheme.spacing.xs,
                vertical = 2.dp,
            ),
        )
    }
}

/**
 * A wrapping row for chips/badges: FlowRow so a 200% font scale reflows
 * instead of clipping.
 */
@Composable
public fun EcosystemChipGroup(
    modifier: Modifier = Modifier,
    horizontalArrangement: Arrangement.Horizontal = Arrangement.spacedBy(EcosystemTheme.spacing.sm),
    verticalArrangement: Arrangement.Vertical = Arrangement.spacedBy(EcosystemTheme.spacing.xs),
    content: @Composable FlowRowScope.() -> Unit,
) {
    FlowRow(
        modifier = modifier,
        horizontalArrangement = horizontalArrangement,
        verticalArrangement = verticalArrangement,
        content = content,
    )
}
