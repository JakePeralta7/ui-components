package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.background

/**
 * The canvas title bar: flat background, a 48 dp back target, a start-aligned
 * title and plain icon actions. A hairline appears only when the caller
 * reports scrolled content, instead of Material's tonal scrolled color.
 *
 * Insets are padded here (the Material scaffold does not inset its topBar
 * slot), so it works directly inside [EcosystemScaffold].
 */
@Composable
public fun EcosystemTopAppBar(
    title: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    navigation: (@Composable () -> Unit)? = null,
    actions: @Composable RowScope.() -> Unit = {},
    hairline: Boolean = false,
    containerColor: Color = MaterialTheme.colorScheme.background,
    windowInsets: WindowInsets = TopAppBarDefaults.windowInsets,
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(containerColor)
            .windowInsetsPadding(windowInsets),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = EcosystemTheme.spacing.topBarHeight)
                .padding(horizontal = EcosystemTheme.spacing.xs),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            navigation?.invoke()
            ProvideTextStyle(MaterialTheme.typography.titleMedium) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .padding(
                            start = if (navigation == null) {
                                EcosystemTheme.spacing.md
                            } else {
                                EcosystemTheme.spacing.xs
                            },
                            end = EcosystemTheme.spacing.xs,
                        ),
                    contentAlignment = Alignment.CenterStart,
                ) {
                    title()
                }
            }
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(EcosystemTheme.spacing.xxs),
                content = actions,
            )
        }
        HorizontalDivider(
            color = if (hairline) EcosystemTheme.colors.hairline else Color.Transparent,
        )
    }
}

/**
 * The 48 dp back target every pushed screen uses (never a text button).
 * [contentDescription] is required: callers pass a localized string resource.
 */
@Composable
public fun EcosystemBackButton(
    onClick: () -> Unit,
    contentDescription: String,
    modifier: Modifier = Modifier,
) {
    EcosystemIconButton(
        icon = EcosystemIcons.ArrowBack,
        contentDescription = contentDescription,
        onClick = onClick,
        modifier = modifier,
    )
}

/** A single-line top-bar title with ellipsis. */
@Composable
public fun EcosystemTopBarTitle(text: String, modifier: Modifier = Modifier) {
    Text(
        text = text,
        modifier = modifier,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
    )
}
