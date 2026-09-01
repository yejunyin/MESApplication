plugins {
    alias(libs.plugins.android.application)
}

android {
    namespace = "com.example.mesapplication"
    compileSdk = 37

    defaultConfig {
        applicationId = "com.example.mesapplication"
        minSdk = 25
        targetSdk = 37
        versionCode = 1
        versionName = "1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }



    buildTypes {
        release {
            optimization {
                enable = false
            }
        }
    }
    androidResources {
        ignoreAssetsPattern = "!.lnk"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
}

dependencies {
    implementation(libs.androidx.appcompat)
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
}