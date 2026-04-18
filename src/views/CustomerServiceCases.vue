<template>
  <div class="case-page">
    <el-card>
      <template #header>
        <div class="header-row">
          <span>我的客服工单</span>
          <el-switch v-model="asSeller" active-text="卖家视角" inactive-text="买家视角" @change="fetchCases" />
        </div>
      </template>

      <el-table :data="cases" v-loading="loading" stripe>
        <el-table-column prop="caseNo" label="工单号" min-width="160" />
        <el-table-column prop="orderId" label="订单ID" width="100" />
        <el-table-column prop="disputeId" label="争议ID" width="100" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="90" />
        <el-table-column prop="latestAction" label="最新进展" min-width="200" />
        <el-table-column label="操作" width="260">
          <template #default="{ row }">
            <el-button size="small" @click="viewDetail(row.id)">详情</el-button>
            <el-button size="small" type="primary" plain @click="openActionDialog(row)">补充说明</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailVisible" width="860px" title="工单详情">
      <el-descriptions v-if="currentCase" :column="2" border>
        <el-descriptions-item label="工单号">{{ currentCase.caseNo }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ statusText(currentCase.status) }}</el-descriptions-item>
        <el-descriptions-item label="订单ID">{{ currentCase.orderId }}</el-descriptions-item>
        <el-descriptions-item label="争议ID">{{ currentCase.disputeId }}</el-descriptions-item>
        <el-descriptions-item label="优先级">{{ currentCase.priority }}</el-descriptions-item>
        <el-descriptions-item label="最新进展">{{ currentCase.latestAction }}</el-descriptions-item>
      </el-descriptions>

      <div class="timeline-title">处理时间线</div>
      <el-timeline>
        <el-timeline-item
          v-for="item in actions"
          :key="item.id"
          :timestamp="formatTime(item.createTime)"
          placement="top"
        >
          <div><b>{{ item.actorRole }}</b> · {{ item.actionType }}</div>
          <div>{{ item.content || '无' }}</div>
        </el-timeline-item>
      </el-timeline>
    </el-dialog>

    <el-dialog v-model="actionVisible" width="520px" title="补充工单说明">
      <el-input v-model="actionForm.content" type="textarea" :rows="4" placeholder="请输入补充说明" />
      <template #footer>
        <el-button @click="actionVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitAction">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { listMyCasesApi, getCaseDetailApi, listCaseActionsApi, appendCaseActionApi } from '@/api/customerService'

const loading = ref(false)
const submitLoading = ref(false)
const asSeller = ref(false)
const cases = ref([])
const detailVisible = ref(false)
const actionVisible = ref(false)
const currentCase = ref(null)
const currentActionCaseId = ref(null)
const actions = ref([])
const actionForm = reactive({ content: '' })

const statusText = (status) => ({ 0: '待分配', 1: '处理中', 2: '待补证', 3: '已解决', 4: '已关闭' }[status] || '未知')
const statusType = (status) => ({ 0: 'warning', 1: 'primary', 2: 'danger', 3: 'success', 4: 'info' }[status] || 'info')
const formatTime = (t) => (t ? t.replace('T', ' ').slice(0, 19) : '-')

const fetchCases = async () => {
  loading.value = true
  try {
    const res = await listMyCasesApi(asSeller.value)
    if (res.code === 200) cases.value = res.data || []
    else ElMessage.error(res.message || '获取工单失败')
  } finally {
    loading.value = false
  }
}

const viewDetail = async (id) => {
  const [detailRes, actionsRes] = await Promise.all([getCaseDetailApi(id), listCaseActionsApi(id)])
  if (detailRes.code !== 200) return ElMessage.error(detailRes.message || '获取详情失败')
  if (actionsRes.code !== 200) return ElMessage.error(actionsRes.message || '获取时间线失败')
  currentCase.value = detailRes.data
  actions.value = actionsRes.data || []
  detailVisible.value = true
}

const openActionDialog = (row) => {
  currentActionCaseId.value = row.id
  actionForm.content = ''
  actionVisible.value = true
}

const submitAction = async () => {
  if (!actionForm.content.trim()) return ElMessage.warning('请输入说明内容')
  submitLoading.value = true
  try {
    const res = await appendCaseActionApi(currentActionCaseId.value, {
      actionType: 'EVIDENCE_ADDED',
      content: actionForm.content
    })
    if (res.code === 200) {
      ElMessage.success('提交成功')
      actionVisible.value = false
      fetchCases()
      if (detailVisible.value && currentCase.value?.id === currentActionCaseId.value) {
        viewDetail(currentActionCaseId.value)
      }
    } else {
      ElMessage.error(res.message || '提交失败')
    }
  } finally {
    submitLoading.value = false
  }
}

onMounted(fetchCases)
</script>

<style scoped>
.case-page { max-width: 1200px; margin: 20px auto; padding: 0 12px; }
.header-row { display: flex; justify-content: space-between; align-items: center; }
.timeline-title { margin: 16px 0 8px; font-weight: 600; }
</style>
