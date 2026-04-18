<template>
  <div class="admin-case-page">
    <el-card>
      <template #header>
        <div class="header-row">
          <span>客服工单管理台</span>
          <div class="actions">
            <el-select v-model="statusFilter" placeholder="状态筛选" clearable style="width: 180px" @change="fetchCases">
              <el-option label="待分配" :value="0" />
              <el-option label="处理中" :value="1" />
              <el-option label="待补证" :value="2" />
              <el-option label="已解决" :value="3" />
              <el-option label="已关闭" :value="4" />
            </el-select>
            <el-button type="primary" @click="fetchCases">刷新</el-button>
          </div>
        </div>
      </template>

      <el-table :data="cases" v-loading="loading" stripe>
        <el-table-column prop="caseNo" label="工单号" min-width="170" />
        <el-table-column prop="orderId" label="订单ID" width="100" />
        <el-table-column prop="disputeId" label="争议ID" width="100" />
        <el-table-column prop="buyerId" label="买家" width="90" />
        <el-table-column prop="sellerId" label="卖家" width="90" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="90" />
        <el-table-column label="操作" width="360">
          <template #default="{ row }">
            <el-button size="small" @click="viewActions(row.id)">时间线</el-button>
            <el-button size="small" type="primary" plain @click="assignToMe(row.id)">接单</el-button>
            <el-button size="small" type="warning" plain @click="requestEvidence(row.id)">催补证</el-button>
            <el-button size="small" type="success" @click="openResolve(row.id)">裁决</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="actionDialog" title="工单时间线" width="760px">
      <el-timeline>
        <el-timeline-item v-for="item in actions" :key="item.id" :timestamp="formatTime(item.createTime)">
          <div><b>{{ item.actorRole }}</b> · {{ item.actionType }}</div>
          <div>{{ item.content || '无' }}</div>
        </el-timeline-item>
      </el-timeline>
    </el-dialog>

    <el-dialog v-model="resolveDialog" title="客服裁决" width="520px">
      <el-form label-width="90px">
        <el-form-item label="裁决结果">
          <el-radio-group v-model="resolveForm.decision">
            <el-radio :label="2">买家胜</el-radio>
            <el-radio :label="3">卖家胜</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="处理说明">
          <el-input v-model="resolveForm.resolution" type="textarea" :rows="4" placeholder="请输入处理依据" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resolveDialog = false">取消</el-button>
        <el-button type="primary" :loading="resolveLoading" @click="submitResolve">提交裁决</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'
import { listAdminCasesApi, assignCaseApi, resolveCaseApi, listCaseActionsApi, appendCaseActionApi } from '@/api/customerService'

const userStore = useUserStore()
const loading = ref(false)
const resolveLoading = ref(false)
const statusFilter = ref(null)
const cases = ref([])
const actions = ref([])
const actionDialog = ref(false)
const resolveDialog = ref(false)
const currentCaseId = ref(null)
const resolveForm = reactive({ decision: 2, resolution: '' })

const statusText = (status) => ({ 0: '待分配', 1: '处理中', 2: '待补证', 3: '已解决', 4: '已关闭' }[status] || '未知')
const statusType = (status) => ({ 0: 'warning', 1: 'primary', 2: 'danger', 3: 'success', 4: 'info' }[status] || 'info')
const formatTime = (t) => (t ? t.replace('T', ' ').slice(0, 19) : '-')

const fetchCases = async () => {
  loading.value = true
  try {
    const res = await listAdminCasesApi({ status: statusFilter.value })
    if (res.code === 200) cases.value = res.data || []
    else ElMessage.error(res.message || '获取工单失败')
  } finally {
    loading.value = false
  }
}

const viewActions = async (id) => {
  const res = await listCaseActionsApi(id)
  if (res.code !== 200) return ElMessage.error(res.message || '获取时间线失败')
  actions.value = res.data || []
  actionDialog.value = true
}

const assignToMe = async (id) => {
  const res = await assignCaseApi(id, userStore.userId)
  if (res.code === 200) {
    ElMessage.success('接单成功')
    fetchCases()
  } else {
    ElMessage.error(res.message || '接单失败')
  }
}

const requestEvidence = async (id) => {
  const res = await appendCaseActionApi(id, {
    actionType: 'REQUEST_EVIDENCE',
    content: '请在24小时内补充完整交易凭证与聊天记录'
  })
  if (res.code === 200) {
    ElMessage.success('已发送补证通知')
    fetchCases()
  } else {
    ElMessage.error(res.message || '发送失败')
  }
}

const openResolve = (id) => {
  currentCaseId.value = id
  resolveForm.decision = 2
  resolveForm.resolution = ''
  resolveDialog.value = true
}

const submitResolve = async () => {
  if (!resolveForm.resolution.trim()) return ElMessage.warning('请填写处理说明')
  resolveLoading.value = true
  try {
    const res = await resolveCaseApi(currentCaseId.value, {
      decision: resolveForm.decision,
      resolution: resolveForm.resolution
    })
    if (res.code === 200) {
      ElMessage.success('裁决已提交')
      resolveDialog.value = false
      fetchCases()
    } else {
      ElMessage.error(res.message || '裁决失败')
    }
  } finally {
    resolveLoading.value = false
  }
}

onMounted(fetchCases)
</script>

<style scoped>
.admin-case-page { max-width: 1320px; margin: 20px auto; padding: 0 12px; }
.header-row { display: flex; justify-content: space-between; align-items: center; }
.actions { display: flex; gap: 10px; align-items: center; }
</style>
