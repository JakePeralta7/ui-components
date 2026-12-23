package io.github.jakeperalta7.uicomponents.kit

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color

/**
 * The generic semantic tones the kit's presentational components accept.
 *
 * Tones carry no app meaning: a host maps its own statuses, priorities or
 * severities onto them (for example "in progress" -> [Warning]). The kit never
 * ships app-specific status enums or labels.
 */
public enum class EcosystemTone {
    Neutral,
    Accent,
    Success,
    Warning,
    Danger,
}

/** The container/content color pair of one [EcosystemTone] in the current theme. */
@Immutable
public data class EcosystemToneColors(
    public val container: Color,
    public val content: Color,
)
