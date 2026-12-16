const { createApp, ref, computed, onMounted, nextTick } = Vue;

const app = createApp({
  setup() {
    const scanCode = ref('');
    const scanInputRef = ref(null);
    const checkSubmitting = ref(false);
    const materialLoading = ref(false);
    const materialOptions = ref([]);  // [{materialCode, materialName, unit, processName}]
    const checkForm = ref({
      taskNo: '',
      materialCode: '',
      checkQty: 1,
      defectQty: 0,
      checker: AuthStore.getUserInfo()?.realName || '',
      remark: ''
    });

    const checkQualified = computed(() => {
      const c = Number(checkForm.value.checkQty) || 0;
      const d = Number(checkForm.value.defectQty) || 0;
      return Math.max(0, c - d);
    });
    const checkYieldRate = computed(() => {
      const c = Number(checkForm.value.checkQty) || 0;
      const d = Number(checkForm.value.defectQty) || 0;
      if (c <= 0) return 0;
      return (c - d) / c * 100;
    });

    /** 按任务单号查物料并自动带出 / 下拉选择 */
    const fetchMaterialsByTaskNo = async (taskNo) => {
      const no = (taskNo || '').trim();
      if (!no) {
        materialOptions.value = [];
        checkForm.value.materialCode = '';
        return;
      }
      materialLoading.value = true;
      try {
        // fetchWithAuth 已解一层 body.data，直接就是数组
        const list = (await checkReportApi.materials(no)) || [];
        materialOptions.value = list;
        if (list.length === 1) {
          checkForm.value.materialCode = list[0].materialCode;
        } else if (list.length > 1) {
          // 多条：如果当前选中的 code 在列表中保留，否则清空让用户选
          const current = checkForm.value.materialCode;
          if (!current || !list.some(m => m.materialCode === current)) {
            checkForm.value.materialCode = '';
          }
        } else {
          // 查不到：清空，降级手动输入
          checkForm.value.materialCode = '';
        }
      } catch (e) {
        console.warn('查询物料失败:', e);
      } finally {
        materialLoading.value = false;
      }
    };

    const handleTaskNoBlur = () => {
      fetchMaterialsByTaskNo(checkForm.value.taskNo);
    };

    const handleScan = () => {
      let code = scanCode.value.trim();
      if (!code) return;
      if (code.includes('||')) {
        const parts = code.split('||');
        if (parts.length > 0) code = parts[0].trim();
      }
      checkForm.value.taskNo = code;
      scanCode.value = '';
      ElementPlus.ElMessage.success('已填充任务单号');
      // 扫码后自动查物料
      fetchMaterialsByTaskNo(code);
    };

    const submitCheckReport = async () => {
      const f = checkForm.value;
      if (!f.taskNo?.trim()) { ElementPlus.ElMessage.warning('请输入生产任务单号'); return; }
      if ((f.checkQty || 0) <= 0) { ElementPlus.ElMessage.warning('检验数量必须大于 0'); return; }
      if ((f.defectQty || 0) > (f.checkQty || 0)) { ElementPlus.ElMessage.warning('不良数量不能大于检验数量'); return; }

      checkSubmitting.value = true;
      try {
        await checkReportApi.create({
          taskNo: f.taskNo.trim(),
          materialCode: f.materialCode?.trim() || null,
          checkQty: Number(f.checkQty),
          defectQty: Number(f.defectQty),
          checker: f.checker?.trim() || null,
          remark: f.remark?.trim() || null
        });
        ElementPlus.ElMessage.success('检验报告提交成功');
        resetCheckForm();
      } catch (e) {
        console.error('检验报告提交失败:', e);
        ElementPlus.ElMessage.error(e?.message || '提交失败');
      } finally {
        checkSubmitting.value = false;
      }
    };

    const resetCheckForm = () => {
      checkForm.value = { taskNo: '', materialCode: '', checkQty: 1, defectQty: 0, checker: AuthStore.getUserInfo()?.realName || '', remark: '' };
      materialOptions.value = [];
    };

    onMounted(() => {
      if (!requireAuth()) return;

      window.onNativeScan = (code) => {
        if (code) {
          console.log('检验页收到扫码:', code);
          ElementPlus.ElMessage.success('已填充任务单号: ' + code);
          checkForm.value.taskNo = code.trim();
          fetchMaterialsByTaskNo(code.trim());
        }
      };
      window.onNativeBack = () => {
        console.log('检验页收到返回手势');
        window.location.href = '../index.html';
      };
    });

    return {
      scanCode, scanInputRef,
      checkForm, checkSubmitting, checkQualified, checkYieldRate,
      materialOptions, materialLoading,
      handleScan, handleTaskNoBlur, submitCheckReport, resetCheckForm
    };
  }
});

app.use(ElementPlus);
app.mount('#app');
