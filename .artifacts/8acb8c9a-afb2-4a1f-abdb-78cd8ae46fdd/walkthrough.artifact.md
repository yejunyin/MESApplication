# Walkthrough - Swipe Return & Auto-Update

I have implemented the "Swipe Right to Return" gesture and the "Auto-Update" feature as requested.

## Changes Made

### 1. Swipe Right to Return
- **Native Detection**: Added a `GestureDetector` in `MainActivity.kt` to listen for horizontal flings on the `WebView`. This is more responsive on PDA devices than pure JS detection.
- **JS Bridge**: When a right swipe is detected, the app calls `window.onNativeBack()` in the web layer.
- **Web Logic**: In `app.js`, the `onNativeBack` handler closes open modals first, or switches the view from "Materials" back to "Tasks".

### 2. Auto-Update System
- **Update Check**: The app now fetches `output-metadata.json` from `http://192.168.110.56:80/K3Cloud/Download/` on startup.
- **Dynamic APK Detection**: It automatically extracts the `outputFile` filename from the JSON, allowing the server to use different APK filenames (e.g., when switching from debug to release) without changing the app code.
- **Version Comparison**: It compares the `versionCode` in the JSON with the currently installed version.
- **Download & Install**:
    - Prompts the user with a dialog if an update is available.
    - Uses `DownloadManager` for robust background downloading.
    - Uses `FileProvider` to securely trigger the system APK installer once the download completes.

## Files Modified

- [MainActivity.kt](file:///E:/叶的共享文件/MESApplication/app/src/main/java/com/example/mesapplication/MainActivity.kt): Core native logic for gestures and updates.
- [app.js](file:///E:/叶的共享文件/MESApplication/app/src/main/assets/web/app.js): Web-side handler for the return gesture.
- [AndroidManifest.xml](file:///E:/叶的共享文件/MESApplication/app/src/main/AndroidManifest.xml): Added permissions and FileProvider.
- [file_paths.xml](file:///E:/叶的共享文件/MESApplication/app/src/main/res/xml/file_paths.xml): New file defining secure paths for the installer.

## How to Test

### Swipe Gesture
1. Open the app and enter a task to see the **Preparation Detail** (备料明细).
2. Swipe your finger from left to right quickly (fling).
3. The app should transition back to the **Production Task** list.

### Auto-Update
1. Ensure the server at `192.168.110.56` is hosting the `output-metadata.json` and `app-debug.apk`.
2. To trigger an update, set the `versionCode` in the server's JSON to a number higher than `1`.
3. Restart the app; an update dialog should appear.

> [!WARNING]
> On the first update, the Android system will ask for "Install unknown apps" permission for the MES Application. Please grant this to allow the update to proceed.
