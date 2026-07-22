# Fix invalid resource file extension

The project build is failing because `app/src/main/res/drawable/jnny.lnk` has an invalid extension. Android resource files must end with specific extensions like `.xml` or `.png`. The `.lnk` file is likely a Windows shortcut accidentally added to the project.

## Proposed Changes

### app module

#### [DELETE] [jnny.lnk](file:///E:/叶的共享文件/MESApplication/app/src/main/res/drawable/jnny.lnk)

## Verification Plan

### Automated Tests
- Run `./gradlew :app:packageDebugResources` to verify the build error is resolved.
