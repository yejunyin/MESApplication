// 1. 全局配置（服务器地址）
const CONFIG = {
  BASE_URL: 'http://192.168.1.155:8081/api/v1/material-call',
  TIMEOUT: 10000
};

// 2. 通用 Fetch 请求封装
const request = {
  async get(url, params = {}) {
    const query = new URLSearchParams(params).toString();
    const fullUrl = query ? `${CONFIG.BASE_URL}${url}?${query}` : `${CONFIG.BASE_URL}${url}`;
    const res = await fetch(fullUrl, { method: 'GET' });
    if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
    return await res.json();
  },
  async post(url, data = {}) {
    const res = await fetch(`${CONFIG.BASE_URL}${url}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
    return await res.json();
  }
};

// 3. 全局 API 对象 (供 app.js 随意调用)
const materialCallApi = {
  // 获取生产任务列表
  listTasks: () => request.get('/tasks'),

  // 拉取备料明细；taskId 可空（空=查全部）
  listMaterials: (taskId) => request.get('/materials', taskId ? { taskId } : undefined),

  // 确认备齐：发送数量与备料员
  prepareMaterial: (id, data) => request.post(`/materials/${id}/prepare`, data),

  // 同步备料明细：BOMflag=1 直接返回；BOMflag=0 调用金蝶 ERP 拉取后写入并返回
  syncMaterials: (taskId) => request.get('/materials/sync', { taskId }),

  // ================= 新增接口 =================
  // 开始备料：将状态更新为备料中
  startPrepare: (id) => request.post(`/materials/${id}/start-prepare`),

  // 叫料：发送缺口物料叫料请求
  callMaterial: (data) => request.post('/calls', data),

  // 完成叫料/处理叫料
  completeCall: (id) => request.post(`/calls/${id}/complete`)

};