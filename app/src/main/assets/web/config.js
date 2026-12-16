// ============================================================
// PDA 轻量 UI 工具：Dialog + Toast（纯 DOM，无外部依赖）
// ============================================================
const UI = {
  /** Toast 轻提示（自动消失） */
  toast(msg, type = 'info', duration = 2000) {
    const colors = {
      success: '#67c23a',
      error: '#f56c6c',
      warning: '#e6a23c',
      info: '#409eff',
    };
    const icons = { success: '✓', error: '✕', warning: '!', info: 'i' };
    const el = document.createElement('div');
    el.style.cssText = `
      position: fixed; top: 24px; left: 50%; transform: translateX(-50%);
      background: ${colors[type] || '#409eff'}; color: #fff; padding: 10px 18px;
      border-radius: 8px; font-size: 14px; font-weight: 500; z-index: 99999;
      box-shadow: 0 4px 20px rgba(0,0,0,0.25); display: flex; align-items: center; gap: 8px;
      opacity: 0; transition: opacity 0.25s, transform 0.25s;
    `;
    el.innerHTML = `<span style="display:inline-flex;width:20px;height:20px;background:rgba(255,255,255,0.25);border-radius:50%;align-items:center;justify-content:center;font-weight:bold;font-size:12px;">${icons[type] || 'i'}</span>${msg}`;
    document.body.appendChild(el);
    // 进入动画
    requestAnimationFrame(() => {
      el.style.opacity = '1';
      el.style.transform = 'translateX(-50%) translateY(6px)';
    });
    const close = () => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(-50%) translateY(-6px)';
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 250);
    };
    setTimeout(close, duration);
    return close;
  },

  /** 阻塞式 Dialog（不可取消） —— 替代原生 alert */
  modal({ title = '系统提示', message = '', icon = '⚠️', confirmText = '重新登录', bgColor = '#3b82f6' } = {}) {
    return new Promise((resolve) => {
      // 遮罩
      const mask = document.createElement('div');
      mask.style.cssText = `
        position: fixed; inset: 0; background: rgba(0,0,0,0.55);
        z-index: 99999; display: flex; align-items: center; justify-content: center;
        opacity: 0; transition: opacity 0.2s;
      `;
      // 卡片
      const card = document.createElement('div');
      card.style.cssText = `
        width: 86%; max-width: 340px; background: #fff; border-radius: 14px; overflow: hidden;
        box-shadow: 0 16px 50px rgba(0,0,0,0.35); text-align: center;
        transform: scale(0.9); transition: transform 0.22s cubic-bezier(0.34,1.56,0.64,1);
      `;
      card.innerHTML = `
        <div style="background: ${bgColor}; padding: 20px 16px;">
          <div style="font-size: 38px; line-height: 1;">${icon}</div>
        </div>
        <div style="padding: 20px 18px 0;">
          <div style="font-size: 17px; font-weight: bold; color: #1f2937; margin-bottom: 10px;">${title}</div>
          <div style="font-size: 13px; color: #6b7280; line-height: 1.55;">${message}</div>
        </div>
        <div style="padding: 18px 20px 22px;">
          <button id="__ui_confirm_btn" style="
            width: 100%; height: 44px; border: none; border-radius: 22px;
            background: ${bgColor}; color: #fff; font-size: 15px; font-weight: 600;
            cursor: pointer; box-shadow: 0 4px 12px ${bgColor}55;
          ">${confirmText}</button>
        </div>
      `;
      mask.appendChild(card);
      document.body.appendChild(mask);
      requestAnimationFrame(() => {
        mask.style.opacity = '1';
        card.style.transform = 'scale(1)';
      });
      card.querySelector('#__ui_confirm_btn').addEventListener('click', () => {
        mask.style.opacity = '0';
        card.style.transform = 'scale(0.9)';
        setTimeout(() => { if (mask.parentNode) mask.parentNode.removeChild(mask); resolve(); }, 200);
      });
    });
  },
};

// ============================================================
// 1. 服务器配置
// ============================================================
const CONFIG = {
  API_BASE: 'http://192.168.1.155:8081/api/v1',   // 统一前缀 http://192.168.1.155:8081/api/v1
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

  // 计算登录页 href（子目录下要先 ..）
  const path = window.location.pathname;
  const loginHref = (path.includes('/material-call/') || path.includes('/check-report/'))
    ? '../login.html' : 'login.html';

  // 直接跳转登录页（不弹窗、不中断）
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
  materials: (taskNo) => http.get('/wage/check-report/materials', { taskNo }),
};

// 9. 页面登录守卫：未登录直接跳登录页
function requireAuth() {
  if (AuthStore.isLoggedIn()) return true;
  handleAuthExpired();
  return false;
}
