package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** Up to two initials from a display name or username (`?` when blank). */
public fun initialsOf(name: String?): String {
    val words = name?.trim()?.split(Regex("\\s+"))?.filter { it.isNotEmpty() }.orEmpty()
    if (words.isEmpty()) return "?"
    return words.take(2).map { it.first().uppercaseChar() }.joinToString("")
}

/**
 * A deterministic initials avatar. Decorative by default (it clears its own
 * semantics so a surrounding row announces the assignee once); pass
 * [contentDescription] to expose it as a single described graphic.
 *
 * The initials are sized from the circle's diameter, not the user's font
 * scale: at 200% text an avatar must stay a circle, not clip or wrap.
 */
@Composable
public fun EcosystemAvatar(
    name: String?,
    modifier: Modifier = Modifier,
    size: Dp = 32.dp,
    contentDescription: String? = null,
) {
    val colors = EcosystemTheme.colors
    val palette = listOf(
        colors.tone(EcosystemTone.Accent),
        colors.tone(EcosystemTone.Neutral),
        colors.tone(EcosystemTone.Success),
        colors.tone(EcosystemTone.Warning),
    )
    val (container, content) = if (name.isNullOrBlank()) {
        EcosystemToneColors(colors.neutralContainer, colors.textFaint)
    } else {
        palette[(name.hashCode() and Int.MAX_VALUE) % palette.size]
    }
    val semantics = if (contentDescription != null) {
        Modifier.clearAndSetSemantics { this.contentDescription = contentDescription }
    } else {
        Modifier.clearAndSetSemantics {}
    }
    val initialsSize = with(LocalDensity.current) { (size * 0.38f).toSp() }
    Surface(
        color = container,
        contentColor = content,
        shape = EcosystemTheme.shapes.avatar,
        modifier = modifier
            .size(size)
            .then(semantics),
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(
                text = if (name.isNullOrBlank()) "\u2013" else initialsOf(name),
                style = MaterialTheme.typography.labelMedium.copy(
                    fontSize = initialsSize,
                    lineHeight = initialsSize,
                ),
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                softWrap = false,
            )
        }
    }
}
