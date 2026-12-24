import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.compose)
    `maven-publish`
    signing
}

android {
    namespace = "io.github.jakeperalta7.uicomponents.kit"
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
    buildFeatures {
        compose = true
    }
    // The theme tests exercise pure JVM logic (Compose Color/Dp/TextUnit are
    // plain classes); android.jar stubs return defaults instead of throwing.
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
    // The token layer is part of the kit's public API (`AccentScale`,
    // `HslColor`, generated token objects all appear in signatures).
    api(project(":tokens"))
    // The Compose BOM stays build/test-internal (compileOnly/testImplementation)
    // and never reaches published POM or Gradle Module Metadata (no BOM import
    // or platform variant in consumer metadata). Compose types appear
    // throughout the public API, so they are api with explicit versions
    // (BOM 2026.11.01 aligns ui/foundation to 1.13.0 and material3 to 1.5.0).
    compileOnly(platform(libs.compose.bom))
    testImplementation(platform(libs.compose.bom))
    api(libs.compose.ui)
    api(libs.compose.foundation)
    api(libs.compose.material3)
    implementation(libs.androidx.core.ktx)

    testImplementation(libs.junit)
}

// Shared publishing: io.github.jakeperalta7.uicomponents:kit:<kitVersion>.
// See android/gradle/publishing.gradle.kts and android/README.md.
apply(from = rootProject.file("gradle/publishing.gradle"))
