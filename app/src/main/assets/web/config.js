// ============================================================
// MES PDA —— 公共配置 & API 封装（与 Platform 前端保持一致）
// 单一可信源：所有 HTTP 请求走 fetchWithAuth，统一带 token、统一 401 处理
// ============================================================

// 1. 服务器配置
const CONFIG = {
  API_BASE: 'http://192.168.1.155:8081/api/v1',   // 统一前缀
  TIMEOUT: 15000,
  TOKEN_KEY: 'token',
  USER_INFO_KEY: 'userInfo',
};

// 2. Token / 用户信息存取
const AuthStore = {
  getToken() { return localStorage.getItem(CONFIG.TOKEN_KEY) || ''; },
  setToken(t) {
    if (t) localStorage.setItem(CONFIG.TOKEN_KEY, t);
    else localStorage.removeItem(CONFIG.TOKEN_KEY);
  },
  getUserInfo() {
    try {
      const raw = localStorage.getItem(CONFIG.USER_INFO_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },
  setUserInfo(info) {
    if (info) localStorage.setItem(CONFIG.USER_INFO_KEY, JSON.stringify(info));
    else localStorage.removeItem(CONFIG.USER_INFO_KEY);
  },
  clear() {
    localStorage.removeItem(CONFIG.TOKEN_KEY);
    localStorage.removeItem(CONFIG.USER_INFO_KEY);
  },
  isLoggedIn() { return !!this.getToken(); },
};

// 3. 登录过期保护：与 Platform 前端 handleAuthExpired 行为对齐
let isRedirecting = false;
function handleAuthExpired() {
  if (isRedirecting) return;
  isRedirecting = true;
  AuthStore.clear();
  // 显示提示后跳转（WebView 没有 ElMessageBox，用 confirm + 定时器兜底）
  try {
    alert('登录状态已过期，正在跳转登录页...');
  } catch { /* ignore */ }
  // 跳转回登录页（相对于当前页面的位置）
  const path = window.location.pathname;
  // 计算相对路径：子目录下要先 .. 再进 login.html
  let loginHref = 'login.html';
  if (path.includes('/material-call/') || path.includes('/check-report/')) {
    loginHref = '../login.html';
  }
  window.location.href = loginHref;
  setTimeout(() => { isRedirecting = false; }, 5000);
}

// 4. 带认证的 fetch 包装（单一可信源）
async function fetchWithAuth(url, options = {}) {
  const skipAuth = url.includes('/auth/login') || url.includes('/auth/logout');
  const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
  if (!skipAuth) {
    const token = AuthStore.getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;
  }

  let res;
  try {
    res = await fetch(url, { ...options, headers });
  } catch (e) {
    throw new Error('网络连接失败，请检查网络');
  }

  // HTTP 401 → 登录过期
  if (res.status === 401) {
    handleAuthExpired();
    throw new Error('登录已过期');
  }

  // 业务响应统一解析
  let body = null;
  try { body = await res.json(); } catch { /* 允许非 JSON */ }

  if (!res.ok) {
    const msg = (body && (body.message || body.msg)) || `HTTP ${res.status}`;
    throw new Error(msg);
  }

  // 业务 code=401（后端统一响应体）
  if (body && body.code === 401) {
    handleAuthExpired();
    throw new Error(body.message || '登录已过期');
  }

  // 成功：统一返回 data 部分（Platform request.ts 也是解一层）
  if (body && body.code === 200) return body.data;
  if (body && body.code != null && body.code !== 200) {
    throw new Error(body.message || '请求失败');
  }
  return body;
}

// 5. 快捷方法
const http = {
  get(path, params) {
    let url = CONFIG.API_BASE + path;
    if (params) {
      const qs = new URLSearchParams(params).toString();
      url += (url.includes('?') ? '&' : '?') + qs;
    }
    return fetchWithAuth(url, { method: 'GET' });
  },
  post(path, data) {
    return fetchWithAuth(CONFIG.API_BASE + path, {
      method: 'POST',
      body: data != null ? JSON.stringify(data) : undefined,
    });
  },
  put(path, data) {
    return fetchWithAuth(CONFIG.API_BASE + path, {
      method: 'PUT',
      body: data != null ? JSON.stringify(data) : undefined,
    });
  },
  del(path) {
    return fetchWithAuth(CONFIG.API_BASE + path, { method: 'DELETE' });
  },
};

// 6. 认证 API（对齐 Platform 端 /api/v1/auth/*）
const authApi = {
  login(username, password) {
    return fetchWithAuth(CONFIG.API_BASE + '/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  logout() {
    return http.post('/auth/logout').catch(() => null);
  },
  me() {
    return http.get('/auth/me');
  },
};

// 7. 物料呼叫 API（/api/v1/material-call/*）
const materialCallApi = {
  listTasks: () => http.get('/material-call/tasks'),
  listMaterials: (taskId) => http.get('/material-call/materials', taskId ? { taskId } : undefined),
  syncMaterials: (taskId) => http.get('/material-call/materials/sync', { taskId }),
  prepareMaterial: (id, data) => http.post(`/material-call/materials/${id}/prepare`, data),
  startPrepare: (id) => http.post(`/material-call/materials/${id}/start-prepare`),
  callMaterial: (data) => http.post('/material-call/calls', data),
  completeCall: (id) => http.post(`/material-call/calls/${id}/complete`),
};

// 8. 检验报告 API（/api/v1/wage/check-report/*）
const checkReportApi = {
  create: (data) => http.post('/wage/check-report', data),
  page: (params) => http.get('/wage/check-report/page', params),
};

// 9. 页面登录守卫：未登录直接跳登录页
function requireAuth() {
  if (AuthStore.isLoggedIn()) return true;
  handleAuthExpired();
  return false;
}
