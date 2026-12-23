// Android design-system build for ui-components. The web build stays at the
// repository root; this is a separate, self-contained Gradle build under
// android/ so the DTCG token source can be compiled and tested on the JVM.
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "ui-components-android"

include(":tokens")
include(":kit")
