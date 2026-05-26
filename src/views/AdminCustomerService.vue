<template>
  <div class="admin-case-page">
    <el-card>
      <template #header>
        <div class="header-row">
          <div class="header-left">
            <span>客服工单管理台</span>
            <el-radio-group v-model="activeTab" size="small">
              <el-radio-button label="dispute">争议工单</el-radio-button>
              <el-radio-button label="request">用户请求</el-radio-button>
            </el-radio-group>
          </div>
          <div class="actions">
            <el-button plain @click="goBack">返回商城首页</el-button>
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

      <el-table v-if="activeTab === 'dispute'" :data="disputeCases" v-loading="loading" stripe>
        <el-table-column prop="caseNo" label="工单号" min-width="170" />
        <el-table-column label="订单ID" width="100">
          <template #default="{ row }">{{ Number(row.orderId || 0) > 0 ? row.orderId : '-' }}</template>
        </el-table-column>
        <el-table-column prop="disputeId" label="争议ID" width="100" />
        <el-table-column label="买家" width="120">
          <template #default="{ row }">{{ row.buyerName || row.buyerId }}</template>
        </el-table-column>
        <el-table-column label="卖家" width="120">
          <template #default="{ row }">{{ row.sellerName || row.sellerId }}</template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="90" />
        <el-table-column label="操作" width="360">
          <template #default="{ row }">
            <el-button size="small" @click="viewActions(row)">时间线</el-button>
            <el-button size="small" type="primary" plain @click="assignToMe(row.id)">接单</el-button>
            <el-button size="small" type="warning" plain @click="requestEvidence(row.id)">催补证</el-button>
            <el-button size="small" type="success" @click="openResolve(row.id)">裁决</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-table v-else :data="requestCases" v-loading="loading" stripe>
        <el-table-column prop="caseNo" label="工单号" min-width="170" />
        <el-table-column prop="requestTitle" label="问题标题" min-width="180" show-overflow-tooltip />
        <el-table-column prop="source" label="分类" width="120" />
        <el-table-column prop="orderId" label="订单ID" width="100" />
        <el-table-column label="用户" width="120">
          <template #default="{ row }">{{ row.buyerName || row.buyerId }}</template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="90" />
        <el-table-column prop="latestAction" label="最新进展" min-width="180" />
        <el-table-column label="操作" width="300">
          <template #default="{ row }">
            <el-button size="small" @click="viewActions(row)">时间线</el-button>
            <el-button size="small" type="primary" plain @click="assignToMe(row.id)">接单</el-button>
            <el-button size="small" type="success" @click="openClose(row.id)">关闭</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="actionDialog" title="工单时间线" width="760px">
      <div v-if="refundDetail" class="dispute-panel">
        <el-divider content-position="left">退款申请信息</el-divider>
        <div><b>退款类型：</b>{{ getRefundTypeName(refundDetail.refundType) }}</div>
        <div><b>申请金额：</b>{{ refundDetail.refundRequestedAmount ?? '-' }}</div>
        <div><b>退款阶段：</b>{{ refundDetail.refundStage ?? '-' }}</div>
        <div><b>退款原因：</b>{{ refundDetail.refundReason || '-' }}</div>
        <div><b>详细说明：</b>{{ refundPacketValue('reasonDetail') || refundPacketValue('raw') || '-' }}</div>
        <div><b>补充凭证：</b></div>
        <div class="evidence-block">
          <div v-if="refundEvidenceTexts.length === 0 && refundEvidenceImages.length === 0">-</div>
          <div v-for="(line, idx) in refundEvidenceTexts" :key="`refund-text-${idx}`">{{ line }}</div>
          <el-carousel v-if="refundEvidenceImages.length > 0" height="220px" indicator-position="outside" style="margin-top:10px;">
            <el-carousel-item v-for="(url, idx) in refundEvidenceImages" :key="`refund-img-${idx}`">
              <el-image
                :src="url"
                :preview-src-list="refundEvidenceImages"
                :initial-index="idx"
                preview-teleported
                fit="cover"
                style="width:100%;height:220px;border-radius:8px;"
              />
            </el-carousel-item>
          </el-carousel>
        </div>
      </div>
      <div v-if="disputeDetail" class="dispute-panel">
        <el-divider content-position="left">争议信息</el-divider>
        <div><b>争议原因：</b>{{ disputeDetail.reason || '-' }}</div>
        <div><b>买家证据：</b>{{ normalizeEvidence(disputeDetail.buyerEvidence) }}</div>
        <div><b>卖家证据：</b>{{ normalizeEvidence(disputeDetail.sellerEvidence) }}</div>
      </div>
      <el-timeline>
        <el-timeline-item v-for="item in actions" :key="item.id" :timestamp="formatTime(item.createTime)">
          <div><b>{{ item.actorRole }}</b> · {{ item.actionType }}</div>
          <div>{{ item.content || '无' }}</div>
          <div v-if="item.attachments" class="attachment-block">
            <div v-if="attachmentTexts(item.attachments).length === 0 && attachmentImages(item.attachments).length === 0">-</div>
            <div v-for="(line, idx) in attachmentTexts(item.attachments)" :key="`action-text-${item.id}-${idx}`">{{ line }}</div>
            <el-carousel v-if="attachmentImages(item.attachments).length > 0" height="200px" indicator-position="outside" style="margin-top:10px;">
              <el-carousel-item v-for="(url, idx) in attachmentImages(item.attachments)" :key="`action-img-${item.id}-${idx}`">
                <el-image
                  :src="url"
                  :preview-src-list="attachmentImages(item.attachments)"
                  :initial-index="idx"
                  preview-teleported
                  fit="cover"
                  style="width:100%;height:200px;border-radius:8px;"
                />
              </el-carousel-item>
            </el-carousel>
          </div>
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

    <el-dialog v-model="closeDialog" title="关闭用户请求" width="520px">
      <el-form label-width="90px">
        <el-form-item label="处理说明">
          <el-input v-model="closeForm.resolution" type="textarea" :rows="4" placeholder="请输入关闭说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="closeDialog = false">取消</el-button>
        <el-button type="primary" :loading="closeLoading" @click="submitClose">确认关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'
import { listAdminCasesApi, assignCaseApi, resolveCaseApi, listCaseActionsApi, appendCaseActionApi, closeCaseApi, getCaseFullDetailApi } from '@/api/customerService'
import { toStaticUrl } from '@/utils/url'
import { useRouter } from 'vue-router'

const userStore = useUserStore()
const router = useRouter()
const loading = ref(false)
const resolveLoading = ref(false)
const statusFilter = ref(null)
const cases = ref([])
const activeTab = ref('dispute')
const actions = ref([])
const disputeDetail = ref(null)
const refundDetail = ref(null)
const actionDialog = ref(false)
const resolveDialog = ref(false)
const closeDialog = ref(false)
const currentCaseId = ref(null)
const resolveForm = reactive({ decision: 2, resolution: '' })
const closeForm = reactive({ resolution: '' })
const closeLoading = ref(false)

const isRequestCase = (row) => Number(row?.disputeId || 0) === 0
const disputeCases = computed(() => cases.value.filter(row => !isRequestCase(row)))
const requestCases = computed(() => cases.value.filter(row => isRequestCase(row)))

const statusText = (status) => ({ 0: '待分配', 1: '处理中', 2: '待补证', 3: '已解决', 4: '已关闭' }[status] || '未知')
const statusType = (status) => ({ 0: 'warning', 1: 'primary', 2: 'danger', 3: 'success', 4: 'info' }[status] || 'info')
const formatTime = (t) => (t ? t.replace('T', ' ').slice(0, 19) : '-')
const getRefundTypeName = (type) => ({ 1: '仅退款', 2: '退货退款', 3: '部分退款' }[type] || '未知')

const normalizeEvidence = (raw) => {
  if (!raw) return '-'
  const text = String(raw).trim()
  if (text.startsWith('{') && text.endsWith('}')) {
    try {
      const parsed = JSON.parse(text)
      return [parsed.reasonDetail, parsed.buyerEvidence].filter(Boolean).join('\n') || text
    } catch (e) {
      return text
    }
  }
  return text
}

const refundPacketValue = (key) => {
  const packet = refundDetail.value?.refundApplyPacketObj || null
  if (!packet || typeof packet !== 'object') return ''
  return packet[key]
}

const isEvidenceImage = (value) => {
  if (!value) return false
  const text = String(value).trim()
  if (!text) return false
  if (/^https?:\/\//i.test(text) && /\.(png|jpg|jpeg|gif|webp)(\?|#|$)/i.test(text)) return true
  if (text.startsWith('/uploads') || text.startsWith('uploads/')) return true
  return /\.(png|jpg|jpeg|gif|webp)(\?|#|$)/i.test(text)
}

const parseEvidenceLines = (raw) => {
  const texts = []
  const images = []
  if (!raw) return { texts, images }
  String(raw)
    .split('\n')
    .map(item => item.trim())
    .filter(Boolean)
    .forEach((line) => {
      if (isEvidenceImage(line)) {
        images.push(toStaticUrl(line))
      } else {
        texts.push(line)
      }
    })
  return { texts, images }
}

const refundEvidenceTexts = computed(() => parseEvidenceLines(refundPacketValue('buyerEvidence')).texts)
const refundEvidenceImages = computed(() => parseEvidenceLines(refundPacketValue('buyerEvidence')).images)

const attachmentTexts = (raw) => parseEvidenceLines(raw).texts
const attachmentImages = (raw) => parseEvidenceLines(raw).images

const goBack = () => {
  router.push('/shopping')
}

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

const viewActions = async (rowOrId) => {
  const caseId = typeof rowOrId === 'object' ? rowOrId.id : rowOrId
  const [actionsRes, detailRes] = await Promise.all([
    listCaseActionsApi(caseId),
    getCaseFullDetailApi(caseId)
  ])
  if (actionsRes.code !== 200) return ElMessage.error(actionsRes.message || '获取时间线失败')
  if (detailRes.code !== 200) return ElMessage.error(detailRes.message || '获取工单详情失败')
  actions.value = actionsRes.data || []
  disputeDetail.value = detailRes.data?.dispute || null
  refundDetail.value = detailRes.data?.orderRefund || null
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

const openClose = (id) => {
  currentCaseId.value = id
  closeForm.resolution = ''
  closeDialog.value = true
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

const submitClose = async () => {
  if (!closeForm.resolution.trim()) return ElMessage.warning('请填写处理说明')
  closeLoading.value = true
  try {
    const res = await closeCaseApi(currentCaseId.value, { resolution: closeForm.resolution })
    if (res.code === 200) {
      ElMessage.success('工单已关闭')
      closeDialog.value = false
      fetchCases()
    } else {
      ElMessage.error(res.message || '关闭失败')
    }
  } finally {
    closeLoading.value = false
  }
}

onMounted(fetchCases)
</script>

<style scoped>
.admin-case-page { max-width: 1320px; margin: 20px auto; padding: 0 12px; }
.header-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.header-left { display: flex; align-items: center; gap: 12px; }
.actions { display: flex; gap: 10px; align-items: center; }
.evidence-block { padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; white-space: pre-wrap; }
.attachment-block { margin-top: 6px; padding: 8px 10px; background: #f8fafc; border: 1px dashed #e2e8f0; border-radius: 6px; white-space: pre-wrap; }
</style>
