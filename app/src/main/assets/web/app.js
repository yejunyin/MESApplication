const { createApp, ref, computed, onMounted, nextTick } = Vue;

const app = createApp({
  setup() {
    const activeView = ref('tasks');
    const scanCode = ref('');
    const scanInputRef = ref(null);
    const tasks = ref([]);
    const allMaterials = ref([]); // 全局缓存的物料明细列表
    const selectedTaskId = ref('');
    const taskDetail = ref(null);
    const prepareModalVisible = ref(false);
    const prepareContext = ref(null);

    const filters = ref({ status: 'all', search: '', workshop: 'all' });
    const prepareForm = ref({ qty: 1, preparer: '' });

    // 手势滑动切换 Tab 逻辑相关坐标记录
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

      // 判定条件：
      // 1. 横向滑动距离绝对值超过 60px
      // 2. 横向滑动幅度大于纵向滑动幅度（避免影响列表上下正常滚动）
      if (Math.abs(deltaX) > 60 && Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX < 0 && activeView.value === 'tasks') {
          // 向左滑 -> 切换到“备料明细”
          activeView.value = 'materials';
        } else if (deltaX > 0 && activeView.value === 'materials') {
          // 向右滑 -> 切换到“生产任务”
          activeView.value = 'tasks';
        }
      }
    };

    // ============== 数据拉取与预加载 ==============

    // 启动及刷新时：同步加载任务列表与全局物料明细
    const loadTasksFromApi = async () => {
      try {
        // 并行获取生产任务与全量物料明细，加速初始化
        const [tasksRes, materialsRes] = await Promise.allSettled([
          materialCallApi.listTasks(),
          materialCallApi.listMaterials() // taskId 留空，查询全部物料明细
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

    // 载入/同步指定任务的物料明细
    const loadMaterials = async (taskId) => {
      if (!taskId) return;

      // 1. 优先从 APP 启动时预加载的 allMaterials 缓存中查找
      let targetMaterials = allMaterials.value.filter(m => m.task_id === taskId || m.taskId === taskId);

      // 2. 如果预加载数据中未查到该任务的物料，调用 syncMaterials 从 ERP 同步
      if (!targetMaterials || targetMaterials.length === 0) {
        const loading = ElementPlus.ElLoading.service({
          lock: true,
          text: '本地无明细，正在从 ERP 同步 BOM...',
          background: 'rgba(0, 0, 0, 0.7)'
        });
        try {
          const res = await materialCallApi.syncMaterials(taskId);
          const fetchedData = Array.isArray(res) ? res : (res.data || []);

          // 将新同步的数据追加/更新至全局缓存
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

      // 组装当前选择的任务详情
      const currentTask = tasks.value.find(t => t.id === taskId) || {};
      taskDetail.value = {
        ...currentTask,
        materials: targetMaterials
      };
    };

    // 点击生产任务卡片逻辑
    const goToTaskDetail = async (taskId) => {
      selectedTaskId.value = taskId;
      activeView.value = 'materials';
      await loadMaterials(taskId);
    };

    // ============== 计算属性：进度条计算与状态映射 ==============

    // 根据预加载/缓存的物料明细，实时推算任务的备料进度与状态
    const tasksWithComputed = computed(() => {
      return tasks.value.map(task => {
        // 匹配该任务关联的所有物料
        const taskMats = allMaterials.value.filter(m => m.task_id === task.id || m.taskId === task.id);

        let progress = task.progress || 0;
        let computedStatus = task.status || 'pending';

        if (taskMats.length > 0) {
          // 统计已备齐项数量
          const readyCount = taskMats.filter(m => m.status === 'ready' || (m.prepared_qty >= m.required_qty && m.required_qty > 0)).length;

          // 计算动态备料百分比
          progress = Math.round((readyCount / taskMats.length) * 100);

          // 计算状态推导
          const hasShortage = taskMats.some(m => m.status === 'shortage' || (m.required_qty - m.prepared_qty > 0 && m.status === 'calling'));
          if (progress === 100) {
            computedStatus = 'ready';
          } else if (hasShortage) {
            computedStatus = 'calling';
          } else if (readyCount > 0) {
            computedStatus = 'preparing';
          }
        }

        return {
          ...task,
          progress,
          computed_status: computedStatus
        };
      });
    });

    // 过滤展示任务列表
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

    // ============== 核心扫码逻辑 ==============
    const handleGlobalScan = async () => {
      const code = scanCode.value.trim();
      if (!code) return;

      // 1. 优先匹配：扫描的是任务单号/工单号
      const matchedTask = tasks.value.find(t => t.id === code || t.order_no === code);
      if (matchedTask) {
        ElementPlus.ElMessage.success(`匹配到任务单: ${matchedTask.id}`);
        await goToTaskDetail(matchedTask.id);
        scanCode.value = '';
        return;
      }

      // 2. 匹配：备料明细视图下直接搜寻并打开对应物料的备齐弹窗
      if (activeView.value === 'materials' && taskDetail.value?.materials) {
        const mat = taskDetail.value.materials.find(m => m.material_code === code || m.id === code);
        if (mat) {
          scanCode.value = '';
          openPrepareModal(mat);
          return;
        }
      }

      ElementPlus.ElMessage.warning(`未找到与条码 [${code}] 匹配的工单或物料`);
      scanCode.value = '';
    };

    // ============== 备料与叫料操作 ==============
    const openPrepareModal = (material) => {
      prepareContext.value = material;
      const defaultQty = Math.max(1, (material.required_qty || 0) - (material.prepared_qty || 0));
      prepareForm.value.qty = defaultQty;
      prepareModalVisible.value = true;
    };


    const confirmPrepare = async () => {
      const m = prepareContext.value;
      // 兜底逻辑：若 preparer 为空，则默认使用 '备料员'
      const preparer = prepareForm.value.preparer?.trim() || '备料员';
      if (!m) return;
      const qty = prepareForm.value.qty;
      if (!qty || qty <= 0) {
        ElementPlus.ElMessage.error('请输入有效的备料数量');
        return;
      }
      try {
        await materialCallApi.prepareMaterial(m.id, { qty, preparer });
        ElementPlus.ElMessage.success(`物料 [${m.material_name}] 备齐确认成功！`);
        prepareModalVisible.value = false;

        // 重新拉取物料与任务，全盘刷新进度条
        await loadTasksFromApi();
        if (selectedTaskId.value) {
          await loadMaterials(selectedTaskId.value);
        }
      } catch (e) {
        ElementPlus.ElMessage.error('提交备齐失败');
      }
    };

    const openCallModal = async (m) => {
      try {
        await materialCallApi.callMaterial({
          material_id: m.id,
          task_id: selectedTaskId.value,
          qty: (m.required_qty || 0) - (m.prepared_qty || 0)
        });
        ElementPlus.ElMessage.warning(`已发起叫料: ${m.material_name}`);
        await loadTasksFromApi();
        if (selectedTaskId.value) {
          await loadMaterials(selectedTaskId.value);
        }
      } catch (e) {
        ElementPlus.ElMessage.error('叫料发起失败');
      }
    };

    // 页面初始化
    onMounted(() => {
      loadTasksFromApi();

      // 注册原生扫码回调
      window.onNativeScan = (code) => {
        if (code) {
          console.log('JS 收到扫码:', code);
          // 视觉反馈：在网页上也弹出一个消息，确认桥接成功
          if (window.ElementPlus) {
            ElementPlus.ElMessage.success({
              message: '扫码接入成功: ' + code,
              duration: 1500
            });
          }
          scanCode.value = code.trim();
          handleGlobalScan();
        }
      };

      // 注册原生返回手势回调
      window.onNativeBack = () => {
        console.log('JS 收到原生返回手势');
        if (prepareModalVisible.value) {
          // 如果弹窗开启，先关闭弹窗
          prepareModalVisible.value = false;
        } else if (activeView.value === 'materials') {
          // 如果在备料明细界面，返回任务列表
          activeView.value = 'tasks';
        }
      };

      // 保持扫码输入框聚焦
      setInterval(() => {
        if (document.activeElement?.tagName !== 'INPUT' &&
            document.activeElement?.tagName !== 'TEXTAREA' &&
            !prepareModalVisible.value // 弹窗开启时不强制夺取焦点
        ) {
          scanInputRef.value?.focus();
        }
      }, 1000);
    });

    // 辅助工具函数
    const statusLabel = (s) => ({ ready: '已备齐', preparing: '备料中', pending: '待备料', calling: '缺料/叫料' }[s] || '未开始');
    const statusTagType = (s) => ({ ready: 'success', preparing: 'warning', pending: 'info', calling: 'danger' }[s] || 'info');
    const priorityLabelByNum = (p) => p === 1 ? '高优' : '普通';
    const priorityTagTypeByNum = (p) => p === 1 ? 'danger' : 'info';
    const progressColor = (p) => p >= 100 ? '#67c23a' : (p > 50 ? '#e6a23c' : '#f56c6c');

    return {
      activeView, scanCode, scanInputRef, tasks, selectedTaskId, taskDetail,
      prepareModalVisible, prepareContext, prepareForm, filters,
      pagedTasks,
      tasksWithComputed,
      handleTouchStart, handleTouchEnd,
      handleGlobalScan, goToTaskDetail, loadMaterials, loadFilteredTasks: loadTasksFromApi,
      openPrepareModal, confirmPrepare, openCallModal,
      statusLabel, statusTagType, priorityLabelByNum, priorityTagTypeByNum, progressColor
    };
  }
});

app.use(ElementPlus);
app.mount('#app');