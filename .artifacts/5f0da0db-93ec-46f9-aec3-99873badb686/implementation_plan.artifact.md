# Fix AAPT Error with .lnk Files

The build is failing because AAPT (Android Asset Packaging Tool) is encountering Windows shortcut files (`.lnk`) in directories it processes as resource roots. Specifically, the error `invalid file path ... btxg.lnk` indicates that a file named `btxg.lnk` was found in a generated navigation resource directory.

Research shows that the project contains numerous `.lnk` files, many of which appear to be junk or semi-randomly generated (e.g., `qmnq.lnk`, `btxg.lnk`, `ugsp.lnk` in the `build` directory). These might be created by a misconfigured sync tool or a system process.

## Proposed Changes

### 1. Build Configuration
- Update `app/build.gradle.kts` to explicitly ignore `.lnk` files during the resource packaging process. This will prevent AAPT from trying to compile them if they appear in any resource or asset directory.

#### [MODIFY] [build.gradle.kts](file:///E:/叶的共享文件/MESApplication/app/build.gradle.kts)
- Add `ignoreAssetsPattern` to `androidResources` (or `aaptOptions`) to exclude `*.lnk`.

### 2. Project Hygiene
- Add `*.lnk` to `.gitignore` to prevent these files from being tracked if they are indeed transient or junk.
- Recommend a full clean of the project.

#### [MODIFY] [.gitignore](file:///E:/叶的共享文件/MESApplication/.gitignore)
- Append `*.lnk` to the list of ignored files.

## Verification Plan

### Automated Tests
- Run `./gradlew clean :app:compileDebugNavigationResources` to ensure the task now completes without errors.

### Manual Verification
- Verify that no `.lnk` files are present in the final build artifacts (if possible).
