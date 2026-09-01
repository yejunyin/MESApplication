# 修复下载闪退并优化自动安装逻辑

用户反馈在点击下载更新时程序闪退，并希望下载完成后能自动安装。

## 闪退分析 (Potential Causes)

1.  **缺少权限**: `startDownload` 中调用了 `setAllowedNetworkTypes`，在某些 Android 版本上可能需要 `ACCESS_NETWORK_STATE` 权限，而当前清单文件中缺失此权限。
2.  **DownloadManager 异常**: 如果 `DownloadManager` 服务被禁用或配置请求时参数有误（如 URI 解析失败），可能抛出未捕获的运行时异常。
3.  **Context 冲突**: 在某些生命周期状态下调用 `DownloadManager` 可能会有问题。

## 自动安装优化 (Auto-Install Optimization)

1.  **Receiver 生命周期**: 目前 `downloadReceiver` 在 `onPause` 中被取消注册。如果下载过程中用户切换了应用或息屏，下载完成后的安装指令将无法触发。应将其移至 `onDestroy` 取消注册，或在 `onResume`/`onPause` 对称注册。
2.  **安装逻辑校验**: 确保 `installApk` 能正确唤起系统安装界面。

## Proposed Changes

### 1. 修改 `AndroidManifest.xml`

- 添加 `android.permission.ACCESS_NETWORK_STATE` 权限。
- 确保 `android:usesCleartextTraffic="true"` 已正确配置（已确认）。

### 2. 修改 `MainActivity.kt`

- **权限申请**: 在启动更新检查前，或者在 `startDownload` 中增加必要的权限检查（如果是运行时权限）。不过 `ACCESS_NETWORK_STATE` 是普通权限，只需在 Manifest 声明。
- **优化 `startDownload`**:
    - 增加更详细的参数校验和日志。
    - 移除可能导致兼容性问题的冗余设置（如某些版本的 `MimeType` 设置）。
- **优化 Receiver 管理**:
    - 将 `downloadReceiver` 的取消注册从 `onPause` 移至 `onDestroy`，确保 Activity 在后台时也能接收到完成广播。
    - 在 `onResume` 中不重复注册，保持 `onCreate` 注册一次即可。
- **增强 `installApk`**:
    - 增加文件存在性更严谨的检查。
    - 针对不同 Android 版本优化意图参数。

## Verification Plan

### Manual Verification
1.  **点击下载**: 确认点击“立即下载”后不再闪退，且通知栏出现下载进度。
2.  **自动安装**: 下载完成后，观察是否自动跳转到 APK 安装界面。
3.  **后台下载**: 开始下载后按 Home 键回到桌面，等待下载完成后看是否仍能弹出安装界面（需确保 Activity 没被回收）。

> [!IMPORTANT]
> 由于我无法直接在真实 PDA 设备上捕获 Logcat，我将增加更多的 Try-Catch 和 Toast 提示，以便用户在闪退前能看到可能的错误信息。
