# 解决东集 PDA 扫码 Toast 不弹出及失效问题

用户确认广播设置正确，但 `Toast` 仍未弹出，且焦点在输入框时也无反应。这通常意味着扫码信号压根没有送达到 Activity，或者被过滤掉了。

## 诊断与优化方案

### 1. 广播 Action 全兼容
东集设备（Seuic）在不同固件版本下可能有不同的默认广播 Action。我们将同时监听以下三个最常见的 Action：
- `com.android.server.scannerservice.broadcast` (用户提供)
- `com.android.scanner.broadcast` (系统默认)
- `com.seuic.scanner.action.SCANNER_RESULT` (东集专有)

### 2. 移除 Category 限制
目前的 `IntentFilter` 添加了 `CATEGORY_DEFAULT`。如果 PDA 发送的广播没有携带任何 Category，带 Category 的 Filter 可能会导致匹配失败。我们将移除该限制以增加兼容性。

### 3. Activity 意图兼容
部分 PDA 的“广播模式”可能实际上是以 `startActivity` 方式发送的。我们将重写 `onNewIntent` 来捕获这种可能性。

### 4. 极致日志与反馈
- 在 `onReceive` 的最开始（判定 Action 之前）就进行 Log 打印。
- 增加一个“广播已注册成功”的 Toast，确保应用逻辑已走到监听步骤。
- 增加对物理扫描键（通常是 `KEYCODE_SCANNER_F` 系列）的拦截日志。

## 拟进行的更改

### 原生层 (Native)
#### [MODIFY] [MainActivity.kt](file:///E:/叶的共享文件/MESApplication/app/src/main/java/com/example/mesapplication/MainActivity.kt)
- 增加多个候选 Action 监听。
- 重写 `onNewIntent` 处理 Activity 模式下的扫码。
- 优化 `onResume` 中的广播注册逻辑。
- 增强 `dispatchKeyEvent` 日志，捕捉扫描键的按下动作。

## 验证计划
1. **安装后观察**：打开应用时是否弹出“扫码监听已就绪”的 Toast。
2. **扫码测试**：按下扫描键，观察 Logcat 中是否有 `ScanReceiver - Received intent` 的输出。
3. **Logcat 检查**：如果没有任何输出，检查 `KeyEvent` 日志，确认扫描键是否被系统识别为物理按键。
