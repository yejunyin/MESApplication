# TODO List - Auto-Increment VersionCode

- [x] **Phase 1: Version Storage**
    - [x] Create `app/version.properties` to store the version state
- [x] **Phase 2: Gradle Logic**
    - [x] Modify `app/build.gradle.kts` to read `VERSION_CODE` from properties
    - [x] Implement `incrementVersionCode` task in Gradle
    - [x] Link increment task to the APK assembly process
- [x] **Phase 3: Verification**
    - [x] Run a build and verify `version.properties` increments
    - [x] Verify the app builds successfully with the dynamic version
