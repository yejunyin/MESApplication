# MESApplication（MES备料系统）

> 面向制造业车间现场的 PDA 移动端应用，提供物料呼叫/备料管理和质量检验录入两大核心功能。

---

## 一、系统概述

MESApplication 是 Platform 系统的 PDA 移动端配套应用，运行在工业手持终端（PDA）设备上。采用 Hybrid 架构：原生 Android 壳 + WebView 内嵌 Web 页面，业务迭代只需更新前端资源，无需重新发版 APK。

| 层级 | 技术 | 说明 |
|------|------|------|
| 原生壳 | Android (Kotlin) | WebView 容器、PDA 扫码、OTA 更新 |
| 前端 UI | Vue 3 + Element Plus（CDN） | 运行在 WebView 内的 HTML/JS |
| 后端 API | RESTful（共享 Platform 后端） | `http://192.168.1.155:8081/api/v1` |
| 认证 | Bearer Token（JWT） | 与 Platform 统一认证体系 |

---

## 二、功能模块

### 2.1 用户认证

- 登录页使用 Vue 3 构建，调用 `/api/v1/auth/login` 获取 Token
- Token 和用户信息存储在 localStorage
- 所有页面有登录守卫（`requireAuth()`），未登录自动跳转登录页
- 支持登录过期自动处理（HTTP 401 或业务 code=401）

### 2.2 物料呼叫模块（material-call）

**功能描述**：车间生产任务的物料准备与叫料管理

| 功能 | 说明 |
|------|------|
| 生产任务列表 | 展示所有生产任务，含任务单号、产品名称、数量、车间/线别、备料进度条 |
| 任务筛选 | 按状态过滤（全部/待备料/缺料中）、关键词搜索 |
| 备料明细 | 点击任务查看 BOM 物料清单，显示需求数量、已备数量、缺料数量 |
| 备齐操作 | 确认物料备齐，输入备料数量和备料员 |
| ERP 同步 | 本地无数据时自动从 ERP 同步 BOM 物料明细 |
| 扫码支持 | 扫描工单条码自动匹配任务，扫描物料条码直接备齐 |

### 2.3 检验录入模块（check-report）

**功能描述**：生产过程中的质量检验数据录入

| 功能 | 说明 |
|------|------|
| 任务单号输入 | 扫码或手动输入生产任务单号 |
| 物料选择 | 根据任务单号自动查询关联物料，支持下拉选择或手动输入 |
| 检验数据 | 录入检验数量、不良数量，实时计算合格数量和良率 |
| 提交报告 | 调用 `/api/v1/wage/check-report` 提交检验数据 |

---

## 三、PDA 硬件集成

### 3.1 扫码集成

原生层监听多种 PDA 扫码广播 Action：
- `com.seuic.permission.SCANNER`（东集 PDA）
- `com.android.server.scannerservice.broadcast`
- `com.android.scanner.broadcast`
- `android.intent.ACTION_DECODE_DATA`

扫码结果通过 `window.onNativeScan()` JavaScript 接口传递给 Web 层处理。

### 3.2 手势导航

右滑手势触发 `window.onNativeBack()`，实现：
- 物料呼叫页：备料明细 → 任务列表 → 返回首页
- 检验录入页：直接返回首页

### 3.3 OTA 自动更新

- 启动时检查服务器 `http://192.168.1.155:3000/Download/output-metadata.json`
- 比较 versionCode，有新版本时弹窗提示下载
- 使用 Android DownloadManager 后台下载 APK
- 下载完成后自动唤起安装

---

## 四、项目结构

```
MESApplication/
├── app/
│   ├── build.gradle.kts              # 模块构建配置，含版本号自增逻辑
│   └── src/main/
│       ├── AndroidManifest.xml       # 权限声明：网络、安装、扫码
│       ├── java/com/example/mesapplication/
│       │   └── MainActivity.kt       # 唯一 Activity，WebView 容器
│       ├── assets/web/               # 前端 Web 资源（核心业务代码）
│       │   ├── index.html            # 首页（功能入口）
│       │   ├── login.html            # 登录页（Vue 3）
│       │   ├── config.js             # API 配置、认证逻辑、HTTP 封装
│       │   ├── style.css             # PDA 适配样式
│       │   ├── material-call/        # 物料呼叫模块
│       │   │   ├── index.html
│       │   │   └── material-call.js
│       │   └── check-report/         # 检验录入模块
│       │       ├── index.html
│       │       └── check-report.js
│       └── res/                      # Android 资源（图标、布局等）
├── gradle/
│   └── libs.versions.toml            # 依赖版本目录
├── build.gradle.kts                  # 顶层构建文件
├── settings.gradle.kts               # 项目设置
└── gradle.properties                 # Gradle 配置
```

---

## 五、API 接口

| 模块 | 接口 | 方法 | 说明 |
|------|------|------|------|
| 认证 | `/auth/login` | POST | 用户登录 |
| 认证 | `/auth/logout` | POST | 退出登录 |
| 认证 | `/auth/me` | GET | 获取当前用户信息 |
| 物料呼叫 | `/material-call/tasks` | GET | 获取生产任务列表 |
| 物料呼叫 | `/material-call/materials` | GET | 获取备料明细 |
| 物料呼叫 | `/material-call/materials/sync` | GET | 从 ERP 同步 BOM |
| 物料呼叫 | `/material-call/materials/{id}/prepare` | POST | 确认备齐 |
| 物料呼叫 | `/material-call/materials/{id}/start-prepare` | POST | 开始备料 |
| 物料呼叫 | `/material-call/calls` | POST | 发起叫料 |
| 物料呼叫 | `/material-call/calls/{id}/complete` | POST | 完成叫料 |
| 检验报告 | `/wage/check-report` | POST | 提交检验报告 |
| 检验报告 | `/wage/check-report/page` | GET | 分页查询检验记录 |
| 检验报告 | `/wage/check-report/materials` | GET | 按任务号查物料 |

---

## 六、开发与构建

### 6.1 环境要求

| 工具 | 版本 |
|------|------|
| JDK | 17 |
| Android SDK | API 37（目标），API 25（最低） |
| Gradle | 9.x + AGP 9.3.2 |
| Kotlin | 1.9.24 |

### 6.2 构建命令

```bash
# Debug 构建
./gradlew assembleDebug

# Release 构建
./gradlew assembleRelease

# 清理构建
./gradlew clean
```

### 6.3 前端资源更新

前端 Web 资源位于 `app/src/main/assets/web/`，修改后重新构建 APK 即可生效。由于采用 WebView 架构，业务逻辑变更无需修改原生代码。

---

## 七、与 Platform 系统的关系

| 维度 | 说明 |
|------|------|
| 后端服务 | 共享 Platform 后端（`192.168.1.155:8081`） |
| 认证体系 | 统一 Token 机制，401 处理逻辑一致 |
| 定位 | Platform 为 Web 管理端，MESApplication 为车间现场移动端 |
| 数据 | 共享同一套业务数据（生产任务、物料、检验记录） |

---

## 八、文档索引

| 文档 | 路径 | 说明 |
|------|------|------|
| **接口文档** | [docs/api-reference.md](docs/api-reference.md) | 前端调用的全部 API 接口清单（15 个） |

---

**最后更新**: 2026-12-18