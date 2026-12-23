package io.github.jakeperalta7.uicomponents.kit

import android.app.Activity
import android.app.UiModeManager
import android.content.ContentResolver
import android.content.Context
import android.content.ContextWrapper
import android.database.ContentObserver
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat

/**
 * Sets light or dark system-bar icons to match [isDark].
 *
 * `EcosystemTheme` calls this for the theme's mode; a host that manages the
 * window itself (edge-to-edge, custom bars) can call it directly instead.
 */
@Composable
public fun EcosystemSystemBarAppearance(isDark: Boolean) {
    val view = LocalView.current
    val window = remember(view) { view.context.findActivity()?.window }
    DisposableEffect(window, isDark) {
        if (window != null) {
            WindowCompat.getInsetsController(window, window.decorView).run {
                isAppearanceLightStatusBars = !isDark
                isAppearanceLightNavigationBars = !isDark
            }
        }
        onDispose {}
    }
}

/**
 * The safe-drawing insets as padding, for hosts drawing edge-to-edge outside
 * [EcosystemScaffold] (which consumes them itself).
 */
@Composable
public fun rememberSafeDrawingPadding(): PaddingValues = WindowInsets.safeDrawing.asPaddingValues()

/**
 * Android's Increase Contrast (API 34+) at medium/high, or the High contrast
 * text accessibility setting. Live-updating, so a change applies immediately.
 *
 * `EcosystemTheme` uses it by default; pass an explicit `highContrast` value
 * to override (for example in a preview or a screenshot test).
 */
@Composable
public fun rememberHighContrast(): Boolean {
    val context = LocalContext.current
    val textContrast = rememberHighContrastText(context.contentResolver)
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return textContrast
    val manager = remember(context) { context.getSystemService(UiModeManager::class.java) }
    var contrast by remember(manager) { mutableFloatStateOf(manager?.contrast ?: 0f) }
    DisposableEffect(manager, context) {
        val current = manager ?: return@DisposableEffect onDispose {}
        val listener = UiModeManager.ContrastChangeListener { contrast = it }
        current.addContrastChangeListener(ContextCompat.getMainExecutor(context), listener)
        onDispose { current.removeContrastChangeListener(listener) }
    }
    return contrast >= HIGH_CONTRAST_THRESHOLD || textContrast
}

private const val HIGH_CONTRAST_THRESHOLD = 0.5f

@Composable
private fun rememberHighContrastText(resolver: ContentResolver): Boolean {
    fun read() = Settings.Secure.getInt(resolver, HIGH_TEXT_CONTRAST, 0) == 1
    var enabled by remember(resolver) { mutableStateOf(read()) }
    DisposableEffect(resolver) {
        val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) {
                enabled = read()
            }
        }
        resolver.registerContentObserver(Settings.Secure.getUriFor(HIGH_TEXT_CONTRAST), false, observer)
        onDispose { resolver.unregisterContentObserver(observer) }
    }
    return enabled
}

private const val HIGH_TEXT_CONTRAST = "high_text_contrast_enabled"

/**
 * True while the system animator duration scale is zero (Reduce motion /
 * Developer options). Live-updating.
 *
 * Compose animation APIs already scale with the platform animator duration
 * scale; this flag exists for infinite or decorative animations, which the
 * platform does not stop (see [EcosystemSkeletonList]).
 */
@Composable
public fun rememberReduceMotion(): Boolean {
    val resolver = LocalContext.current.contentResolver
    fun read(): Boolean =
        Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    var reduce by remember(resolver) { mutableStateOf(read()) }
    DisposableEffect(resolver) {
        val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) {
                reduce = read()
            }
        }
        resolver.registerContentObserver(
            Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE),
            false,
            observer,
        )
        onDispose { resolver.unregisterContentObserver(observer) }
    }
    return reduce
}

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
