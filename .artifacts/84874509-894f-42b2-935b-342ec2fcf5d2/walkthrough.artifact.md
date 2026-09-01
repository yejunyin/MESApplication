# 东集 PDA 扫码问题全兼容修复完成

为了解决“Toast 也不弹”的顽固问题，我们对原生扫码监听进行了全方位的加固。

## 核心修复点

### 1. 多 Action 联合监听
针对东集设备可能存在的固件差异，我们现在同时监听以下四个 Action：
- `com.android.server.scannerservice.broadcast` (手动配置)
- `com.android.scanner.broadcast` (东集/安卓通用)
- `com.seuic.scanner.action.SCANNER_RESULT` (东集专有)
- `android.intent.ACTION_DECODE_DATA` (通用解码)

### 2. 去除匹配限制
移除了 `IntentFilter` 中的 `CATEGORY_DEFAULT`。这能确保即使 PDA 发送的广播不带任何分类，我们的应用也能准确接收。

### 3. 兼容 Activity 意图模式
部分 PDA 设置为“意图输出”时可能触发 Activity 跳转而非广播。我们通过重写 `onNewIntent` 拦截了此类信号，确保在任何输出模式下都能捕获条码。

### 4. 状态就绪反馈
现在应用进入前台时，底部会弹出 **“扫码监听已就绪”** 的 Toast。
> [!IMPORTANT]
> 如果您打开应用没看到这个提示，说明代码逻辑未生效；如果看到了提示但扫码仍无 Toast，则说明 PDA 发出的 Action 不在上述列表中，我们需要查看 Logcat 的 `KeyEvent` 日志。

## 验证与测试步骤
1. **安装新版本**：请务必删除旧版后重新安装。
2. **确认就绪提示**：打开应用，确认看到“扫码监听已就绪”。
3. **扫码测试**：按下扫描键。
    - **成功**：弹出“扫码接入: [条码]” Toast，且网页内容更新。
    - **失败**：无任何反应。此时请在 Android Studio 的 Logcat 中搜索 `KeyEvent`，看按下扫描键时是否有日志输出，并记录日志中的 `Code` 值。
