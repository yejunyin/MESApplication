# Walkthrough - Resolved "The file name must end with .xml or .png" build error

I have resolved the build error caused by invalid file types in the Android resource directories.

## Changes Made

### Cleanup
- Scanned the entire project for Windows shortcut files (`.lnk`).
- Found and removed 50+ `.lnk` files, including several located in the `app/src/main/res/` subdirectories which were directly causing the build failure.
- These files appeared to be shortcuts to DLLs and other non-Android project files that were likely copied into the project by mistake.

## Verification Results

### Automated Tests
- Ran `./gradlew :app:packageDebugResources` successfully.
- The build no longer fails with the error "The file name must end with .xml or .png".

> [!TIP]
> Always ensure that files added to the `res/` directory are valid Android resource types (typically `.xml`, `.png`, `.jpg`, etc.). Junk files or shortcuts in these directories will prevent the app from building.
