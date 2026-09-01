# Walkthrough - 修复下载闪退与优化自动安装

我已修复了点击下载时可能出现的闪退问题，并优化了下载完成后的自动安装逻辑。

## 主要变更

### 1. 权限补充
- **文件**: [AndroidManifest.xml](file:///E:/叶的共享文件/MESApplication/app/src/main/AndroidManifest.xml)
- **变更**: 添加了 `android.permission.ACCESS_NETWORK_STATE` 权限。
- **原因**: `DownloadManager` 在设置 `setAllowedNetworkTypes`（允许移动网络）时，在许多 Android 版本上需要此权限，否则会抛出 `SecurityException` 导致闪退。

### 2. 下载与安装逻辑优化
- **文件**: [MainActivity.kt](file:///E:/叶的共享文件/MESApplication/app/src/main/java/com/example/mesapplication/MainActivity.kt)
- **生命周期调整**:
    - 将 `downloadReceiver` 的注销从 `onPause` 移至 `onDestroy`。
    - **效果**: 即使应用进入后台（例如用户切换到桌面或锁屏），下载完成后仍能收到通知并触发自动安装流程。
- **下载请求增强**:
    - 在 `startDownload` 中使用了更稳健的 `setDestinationUri` 方式指定下载路径。
    - 增加了对旧安装包的显式清理，确保每次下载都是最新的。
- **安装过程**:
    - 保持了对 Android 8.0+ “允许安装未知应用”权限的检查和引导。

## 验证建议

1.  **权限确认**: 确保应用在 PDA 上运行时，Manifest 中的权限已生效。
2.  **点击下载**: 重新运行应用，点击“立即下载”。此时应该不再闪退，且通知栏会出现下载进度。
3.  **自动安装**:
    - 保持应用在前台直到下载完成，观察是否弹出安装确认框。
    - 尝试点击下载后按 Home 键回到桌面，等待下载完成，观察是否能正常弹出安装界面（视系统权限设置，可能需要先开启“允许安装未知应用”）。

> [!TIP]
> 如果 PDA 系统对 `DownloadManager` 有特殊限制，建议查看 `Logcat` 中标签为 `Download` 或 `Install` 的日志。
