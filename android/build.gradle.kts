// Root of the Android design-system build. Modules opt into the plugins they
// need; no plugin is applied here on purpose.
plugins {
    alias(libs.plugins.android.library) apply false
    alias(libs.plugins.kotlin.compose) apply false
}
