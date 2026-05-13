<template>
  <div class="case-page">
    <el-card>
      <template #header>
        <div class="header-row">
          <div class="header-left">
            <span>我的客服工单</span>
            <el-radio-group v-model="activeTab" size="small">
              <el-radio-button label="dispute">争议退款</el-radio-button>
              <el-radio-button label="request">人工请求</el-radio-button>
            </el-radio-group>
          </div>
          <el-switch v-if="activeTab === 'dispute'" v-model="asSeller" active-text="卖家视角" inactive-text="买家视角" @change="fetchCases" />
        </div>
      </template>

      <div v-if="activeTab === 'request'" class="request-form">
        <el-form :model="requestForm" label-width="90px">
          <el-form-item label="问题分类">
            <el-select v-model="requestForm.category" placeholder="请选择分类">
              <el-option v-for="item in requestCategories" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="问题标题">
            <el-input v-model="requestForm.title" placeholder="请简要描述问题" maxlength="60" show-word-limit />
          </el-form-item>
          <el-form-item label="关联订单">
            <el-input v-model="requestForm.orderId" placeholder="可选，填写订单ID" />
          </el-form-item>
          <el-form-item label="问题描述">
            <el-input v-model="requestForm.detail" type="textarea" :rows="4" placeholder="详细说明问题，便于客服处理" maxlength="500" show-word-limit />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="requestSubmitting" @click="submitRequest">提交人工请求</el-button>
          </el-form-item>
        </el-form>
      </div>

      <el-table v-if="activeTab === 'dispute'" :data="disputeCases" v-loading="loading" stripe>
        <el-table-column prop="caseNo" label="工单号" min-width="160" />
        <el-table-column label="订单ID" width="100">
          <template #default="{ row }">{{ Number(row.orderId || 0) > 0 ? row.orderId : '-' }}</template>
        </el-table-column>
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

      <el-table v-else :data="requestCases" v-loading="loading" stripe>
        <el-table-column prop="caseNo" label="工单号" min-width="160" />
        <el-table-column prop="requestTitle" label="问题标题" min-width="180" show-overflow-tooltip />
        <el-table-column prop="source" label="分类" width="120" />
        <el-table-column label="订单ID" width="100">
          <template #default="{ row }">{{ Number(row.orderId || 0) > 0 ? row.orderId : '-' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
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
        <el-descriptions-item label="问题标题">{{ currentCase.requestTitle || '-' }}</el-descriptions-item>
        <el-descriptions-item label="问题分类">{{ currentCase.source || '-' }}</el-descriptions-item>
        <el-descriptions-item label="订单ID">{{ currentCase.orderId || '-' }}</el-descriptions-item>
        <el-descriptions-item label="争议ID">{{ currentCase.disputeId || '-' }}</el-descriptions-item>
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
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { listMyCasesApi, getCaseDetailApi, listCaseActionsApi, appendCaseActionApi, createUserRequestApi } from '@/api/customerService'

const loading = ref(false)
const submitLoading = ref(false)
const asSeller = ref(false)
const cases = ref([])
const activeTab = ref('dispute')
const detailVisible = ref(false)
const actionVisible = ref(false)
const currentCase = ref(null)
const currentActionCaseId = ref(null)
const actions = ref([])
const actionForm = reactive({ content: '' })
const requestSubmitting = ref(false)
const requestForm = reactive({ category: '订单', title: '', orderId: '', detail: '' })
const requestCategories = ['订单', '退款/争议', '支付/余额', '面交/物流', '账号安全', '信用/举报', '其他']

const isRequestCase = (row) => Number(row?.disputeId || 0) === 0
const disputeCases = computed(() => cases.value.filter(row => !isRequestCase(row)))
const requestCases = computed(() => cases.value.filter(row => isRequestCase(row)))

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

const submitRequest = async () => {
  if (!requestForm.title.trim()) return ElMessage.warning('请填写问题标题')
  if (!requestForm.detail.trim()) return ElMessage.warning('请填写问题描述')
  requestSubmitting.value = true
  try {
    const res = await createUserRequestApi({
      category: requestForm.category,
      title: requestForm.title.trim(),
      detail: requestForm.detail.trim(),
      orderId: requestForm.orderId.trim()
    })
    if (res.code === 200) {
      ElMessage.success('已提交人工请求')
      requestForm.title = ''
      requestForm.detail = ''
      requestForm.orderId = ''
      fetchCases()
    } else {
      ElMessage.error(res.message || '提交失败')
    }
  } finally {
    requestSubmitting.value = false
  }
}

onMounted(fetchCases)
</script>

<style scoped>
.case-page { max-width: 1200px; margin: 20px auto; padding: 0 12px; }
.header-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.header-left { display: flex; align-items: center; gap: 12px; }
.request-form { margin-bottom: 18px; padding: 12px 16px; background: #f8fafc; border-radius: 10px; border: 1px solid #e2e8f0; }
.timeline-title { margin: 16px 0 8px; font-weight: 600; }
</style>
