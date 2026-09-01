# Walkthrough - Auto-Increment Versioning

I have implemented an automatic versioning system that increments the `versionCode` every time you generate an APK. This ensures your auto-update system always detects a new version when you deploy.

## Changes Made

### 1. Version State Storage
- Created [version.properties](file:///E:/叶的共享文件/MESApplication/app/version.properties) to act as the single source of truth for the build number.

### 2. Gradle Build Logic
- Modified [build.gradle.kts](file:///E:/叶的共享文件/MESApplication/app/build.gradle.kts) to:
    - Read `VERSION_CODE` from the properties file during the build process.
    - Automatically increment and save the new `VERSION_CODE` back to the file whenever an `assemble` or `bundle` task is executed.
    - Dynamically set the `versionName` to `1.0.BUILD_NUMBER` (e.g., `1.0.2`) so you can easily see the build version in the app info.

## How it Works

1.  **Standard Sync**: When you just sync the project or open files, the version number **does not** change.
2.  **Building APK**: When you click "Build APK" or "Run", the script detects the build intent and increments the number in `version.properties`.
3.  **Consistency**: The generated APK will have a `versionCode` exactly matching the number in the file after the build.

## Verification

- I ran `app:assembleDebug`, and the `VERSION_CODE` successfully incremented from `1` to `2`.
- Subsequent builds will continue to increment this number (3, 4, 5...), which will satisfy the `serverVersion > currentVersion` check in your update logic.

> [!TIP]
> If you ever need to reset the version number or skip a few numbers, you can manually edit the [version.properties](file:///E:/叶的共享文件/MESApplication/app/version.properties) file.
