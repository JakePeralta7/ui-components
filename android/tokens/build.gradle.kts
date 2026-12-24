import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.library)
    `maven-publish`
    signing
}

android {
    namespace = "io.github.jakeperalta7.uicomponents.tokens"
    compileSdk {
        version = release(37) {
            minorApiLevel = 1
        }
    }
    defaultConfig {
        minSdk = 24
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    // Compose Color/unit classes are pure JVM classes; returning defaults for
    // any android.jar stub keeps unit tests free of Robolectric.
    testOptions {
        unitTests.isReturnDefaultValues = true
    }
    lint {
        abortOnError = true
        checkDependencies = false
        disable += setOf("GradleDependency", "NewerVersionAvailable", "AndroidGradlePluginVersion")
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    // The Compose BOM stays build/test-internal (compileOnly/testImplementation)
    // and never reaches published POM or Gradle Module Metadata (no BOM import
    // or platform variant in consumer metadata).
    compileOnly(platform(libs.compose.bom))
    testImplementation(platform(libs.compose.bom))
    // Public token types expose Compose Color, Dp and TextUnit, so they are
    // api with explicit versions (BOM 2026.11.01 aligns them to 1.13.0).
    api(libs.compose.ui.graphics)
    api(libs.compose.ui.unit)

    testImplementation(libs.junit)
}

// Shared publishing: io.github.jakeperalta7.uicomponents:tokens:<kitVersion>.
// See android/gradle/publishing.gradle.kts and android/README.md.
apply(from = rootProject.file("gradle/publishing.gradle"))
