# Implementation Plan - Fix API Call to 192.168.1.155 failing

The app is failing to call the backend API at `http://192.168.1.155:8081` because Android blocks cleartext (HTTP) traffic by default for apps targeting API level 28 or higher. Since the project targets API level 37, this security restriction is in place.

## User Review Required

> [!IMPORTANT]
> This change enables cleartext (HTTP) traffic for the entire application. While this is necessary for connecting to your local development server at `192.168.1.155` over HTTP, it is generally recommended to use HTTPS for production environments.

## Proposed Changes

### Android Manifest
#### [MODIFY] [AndroidManifest.xml](file:///E:/叶的共享文件/MESApplication/app/src/main/AndroidManifest.xml)
- Add `android:usesCleartextTraffic="true"` to the `<application>` tag to allow HTTP requests to `192.168.1.155`.

### WebView Debugging (Optional but recommended)
#### [MODIFY] [MainActivity.kt](file:///E:/叶的共享文件/MESApplication/app/src/main/java/com/example/mesapplication/MainActivity.kt)
- Add a `WebViewClient` to the WebView to catch and log potential errors (like `onReceivedError` or `onReceivedHttpError`), which will help diagnose any further network issues.

## Verification Plan

### Automated Tests
- Build the app and deploy to the device.
- Check if the "生产任务" (Production Tasks) count updates from `(0)` to the actual number of tasks from the server.

### Manual Verification
- Open the app and observe if the data from `http://192.168.1.155:8081/material-call/tasks` is displayed in the list.
- Use a browser on the same network to verify that `http://192.168.1.155:8081/material-call/tasks` returns a valid JSON response.
