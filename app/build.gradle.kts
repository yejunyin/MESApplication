import java.util.Properties
import java.io.FileInputStream
import java.io.FileOutputStream

plugins {
    alias(libs.plugins.android.application)
}

// 版本号自动管理逻辑
val versionPropsFile = file("version.properties")
val versionProps = Properties()
if (versionPropsFile.exists()) {
    FileInputStream(versionPropsFile).use { versionProps.load(it) }
} else {
    versionProps["VERSION_CODE"] = "1"
}

// 只有在执行 assemble 或 bundle 相关任务时才自增
val isBuildJob = gradle.startParameter.taskNames.any { 
    it.contains("assemble") || it.contains("bundle") || it.contains("Package") 
}

var currentVersionCode = versionProps["VERSION_CODE"].toString().toInt()
if (isBuildJob) {
    currentVersionCode++
    versionProps["VERSION_CODE"] = currentVersionCode.toString()
    FileOutputStream(versionPropsFile).use { versionProps.store(it, "Auto-incremented by build script") }
    println(">>> Build detected: VersionCode auto-incremented to $currentVersionCode")
}

android {
    namespace = "com.example.mesapplication"
    compileSdk = 37

    defaultConfig {
        applicationId = "com.example.mesapplication"
        minSdk = 25
        targetSdk = 37
        versionCode = currentVersionCode
        versionName = "1.0.$currentVersionCode"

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