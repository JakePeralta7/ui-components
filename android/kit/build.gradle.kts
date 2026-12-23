import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.compose)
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
    implementation(platform(libs.compose.bom))
    // Compose types appear throughout the public API; hosts get them
    // transitively without inheriting the BOM platform itself.
    api(libs.compose.ui)
    api(libs.compose.foundation)
    api(libs.compose.material3)
    implementation(libs.androidx.core.ktx)

    testImplementation(libs.junit)
}
