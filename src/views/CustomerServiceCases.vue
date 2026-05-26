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
          <div class="header-actions">
            <el-switch v-if="activeTab === 'dispute'" v-model="asSeller" active-text="卖家视角" inactive-text="买家视角" @change="fetchCases" />
            <el-button plain @click="goBack">返回商城首页</el-button>
          </div>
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
          <el-form-item label="上传图片">
            <el-upload
              v-model:file-list="requestForm.fileList"
              action="/api/upload"
              list-type="picture-card"
              :limit="4"
              :on-success="handleRequestAttachmentSuccess"
              :on-remove="removeRequestAttachment"
            >
              <span>上传图片</span>
            </el-upload>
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
            <el-button size="small" type="primary" plain @click="openActionDialog(row)">{{ row.status === 2 ? '去补证' : '补充说明' }}</el-button>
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
            <el-button size="small" type="primary" plain @click="openActionDialog(row)">{{ row.status === 2 ? '去补证' : '补充说明' }}</el-button>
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

      <div v-if="currentRefund" class="timeline-title">退款申请信息</div>
      <el-descriptions v-if="currentRefund" :column="2" border>
        <el-descriptions-item label="退款类型">{{ getRefundTypeName(currentRefund.refundType) }}</el-descriptions-item>
        <el-descriptions-item label="退款阶段">{{ currentRefund.refundStage ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="申请金额">¥ {{ currentRefund.refundRequestedAmount ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="批准金额">¥ {{ currentRefund.refundApprovedAmount ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="退款原因">{{ currentRefund.refundReason || '-' }}</el-descriptions-item>
        <el-descriptions-item label="原因编码">{{ currentRefund.refundReasonCode || '-' }}</el-descriptions-item>
      </el-descriptions>
      <div v-if="currentRefund" class="evidence-block" style="margin-top: 8px;">
        <div><b>详细说明：</b>{{ refundPacketValue('reasonDetail') || refundPacketValue('raw') || '-' }}</div>
        <div><b>补充凭证：</b></div>
        <div>{{ refundPacketValue('buyerEvidence') || '-' }}</div>
      </div>

      <div v-if="currentDispute" class="timeline-title">争议证据</div>
      <el-descriptions v-if="currentDispute" :column="1" border>
        <el-descriptions-item label="争议原因">{{ currentDispute.reason || '-' }}</el-descriptions-item>
        <el-descriptions-item label="买家证据">{{ normalizeEvidence(currentDispute.buyerEvidence) }}</el-descriptions-item>
        <el-descriptions-item label="卖家证据">{{ normalizeEvidence(currentDispute.sellerEvidence) }}</el-descriptions-item>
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

    <el-dialog v-model="actionVisible" width="520px" title="补充工单证据">
      <el-input v-model="actionForm.content" type="textarea" :rows="4" placeholder="请输入补充说明" />
      <el-upload
        v-model:file-list="actionForm.fileList"
        action="/api/upload"
        list-type="picture-card"
        :limit="4"
        :on-success="handleCaseAttachmentSuccess"
        :on-remove="removeCaseAttachment"
        style="margin-top: 16px;"
      >
        <span>上传附件</span>
      </el-upload>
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
import { listMyCasesApi, getCaseDetailApi, listCaseActionsApi, appendCaseActionApi, createUserRequestApi, getCaseFullDetailApi } from '@/api/customerService'
import { appendBuyerEvidenceApi, appendSellerEvidenceApi } from '@/api/dispute'
import { useRouter } from 'vue-router'
import { toStaticUrl } from '@/utils/url'

const loading = ref(false)
const submitLoading = ref(false)
const asSeller = ref(false)
const router = useRouter()
const cases = ref([])
const activeTab = ref('dispute')
const detailVisible = ref(false)
const actionVisible = ref(false)
const currentCase = ref(null)
const currentDispute = ref(null)
const currentRefund = ref(null)
const currentActionCaseId = ref(null)
const actions = ref([])
const actionForm = reactive({ content: '', attachments: '', fileList: [] })
const requestSubmitting = ref(false)
const requestForm = reactive({ category: '订单', title: '', orderId: '', detail: '', attachments: '', fileList: [] })
const requestCategories = ['订单', '退款/争议', '支付/余额', '面交/物流', '账号安全', '信用/举报', '其他']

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
  const packet = currentRefund.value?.refundApplyPacketObj || null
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

const attachmentTexts = (raw) => parseEvidenceLines(raw).texts
const attachmentImages = (raw) => parseEvidenceLines(raw).images

const goBack = () => {
  router.push('/shopping')
}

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
  const [detailRes, actionsRes, fullRes] = await Promise.all([
    getCaseDetailApi(id),
    listCaseActionsApi(id),
    getCaseFullDetailApi(id)
  ])
  if (detailRes.code !== 200) return ElMessage.error(detailRes.message || '获取详情失败')
  if (actionsRes.code !== 200) return ElMessage.error(actionsRes.message || '获取时间线失败')
  if (fullRes.code !== 200) return ElMessage.error(fullRes.message || '获取工单详情失败')
  currentCase.value = detailRes.data
  actions.value = actionsRes.data || []
  currentDispute.value = fullRes.data?.dispute || null
  currentRefund.value = fullRes.data?.orderRefund || null
  detailVisible.value = true
}

const openActionDialog = (row) => {
  currentActionCaseId.value = row.id
  currentCase.value = row
  actionForm.content = ''
  actionForm.attachments = ''
  actionForm.fileList = []
  actionVisible.value = true
}

const handleCaseAttachmentSuccess = (response, file) => {
  const url = response?.url || file?.response?.url
  if (!url) {
    ElMessage.error('附件上传失败')
    return
  }
  actionForm.attachments = [actionForm.attachments, url].filter(Boolean).join('\n')
}

const removeCaseAttachment = (file) => {
  const url = file.url || file.response?.url
  actionForm.attachments = String(actionForm.attachments || '')
    .split('\n')
    .filter(item => item && item !== url)
    .join('\n')
}

const handleRequestAttachmentSuccess = (response, file) => {
  const url = response?.url || file?.response?.url
  if (!url) {
    ElMessage.error('附件上传失败')
    return
  }
  requestForm.attachments = [requestForm.attachments, url].filter(Boolean).join('\n')
}

const removeRequestAttachment = (file) => {
  const url = file.url || file.response?.url
  requestForm.attachments = String(requestForm.attachments || '')
    .split('\n')
    .filter(item => item && item !== url)
    .join('\n')
}

const submitAction = async () => {
  if (!actionForm.content.trim() && !actionForm.attachments.trim()) return ElMessage.warning('请填写说明或上传附件')
  submitLoading.value = true
  try {
    const res = await appendCaseActionApi(currentActionCaseId.value, {
      actionType: 'EVIDENCE_ADDED',
      content: actionForm.content,
      attachments: actionForm.attachments
    })
    if (res.code === 200) {
      const disputeId = Number(currentCase.value?.disputeId || 0)
      if (disputeId > 0) {
        const evidencePayload = {
          disputeId,
          evidence: [actionForm.content.trim(), actionForm.attachments.trim()].filter(Boolean).join('\n')
        }
        const disputeRes = asSeller.value
          ? await appendSellerEvidenceApi(evidencePayload)
          : await appendBuyerEvidenceApi(evidencePayload)
        if (disputeRes.code !== 200) {
          ElMessage.error(disputeRes.message || '同步争议证据失败')
          return
        }
      }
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
      orderId: requestForm.orderId.trim(),
      attachments: requestForm.attachments
    })
    if (res.code === 200) {
      ElMessage.success('已提交人工请求')
      requestForm.title = ''
      requestForm.detail = ''
      requestForm.orderId = ''
      requestForm.attachments = ''
      requestForm.fileList = []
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
.header-actions { display: flex; align-items: center; gap: 10px; }
.request-form { margin-bottom: 18px; padding: 12px 16px; background: #f8fafc; border-radius: 10px; border: 1px solid #e2e8f0; }
.timeline-title { margin: 16px 0 8px; font-weight: 600; }
.evidence-block { padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; white-space: pre-wrap; }
.attachment-block { margin-top: 6px; padding: 8px 10px; background: #f8fafc; border: 1px dashed #e2e8f0; border-radius: 6px; white-space: pre-wrap; }
</style>
