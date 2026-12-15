const { createApp, ref, computed, onMounted } = Vue;

const app = createApp({
  setup() {
    const activeView = ref('tasks');
    const scanCode = ref('');
    const scanInputRef = ref(null);
    const tasks = ref([]);
    const allMaterials = ref([]);
    const selectedTaskId = ref('');
    const taskDetail = ref(null);
    const prepareModalVisible = ref(false);
    const prepareContext = ref(null);
    const filters = ref({ status: 'all', search: '', workshop: 'all' });
    const prepareForm = ref({ qty: 1, preparer: '' });
    const touchStartX = ref(0);
    const touchStartY = ref(0);

    const handleTouchStart = (e) => {
      if (e.touches && e.touches.length > 0) {
        touchStartX.value = e.touches[0].clientX;
        touchStartY.value = e.touches[0].clientY;
      }
    };
    const handleTouchEnd = (e) => {
      if (!e.changedTouches || e.changedTouches.length === 0) return;
      const deltaX = e.changedTouches[0].clientX - touchStartX.value;
      const deltaY = e.changedTouches[0].clientY - touchStartY.value;
      if (Math.abs(deltaX) > 60 && Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX < 0 && activeView.value === 'tasks') activeView.value = 'materials';
        else if (deltaX > 0 && activeView.value === 'materials') activeView.value = 'tasks';
      }
    };

    const loadTasksFromApi = async () => {
      try {
        const [tasksRes, materialsRes] = await Promise.allSettled([
          materialCallApi.listTasks(),
          materialCallApi.listMaterials()
        ]);
        if (tasksRes.status === 'fulfilled') {
          const res = tasksRes.value;
          tasks.value = Array.isArray(res) ? res : (res.data || []);
        } else {
          console.error('Failed to load tasks:', tasksRes.reason);
          ElementPlus.ElMessage.error('获取 MES 任务列表失败');
        }
        if (materialsRes.status === 'fulfilled') {
          const res = materialsRes.value;
          allMaterials.value = Array.isArray(res) ? res : (res.data || []);
        } else {
          console.error('Failed to load initial materials:', materialsRes.reason);
        }
      } catch (e) {
        console.error('Initialization error:', e);
        ElementPlus.ElMessage.error('系统初始化数据拉取异常');
      }
    };

    const loadMaterials = async (taskId) => {
      if (!taskId) return;
      let targetMaterials = allMaterials.value.filter(m => m.task_id === taskId || m.taskId === taskId);
      if (!targetMaterials || targetMaterials.length === 0) {
        const loading = ElementPlus.ElLoading.service({
          lock: true,
          text: '本地无明细，正在从 ERP 同步 BOM...',
          background: 'rgba(0, 0, 0, 0.7)'
        });
        try {
          const res = await materialCallApi.syncMaterials(taskId);
          const fetchedData = Array.isArray(res) ? res : (res.data || []);
          allMaterials.value = [
            ...allMaterials.value.filter(m => m.task_id !== taskId && m.taskId !== taskId),
            ...fetchedData
          ];
          targetMaterials = fetchedData;
        } catch (e) {
          console.error('ERP Sync material failed:', e);
          ElementPlus.ElMessage.error('同步 ERP 物料明细失败');
        } finally {
          loading.close();
        }
      }
      const currentTask = tasks.value.find(t => t.id === taskId) || {};
      taskDetail.value = { ...currentTask, materials: targetMaterials };
    };

    const goToTaskDetail = async (taskId) => {
      selectedTaskId.value = taskId;
      activeView.value = 'materials';
      await loadMaterials(taskId);
    };

    const tasksWithComputed = computed(() => {
      return tasks.value.map(task => {
        const taskMats = allMaterials.value.filter(m => m.task_id === task.id || m.taskId === task.id);
        let progress = task.progress || 0;
        let computedStatus = task.status || 'pending';
        if (taskMats.length > 0) {
          const readyCount = taskMats.filter(m => m.status === 'ready' || (m.prepared_qty >= m.required_qty && m.required_qty > 0)).length;
          progress = Math.round((readyCount / taskMats.length) * 100);
          const hasShortage = taskMats.some(m => m.status === 'shortage' || (m.required_qty - m.prepared_qty > 0 && m.status === 'calling'));
          if (progress === 100) computedStatus = 'ready';
          else if (hasShortage) computedStatus = 'calling';
          else if (readyCount > 0) computedStatus = 'preparing';
        }
        return { ...task, progress, computed_status: computedStatus };
      });
    });

    const pagedTasks = computed(() => {
      return tasksWithComputed.value.filter(task => {
        if (filters.value.status === 'active' && task.progress >= 100) return false;
        if (filters.value.status === 'pending' && task.computed_status !== 'pending') return false;
        if (filters.value.status === 'calling' && task.computed_status !== 'calling') return false;
        if (filters.value.search) {
          const kw = filters.value.search.toLowerCase();
          const matchId = String(task.id || '').toLowerCase().includes(kw);
          const matchName = String(task.product_name || '').toLowerCase().includes(kw);
          return matchId || matchName;
        }
        return true;
      });
    });

    const handleGlobalScan = async () => {
      let code = scanCode.value.trim();
      if (!code) return;
      if (code.includes('||')) {
        const parts = code.split('||');
        if (parts.length > 0) code = parts[0].trim();
      }
      const matchedTask = tasks.value.find(t => t.id === code || t.order_no === code);
      if (matchedTask) {
        ElementPlus.ElMessage.success(`匹配到任务单: ${matchedTask.id}`);
        await goToTaskDetail(matchedTask.id);
        scanCode.value = '';
        return;
      }
      if (activeView.value === 'materials' && taskDetail.value?.materials) {
        const mat = taskDetail.value.materials.find(m => m.material_code === code || m.id === code);
        if (mat) { scanCode.value = ''; openPrepareModal(mat); return; }
      }
      ElementPlus.ElMessage.warning(`未找到与条码 [${code}] 匹配的工单或物料`);
      scanCode.value = '';
    };

    const openPrepareModal = (material) => {
      prepareContext.value = material;
      const defaultQty = Math.max(1, (material.required_qty || 0) - (material.prepared_qty || 0));
      prepareForm.value.qty = defaultQty;
      prepareModalVisible.value = true;
    };

    const confirmPrepare = async () => {
      const m = prepareContext.value;
      const preparer = prepareForm.value.preparer?.trim() || '备料员';
      if (!m) return;
      const qty = prepareForm.value.qty;
      if (!qty || qty <= 0) { ElementPlus.ElMessage.error('请输入有效的备料数量'); return; }
      try {
        await materialCallApi.prepareMaterial(m.id, { qty, preparer });
        ElementPlus.ElMessage.success(`物料 [${m.material_name}] 备齐确认成功！`);
        prepareModalVisible.value = false;
        await loadTasksFromApi();
        if (selectedTaskId.value) await loadMaterials(selectedTaskId.value);
      } catch (e) { ElementPlus.ElMessage.error('提交备齐失败'); }
    };

    onMounted(() => {
      // 登录守卫
      if (!requireAuth()) return;

      loadTasksFromApi();
      window.onNativeScan = (code) => {
        if (code) {
          console.log('JS 收到扫码:', code);
          ElementPlus.ElMessage.success({ message: '扫码接入成功: ' + code, duration: 1500 });
          scanCode.value = code.trim();
          handleGlobalScan();
        }
      };
      window.onNativeBack = () => {
        console.log('JS 收到原生返回手势');
        if (prepareModalVisible.value) {
          prepareModalVisible.value = false;
        } else if (activeView.value === 'materials') {
          activeView.value = 'tasks';
        } else {
          window.location.href = '../index.html';
        }
      };
    });

    const statusLabel = (s) => ({ ready: '已备齐', preparing: '备料中', pending: '待备料', calling: '缺料/叫料' }[s] || '未开始');
    const statusTagType = (s) => ({ ready: 'success', preparing: 'warning', pending: 'info', calling: 'danger' }[s] || 'info');
    const priorityLabelByNum = (p) => p === 1 ? '高优' : '普通';
    const priorityTagTypeByNum = (p) => p === 1 ? 'danger' : 'info';
    const progressColor = (p) => p >= 100 ? '#67c23a' : (p > 50 ? '#e6a23c' : '#f56c6c');

    return {
      activeView, scanCode, scanInputRef, tasks, selectedTaskId, taskDetail,
      prepareModalVisible, prepareContext, prepareForm, filters,
      pagedTasks, tasksWithComputed,
      handleTouchStart, handleTouchEnd,
      handleGlobalScan, goToTaskDetail, loadMaterials, loadFilteredTasks: loadTasksFromApi,
      openPrepareModal, confirmPrepare,
      statusLabel, statusTagType, priorityLabelByNum, priorityTagTypeByNum, progressColor
    };
  }
});

app.use(ElementPlus);
app.mount('#app');
