package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp

/**
 * Centred progress with exactly one spoken announcement ([label], required so
 * the kit ships no English copy), not a second stop for the spinner or text.
 */
@Composable
public fun EcosystemLoadingState(
    label: String,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .clearAndSetSemantics {
                contentDescription = label
                liveRegion = LiveRegionMode.Polite
            },
        contentAlignment = Alignment.Center,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(EcosystemTheme.spacing.md),
        ) {
            CircularProgressIndicator()
            Text(label, style = MaterialTheme.typography.bodyMedium)
        }
    }
}

/**
 * A pane with nothing to show: a large quiet glyph, a title, one sentence and
 * an optional action. Wrap it with `Modifier.fillMaxSize()` when it owns the
 * whole pane. All text is caller-provided.
 */
@Composable
public fun EcosystemContentUnavailable(
    icon: ImageVector,
    title: String,
    description: String,
    modifier: Modifier = Modifier,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
) {
    Column(
        modifier = modifier.padding(EcosystemTheme.spacing.xxxl),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Surface(
            color = EcosystemTheme.colors.surfaceMuted,
            contentColor = EcosystemTheme.colors.textMuted,
            shape = CircleShape,
            modifier = Modifier.size(64.dp),
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(icon, contentDescription = null, modifier = Modifier.size(28.dp))
            }
        }
        Text(
            text = title,
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.onSurface,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .padding(top = EcosystemTheme.spacing.lg)
                .semantics { heading() },
        )
        Text(
            text = description,
            style = MaterialTheme.typography.bodyMedium,
            color = EcosystemTheme.colors.textMuted,
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(top = EcosystemTheme.spacing.sm),
        )
        if (actionLabel != null && onAction != null) {
            EcosystemSecondaryButton(
                text = actionLabel,
                onClick = onAction,
                modifier = Modifier.padding(top = EcosystemTheme.spacing.xl),
            )
        }
    }
}

/** Empty pane; [title] and [detail] are required caller-provided copy. */
@Composable
public fun EcosystemEmptyState(
    title: String,
    detail: String,
    modifier: Modifier = Modifier,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
) {
    EcosystemContentUnavailable(
        icon = EcosystemIcons.Folder,
        title = title,
        description = detail,
        modifier = modifier.fillMaxSize(),
        actionLabel = actionLabel,
        onAction = onAction,
    )
}

/** Failed pane with an optional retry action. */
@Composable
public fun EcosystemErrorState(
    title: String,
    message: String,
    modifier: Modifier = Modifier,
    retryLabel: String? = null,
    onRetry: (() -> Unit)? = null,
) {
    EcosystemContentUnavailable(
        icon = EcosystemIcons.ErrorCircle,
        title = title,
        description = message,
        modifier = modifier.fillMaxSize(),
        actionLabel = if (onRetry != null) retryLabel else null,
        onAction = onRetry,
    )
}

/**
 * Inline failure that keeps the loaded content visible. Announced assertively
 * so a failed refresh is not silent.
 */
@Composable
public fun EcosystemErrorBanner(
    message: String,
    modifier: Modifier = Modifier,
    retryLabel: String? = null,
    onRetry: (() -> Unit)? = null,
) {
    val colors = EcosystemTheme.colors
    Surface(
        color = colors.dangerContainer,
        contentColor = colors.onDangerContainer,
        shape = EcosystemTheme.shapes.card,
        modifier = modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier.padding(
                start = EcosystemTheme.spacing.md,
                end = EcosystemTheme.spacing.xs,
                top = EcosystemTheme.spacing.xs,
                bottom = EcosystemTheme.spacing.xs,
            ),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(EcosystemTheme.spacing.sm),
        ) {
            Icon(
                EcosystemIcons.ErrorCircle,
                contentDescription = null,
                modifier = Modifier.size(18.dp),
            )
            Text(
                text = message,
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier
                    .weight(1f)
                    // The live region belongs to the node that carries the
                    // text; an unmerged Surface would announce nothing.
                    .semantics { liveRegion = LiveRegionMode.Assertive },
                maxLines = 3,
                overflow = TextOverflow.Ellipsis,
            )
            if (onRetry != null && retryLabel != null) {
                TextButton(
                    onClick = onRetry,
                    modifier = Modifier.heightIn(min = EcosystemTheme.spacing.touchTarget),
                ) {
                    Text(retryLabel, style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

/** A thin connection notice, shown only when the live channel is down. */
@Composable
public fun EcosystemOfflineBanner(text: String, modifier: Modifier = Modifier) {
    val colors = EcosystemTheme.colors
    Surface(
        color = colors.warningContainer,
        contentColor = colors.onWarningContainer,
        modifier = modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier.padding(
                horizontal = EcosystemTheme.spacing.screenInset,
                vertical = EcosystemTheme.spacing.xs,
            ),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(EcosystemTheme.spacing.sm),
        ) {
            Icon(
                EcosystemIcons.CloudOff,
                contentDescription = null,
                modifier = Modifier.size(16.dp),
            )
            Text(
                text = text,
                style = MaterialTheme.typography.labelMedium,
                modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite },
            )
        }
    }
}

/**
 * Placeholder rows while a list loads: a pulse (skipped under reduced motion)
 * and one spoken announcement for the whole block ([label], required).
 */
@Composable
public fun EcosystemSkeletonList(
    label: String,
    modifier: Modifier = Modifier,
    rows: Int = 6,
) {
    val reduceMotion = EcosystemTheme.reduceMotion
    // Infinite decoration is the one animation the platform's animator scale
    // does not stop, so it is skipped entirely under reduced motion.
    val alpha = if (reduceMotion) {
        0.5f
    } else {
        val transition = rememberInfiniteTransition(label = "ecosystem-skeleton")
        val pulsing by transition.animateFloat(
            initialValue = 0.35f,
            targetValue = 0.75f,
            animationSpec = infiniteRepeatable(
                tween(durationMillis = 900),
                RepeatMode.Reverse,
            ),
            label = "ecosystem-skeleton-alpha",
        )
        pulsing
    }
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clearAndSetSemantics { contentDescription = label },
    ) {
        repeat(rows) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(64.dp)
                    .padding(horizontal = EcosystemTheme.spacing.screenInset),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(EcosystemTheme.spacing.md),
            ) {
                Box(
                    Modifier
                        .size(28.dp)
                        .background(
                            EcosystemTheme.colors.surfaceMuted.copy(alpha = alpha),
                            CircleShape,
                        ),
                )
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(EcosystemTheme.spacing.sm),
                ) {
                    Box(
                        Modifier
                            .fillMaxWidth(0.62f)
                            .height(12.dp)
                            .background(
                                EcosystemTheme.colors.surfaceMuted.copy(alpha = alpha),
                                RoundedCornerShape(EcosystemTheme.spacing.xxs),
                            ),
                    )
                    Box(
                        Modifier
                            .fillMaxWidth(0.38f)
                            .height(10.dp)
                            .background(
                                EcosystemTheme.colors.surfaceMuted.copy(alpha = alpha),
                                RoundedCornerShape(EcosystemTheme.spacing.xxs),
                            ),
                    )
                }
            }
            EcosystemDivider()
        }
    }
}
