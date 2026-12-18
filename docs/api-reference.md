# MESApplication 接口文档

> 基础地址：`http://192.168.1.155:8081/api/v1`
> 认证方式：Bearer Token（JWT），登录接口除外
> 统一响应格式：`{ code: 200, msg: "success", data: {...} }`
> 请求封装：`config.js` 中的 `fetchWithAuth()` 函数，自动添加 Token 头

---

## 一、认证模块

### 1.1 用户登录

- **方法**：POST
- **路径**：`/auth/login`
- **认证**：无（公开接口）

**请求参数：**
```json
{
  "username": "string",
  "password": "string"
}
```

**响应数据：**
```json
{
  "code": 200,
  "data": {
    "token": "jwt-token-string",
    "user": {
      "id": 1,
      "username": "admin",
      "realName": "管理员",
      "role": "admin"
    }
  }
}
```

**调用位置**：`login.html` → `authApi.login()`

---

### 1.2 退出登录

- **方法**：POST
- **路径**：`/auth/logout`
- **认证**：Bearer Token

**调用位置**：`index.html` → 退出按钮事件

---

### 1.3 获取当前用户信息

- **方法**：GET
- **路径**：`/auth/me`
- **认证**：Bearer Token

**响应数据：**
```json
{
  "code": 200,
  "data": {
    "id": 1,
    "username": "admin",
    "realName": "管理员",
    "role": "admin",
    "permissions": [...]
  }
}
```

**调用位置**：`config.js` → `authApi.me()`

---

## 二、物料呼叫模块

### 2.1 获取生产任务列表

- **方法**：GET
- **路径**：`/material-call/tasks`
- **认证**：Bearer Token

**响应数据：**
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "taskNo": "MO20261201001",
      "productName": "产品A",
      "quantity": 100,
      "workshop": "一线",
      "status": "pending",
      "preparedCount": 30,
      "totalCount": 50
    }
  ]
}
```

**调用位置**：`material-call.js` → `loadTasksFromApi()`

---

### 2.2 获取备料明细

- **方法**：GET
- **路径**：`/material-call/materials`
- **认证**：Bearer Token

**查询参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | number | 否 | 任务单 ID，筛选特定任务的物料 |

**响应数据：**
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "materialCode": "M001",
      "materialName": "物料A",
      "requiredQty": 50,
      "preparedQty": 30,
      "shortageQty": 20,
      "unit": "PCS",
      "status": "preparing"
    }
  ]
}
```

**调用位置**：`material-call.js` → `loadTasksFromApi()`

---

### 2.3 从 ERP 同步 BOM 物料

- **方法**：GET
- **路径**：`/material-call/materials/sync`
- **认证**：Bearer Token

**查询参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | number | 是 | 任务单 ID |

**说明**：当本地无物料数据时，从金蝶 ERP 同步该任务的 BOM 物料清单

**调用位置**：`material-call.js` → `loadMaterials()`

---

### 2.4 开始备料

- **方法**：POST
- **路径**：`/material-call/materials/{id}/start-prepare`
- **认证**：Bearer Token

**路径参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| id | number | 物料明细 ID |

**调用位置**：`config.js` 中已定义

---

### 2.5 确认备齐

- **方法**：POST
- **路径**：`/material-call/materials/{id}/prepare`
- **认证**：Bearer Token

**路径参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| id | number | 物料明细 ID |

**请求参数：**
```json
{
  "qty": 50,
  "preparer": "张三"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| qty | number | 是 | 备料数量 |
| preparer | string | 是 | 备料员姓名 |

**调用位置**：`material-call.js` → `confirmPrepare()`

---

### 2.6 发起叫料

- **方法**：POST
- **路径**：`/material-call/calls`
- **认证**：Bearer Token

**调用位置**：`config.js` 中已定义

---

### 2.7 完成叫料

- **方法**：POST
- **路径**：`/material-call/calls/{id}/complete`
- **认证**：Bearer Token

**路径参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| id | number | 叫料记录 ID |

**调用位置**：`config.js` 中已定义

---

## 三、检验报告模块

### 3.1 提交检验报告

- **方法**：POST
- **路径**：`/wage/check-report`
- **认证**：Bearer Token

**请求参数：**
```json
{
  "taskNo": "MO20261201001",
  "materialCode": "M001",
  "checkQty": 100,
  "defectQty": 5,
  "checker": "李四",
  "remark": "外观检查合格"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskNo | string | 是 | 生产任务单号 |
| materialCode | string/null | 否 | 物料编码（null 表示整单） |
| checkQty | number | 是 | 检验数量（>0） |
| defectQty | number | 是 | 不良数量（≤ checkQty） |
| checker | string/null | 否 | 检验员姓名 |
| remark | string/null | 否 | 备注 |

**调用位置**：`check-report.js` → `submitCheckReport()`

---

### 3.2 分页查询检验记录

- **方法**：GET
- **路径**：`/wage/check-report/page`
- **认证**：Bearer Token

**查询参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码（默认 1） |
| size | number | 否 | 每页条数（默认 20） |

**调用位置**：`config.js` 中已定义

---

### 3.3 按任务号查询物料

- **方法**：GET
- **路径**：`/wage/check-report/materials`
- **认证**：Bearer Token

**查询参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskNo | string | 是 | 生产任务单号 |

**响应数据：**
```json
{
  "code": 200,
  "data": [
    {
      "materialCode": "M001",
      "materialName": "物料A",
      "unit": "PCS",
      "processName": "丝印"
    }
  ]
}
```

**说明**：根据任务单号查询关联的物料清单，用于检验录入时的物料下拉选择

**调用位置**：`check-report.js` → `fetchMaterialsByTaskNo()`

---

## 四、OTA 更新（Android 原生层）

> 以下请求由 Android 原生代码发起，不属于前端 Web 层 API

### 4.1 检查应用更新

- **方法**：GET
- **地址**：`http://192.168.1.155:3000/Download/output-metadata.json`

**响应数据：**
```json
{
  "versionCode": 2,
  "versionName": "1.0.1",
  "artifacts": [
    {
      "output": {
        "file": "app-release.apk"
      }
    }
  ]
}
```

**调用位置**：`MainActivity.kt` → `checkUpdate()`

---

### 4.2 下载更新包

- **方法**：GET（DownloadManager）
- **地址**：`http://192.168.1.155:3000/Download/{filename}.apk`

**调用位置**：`MainActivity.kt` → `startDownload()`

---

## 五、认证与错误处理

### 5.1 Token 管理

- 登录成功后 Token 存储在 `localStorage.token`
- 每次请求通过 `fetchWithAuth()` 自动添加 `Authorization: Bearer <token>` 头
- 用户信息存储在 `localStorage.userInfo`

### 5.2 401 过期处理

- HTTP 401 或业务 `code=401` 时触发 `handleAuthExpired()`
- 清除 localStorage 中的 token 和 userInfo
- 自动跳转至登录页
- 通过 `isRedirecting` 标志防止并发请求重复触发跳转

### 5.3 登录守卫

- 所有业务页面加载时调用 `requireAuth()`
- 未登录（无 token）自动跳转 `login.html`

---

## 六、数据流向

```
PDA 设备
  ↓
Android WebView (MainActivity.kt)
  ↓ 原生桥接（扫码/手势）
Web 层 (config.js + 业务 JS)
  ↓ fetchWithAuth() 统一封装
HTTP 请求 (Bearer Token)
  ↓
Platform 后端 (192.168.1.155:8081)
  ↓
金蝶 ERP / WMS（数据同步）
```

---

## 接口统计

| 模块 | 接口数量 | 已调用 | 已定义未使用 |
|------|----------|--------|--------------|
| 认证 | 3 | 2 | 1 |
| 物料呼叫 | 7 | 4 | 3 |
| 检验报告 | 3 | 2 | 1 |
| OTA 更新 | 2 | 2 | 0 |
| **总计** | **15** | **10** | **5** |

---

**最后更新**: 2026-12-18