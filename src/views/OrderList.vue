<template>
  <div class="order-list-container">
    <el-card shadow="never" class="main-card">
      <template #header>
        <div class="card-header">
          <div style="display: flex; align-items: center;">
            <el-button 
              :icon="ArrowLeft" 
              circle 
              @click="goBackToMall" 
              style="margin-right: 15px;" 
              title="返回商城主页"
            />
            <span class="header-title">我的订单中心</span>
          </div>

          <el-radio-group v-model="activeTab" size="large" @change="handleTabChange">
            <el-radio-button label="purchases">
              <el-badge :value="purchaseTabCount" :max="99" :hidden="purchaseTabCount === 0" class="tab-badge">
                我买到的
              </el-badge>
            </el-radio-button>
            <el-radio-button label="sales">
              <el-badge :value="salesTabCount" :max="99" :hidden="salesTabCount === 0" class="tab-badge">
                我卖出的
              </el-badge>
            </el-radio-button>
          </el-radio-group>
        </div>
      </template>

      <div v-loading="loading">
        <div v-if="orderList.length > 0">
          <div v-for="order in orderList" :key="order.id" class="order-item-card" :class="{ 'order-urgent': isUrgent(order.status) }">
            <div class="order-header">
              <span class="order-no">订单号：{{ order.orderNo }}</span>
              <el-tag :type="getStatusType(order.status)" size="small">
                {{ getStatusName(order.status) }}
              </el-tag>
            </div>

            <div class="order-content">
              <el-image 
                class="goods-img" 
                :src="getCover(order.goodsImages)" 
                fit="cover" 
              />
              
              <div class="goods-info">
                <div class="goods-title">{{ order.goodsTitle }}</div>
                <div class="order-meta">
                  交易方式：<el-tag size="small" type="info" effect="plain">{{ order.deliveryMethod }}</el-tag>
                </div>
                <div class="order-time">下单时间：{{ formatTime(order.createTime) }}</div>
                <div v-if="order.cancelReasonDesc" class="order-time">关闭原因：{{ order.cancelReasonDesc }}</div>
                <div v-if="order.refundStage > 0" class="order-time">退款阶段：{{ getRefundStageName(order.refundStage) }}</div>
                <div v-if="order.deliveryMethod === '校园面交' && order.meetupAddress" class="order-time">面交地址：{{ order.meetupAddress }}</div>
                <div v-if="order.deliveryMethod === '校园面交' && order.meetupPhone" class="order-time">确认手机：{{ order.meetupPhone }}</div>
                <div
                  v-if="activeTab === 'purchases' && order.deliveryMethod === '校园面交' && order.status === 2 && order.handoffConfirmTime"
                  class="order-time"
                >
                  自动确认剩余：{{ formatMeetupAutoConfirmLeft(order) }}
                </div>
                <div
                  v-if="activeTab === 'purchases' && order.deliveryMethod === '校园面交' && order.status === 2 && order.handoffConfirmTime"
                  class="order-time"
                >
                  卖家已确认面交，3天内未确认将自动确认收货
                </div>
                <div v-if="order.deliveryMethod === '邮寄' && order.trackingNo" class="order-time">物流单号：{{ order.trackingNo }}</div>
              </div>

              <div class="order-price">
                <div class="price-label">{{ activeTab === 'purchases' ? '实付款' : '预计收入' }}</div>
                <div class="price-value">¥ {{ activeTab === 'purchases' ? order.orderPrice : order.sellerIncome }}</div>
              </div>

              <div class="order-ops">
                <template v-if="activeTab === 'purchases'">
                  <el-button v-if="order.status === 0" type="primary" size="small" class="order-action-btn" @click="handlePay(order)">去支付</el-button>
                  <el-button v-if="order.status === 0" type="info" size="small" plain class="order-action-btn" @click="handleCancel(order)">取消订单</el-button>
                  <el-button
                    v-if="order.status === 2 && (order.deliveryMethod !== '校园面交' || order.handoffConfirmTime)"
                    type="success"
                    size="small"
                    class="order-action-btn"
                    @click="handleConfirm(order.id)"
                  >确认收货</el-button>

                  <el-button
                    v-if="(order.status === 1 || order.status === 2) && order.refundStage !== 7"
                    type="danger"
                    size="small"
                    plain
                    class="order-action-btn"
                    @click="handleApplyRefund(order)"
                  >
                    申请退款
                  </el-button>
                  <el-button
                    v-if="order.status === 2 && order.refundStage === 7"
                    type="danger"
                    size="small"
                    plain
                    class="order-action-btn"
                    @click="handleApplyRefund(order)"
                  >
                    重新申请退款
                  </el-button>
                  <el-button v-if="order.status === 6" type="info" size="small" disabled class="order-action-btn">退款处理中...</el-button>
                  <el-button
                    v-if="order.refundStage === 3"
                    type="warning"
                    size="small"
                    plain
                    class="order-action-btn"
                    @click="handleSubmitReturnTracking(order)"
                  >提交回寄单号</el-button>
                  <el-button
                    v-if="order.status === 2 && order.refundStage === 7"
                    type="warning"
                    size="small"
                    plain
                    class="order-action-btn"
                    @click="handleEscalateAfterReject(order)"
                  >申请客服介入</el-button>
                  <el-button
                    v-if="order.status === 3"
                    type="warning"
                    size="small"
                    plain
                    class="order-action-btn"
                    :disabled="reviewedOrders.has(order.id)"
                    @click="openReviewDialog(order.id)"
                  >{{ reviewedOrders.has(order.id) ? '已评价' : '去评价' }}</el-button>
                  <el-button
                    v-if="order.deliveryMethod === '邮寄' && order.trackingNo"
                    type="primary"
                    size="small"
                    plain
                    class="order-action-btn"
                    @click="handleViewLogistics(order)"
                  >查看物流</el-button>
                </template>

                <template v-else>
                  <el-button v-if="order.status === 1" type="warning" size="small" class="order-action-btn" @click="handleShip(order)">确认发货</el-button>

                  <template v-if="order.status === 6">
                  <el-button
                    v-if="order.status === 6"
                    type="info"
                    size="small"
                    plain
                    class="order-action-btn"
                    @click="openRefundInfo(order)"
                  >查看退款信息</el-button>
                  <el-button type="success" size="small" class="order-action-btn" @click="handleApproveRefund(order)">同意退款</el-button>
                  <el-button type="danger" size="small" class="order-action-btn" @click="handleRejectRefund(order.id)">拒绝退款</el-button>
                    <el-button
                      v-if="order.refundStage === 4"
                      type="primary"
                      size="small"
                      plain
                      class="order-action-btn"
                      @click="handleConfirmReturn(order)"
                    >确认收货并退款</el-button>
                  </template>
                  <el-button
                    v-if="order.deliveryMethod === '邮寄' && order.trackingNo"
                    type="primary"
                    size="small"
                    plain
                    class="order-action-btn"
                    @click="handleViewLogistics(order)"
                  >查看物流</el-button>
                </template>
                
                <el-button size="small" plain class="order-action-btn" @click="goToDetail(order.goodsId)">商品详情</el-button>
              </div>
            </div>
          </div>
        </div>
        <el-empty v-else :description="activeTab === 'purchases' ? '还没有买过东西哦' : '还没有卖出过宝贝哦'" />
      </div>
    </el-card>

    <el-dialog v-model="shipDialog.visible" title="确认发货" width="520px">
      <el-form :model="shipDialog.form" label-width="92px">
        <el-form-item label="快递公司">
          <el-select v-model="shipDialog.form.carrierCode" placeholder="请选择快递公司" style="width:100%;">
            <el-option v-for="item in carrierOptions" :key="item.code" :label="`${item.name} (${item.code})`" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="物流单号">
          <el-input v-model="shipDialog.form.trackingNo" maxlength="64" placeholder="请输入物流单号" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="shipDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="shipDialog.submitting" @click="submitMailShipment">确认发货</el-button>
      </template>
    </el-dialog>

    <!-- 物流轨迹弹窗 -->
    <el-dialog v-model="logisticsDialog.visible" title="物流轨迹" width="520px">
      <div v-if="logisticsDialog.loading" style="padding: 20px 0; text-align: center;">加载中...</div>
      <el-timeline v-else>
        <el-timeline-item
          v-for="(trace, idx) in logisticsDialog.traces"
          :key="idx"
          :timestamp="formatTime(trace.traceTime || trace.createTime)"
          placement="top"
        >
          {{ trace.traceStatus }}
        </el-timeline-item>
      </el-timeline>
      <el-empty v-if="!logisticsDialog.loading && logisticsDialog.traces.length === 0" description="暂无物流轨迹" />
    </el-dialog>

    <el-dialog v-model="refundDialog.visible" title="申请退款" width="560px">
      <el-form :model="refundDialog.form" :rules="refundRules" ref="refundFormRef" label-width="96px">
        <el-form-item label="退款类型" prop="refundType">
          <el-radio-group v-model="refundDialog.form.refundType">
            <el-radio :value="1">仅退款</el-radio>
            <el-radio :value="2" :disabled="refundDialog.currentOrder?.status === 1 || refundDialog.currentOrder?.deliveryMethod === '校园面交'">退货退款</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="退款金额" prop="amountMode">
          <el-radio-group v-model="refundDialog.form.amountMode">
            <el-radio value="full">全额退款</el-radio>
            <el-radio value="partial">部分退款</el-radio>
          </el-radio-group>
          <el-input-number
            v-if="refundDialog.form.amountMode === 'partial'"
            v-model="refundDialog.form.partialAmount"
            :min="0.01"
            :max="Number(refundDialog.currentOrder?.orderPrice || 0)"
            :precision="2"
            style="margin-top:10px;width:100%;"
          />
        </el-form-item>
        <el-form-item label="退款原因" prop="reasonCode">
          <el-select v-model="refundDialog.form.reasonCode" placeholder="请选择退款原因" style="width:100%;">
            <el-option v-for="option in refundReasonOptions" :key="option.value" :label="option.label" :value="option.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="详细说明" prop="reasonDetail">
          <el-input
            v-model="refundDialog.form.reasonDetail"
            type="textarea"
            :rows="4"
            maxlength="300"
            show-word-limit
            placeholder="请描述退款诉求与问题详情，平台将据此审核"
          />
        </el-form-item>
        <el-form-item label="补充凭证">
          <el-input
            v-model="refundDialog.form.buyerEvidence"
            type="textarea"
            :rows="2"
            maxlength="1000"
            show-word-limit
            placeholder="可填写图片说明、聊天记录摘要、物流描述等（选填）"
          />
        </el-form-item>
        <el-form-item label="证据图片">
          <el-upload
            v-model:file-list="refundDialog.evidenceFileList"
            action="/api/upload"
            list-type="picture-card"
            :limit="6"
            :accept="'image/*'"
            :before-upload="beforeRefundEvidenceUpload"
            :on-success="handleRefundEvidenceUploadSuccess"
            :on-remove="handleRefundEvidenceRemove"
            :on-exceed="handleRefundEvidenceExceed"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
          <div class="upload-tip">可上传最多 6 张图片，用于退款举证</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="refundDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="refundDialog.submitting" @click="submitRefundApply">提交申请</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="refundInfoDialog.visible" title="退款申请详情" width="720px">
      <el-descriptions v-if="refundInfoDialog.order" :column="2" border>
        <el-descriptions-item label="退款类型">{{ getRefundTypeName(refundInfoDialog.order.refundType) }}</el-descriptions-item>
        <el-descriptions-item label="申请金额">¥ {{ refundInfoDialog.order.refundRequestedAmount || '-' }}</el-descriptions-item>
        <el-descriptions-item label="批准金额">¥ {{ refundInfoDialog.order.refundApprovedAmount || '-' }}</el-descriptions-item>
        <el-descriptions-item label="退款阶段">{{ getRefundStageName(refundInfoDialog.order.refundStage) }}</el-descriptions-item>
        <el-descriptions-item label="退款原因">{{ refundInfoDialog.order.refundReason || '-' }}</el-descriptions-item>
        <el-descriptions-item label="原因编码">{{ refundInfoDialog.order.refundReasonCode || '-' }}</el-descriptions-item>
      </el-descriptions>
      <el-divider content-position="left">退款申请包</el-divider>
      <div v-if="refundInfoDialog.packet" class="refund-packet">
        <div><b>详细说明：</b>{{ refundInfoDialog.packet.reasonDetail || refundInfoDialog.packet.raw || '-' }}</div>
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
      <template #footer>
        <el-button @click="refundInfoDialog.visible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 评价弹窗 -->
    <el-dialog v-model="reviewDialog.visible" title="交易评价" width="450px">
      <div style="margin-bottom: 16px;">
        <div style="margin-bottom: 8px; font-weight: bold;">评分：</div>
        <el-rate v-model="reviewDialog.score" :colors="['#ff9900', '#ff9900', '#ff5000']" />
      </div>
      <el-input
        v-model="reviewDialog.content"
        type="textarea"
        :rows="4"
        placeholder="分享一下你的交易体验吧（选填）"
        maxlength="200"
        show-word-limit
      />
      <template #footer>
        <el-button @click="reviewDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="submitReview" :loading="reviewDialog.submitting">提交评价</el-button>
      </template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, reactive, onMounted, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/store/user'
import { ArrowLeft, Plus } from '@element-plus/icons-vue'
import request from '@/utils/request'
import { toStaticUrl } from '@/utils/url'
import {
  payOrderApi,
  shipOrderApi,
  receiveOrderApi,
  applyRefundApi,
  approveRefundApi,
  rejectRefundApi,
  submitReturnTrackingApi,
  confirmReturnApi,
  cancelOrderApi,
  getOrderLogisticsApi,
  getCarrierDictApi
} from '@/api/order'
import { escalateAfterRejectApi } from '@/api/dispute'

const router = useRouter()
const userStore = useUserStore()

const activeTab = ref('purchases')
const loading = ref(false)
const orderList = ref([])
const purchaseTabCount = ref(0)
const salesTabCount = ref(0)

// 已评价的订单 ID 集合（防止重复评价）
const reviewedOrders = ref(new Set())

const nowTick = ref(Date.now())
let autoConfirmTimer = null

// 评价弹窗状态
const reviewDialog = reactive({
  visible: false,
  orderId: null,
  score: 5,
  content: '',
  submitting: false
})

const refundInfoDialog = reactive({
  visible: false,
  order: null,
  packet: null
})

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

const refundEvidenceTexts = computed(() => parseEvidenceLines(refundInfoDialog.packet?.buyerEvidence).texts)
const refundEvidenceImages = computed(() => parseEvidenceLines(refundInfoDialog.packet?.buyerEvidence).images)

const getRefundTypeName = (type) => ({
  1: '仅退款',
  2: '退货退款',
  3: '部分退款'
}[type] || '未知')

const openRefundInfo = (order) => {
  refundInfoDialog.order = order
  try {
    refundInfoDialog.packet = order.refundApplyPacket ? JSON.parse(order.refundApplyPacket) : null
  } catch (e) {
    refundInfoDialog.packet = { raw: order.refundApplyPacket }
  }
  refundInfoDialog.visible = true
}

const refundFormRef = ref(null)
const refundReasonOptions = [
  { label: '商品与描述不符', value: 'NOT_AS_DESCRIBED' },
  { label: '商品存在质量问题', value: 'QUALITY_ISSUE' },
  { label: '卖家超时未发货', value: 'SELLER_LATE_SHIP' },
  { label: '物流异常/丢件', value: 'LOGISTICS_EXCEPTION' },
  { label: '不想要了', value: 'NO_LONGER_NEEDED' },
  { label: '其他', value: 'OTHER' }
]
const refundDialog = reactive({
  visible: false,
  submitting: false,
  currentOrder: null,
  form: {
    refundType: 1,
    amountMode: 'full',
    partialAmount: null,
    reasonCode: '',
    reasonDetail: '',
    buyerEvidence: ''
  },
  evidenceFileList: [],
  evidenceUrls: []
})
const refundRules = {
  refundType: [{ required: true, message: '请选择退款类型', trigger: 'change' }],
  amountMode: [{ required: true, message: '请选择退款金额方式', trigger: 'change' }],
  reasonCode: [{ required: true, message: '请选择退款原因', trigger: 'change' }],
  reasonDetail: [{ required: true, message: '请填写详细说明', trigger: 'blur' }]
}

const resetRefundEvidence = () => {
  refundDialog.evidenceFileList = []
  refundDialog.evidenceUrls = []
}

const beforeRefundEvidenceUpload = (file) => {
  const isImage = file.type?.startsWith('image/')
  if (!isImage) {
    ElMessage.error('只能上传图片文件')
    return false
  }
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.error('图片大小不能超过 10MB')
    return false
  }
  return true
}

const handleRefundEvidenceUploadSuccess = (response, file) => {
  const url = response?.url || file?.response?.url
  if (!url) {
    ElMessage.error('图片上传失败')
    return
  }
  file.url = url
  if (!refundDialog.evidenceUrls.includes(url)) {
    refundDialog.evidenceUrls.push(url)
  }
}

const handleRefundEvidenceRemove = (file) => {
  const url = file.url || file.response?.url
  refundDialog.evidenceUrls = refundDialog.evidenceUrls.filter(item => item !== url)
}

const handleRefundEvidenceExceed = () => {
  ElMessage.warning('最多上传 6 张图片')
}

const carrierOptions = ref([])
const shipDialog = reactive({
  visible: false,
  submitting: false,
  orderId: null,
  form: {
    carrierCode: '',
    trackingNo: ''
  }
})
const logisticsDialog = reactive({
  visible: false,
  loading: false,
  traces: []
})

// 状态名称映射 (新增退款状态)
const getStatusName = (status) => {
  const map = { 0: '待支付', 1: '待发货', 2: '待收货', 3: '交易成功', 4: '已取消', 5: '已退款', 6: '退款申请中' }
  return map[status] || '未知状态'
}

// 状态标签颜色
const getStatusType = (status) => {
  const map = { 0: 'warning', 1: 'primary', 2: 'success', 3: 'info', 4: 'info', 5: 'info', 6: 'danger' }
  return map[status] || 'info'
}

const getRefundStageName = (stage) => {
  const map = {
    0: '无退款',
    1: '买家申请中',
    2: '卖家处理中',
    3: '待买家回寄',
    4: '待卖家确认收货',
    5: '客服/平台处理中',
    6: '退款完成',
    7: '退款被拒绝'
  }
  return map[stage] || '未知阶段'
}

const getPendingOrderCount = (orders, tab) => {
  const urgentStatuses = tab === 'purchases' ? [0, 2, 6] : [1, 6]
  return Array.isArray(orders)
    ? orders.filter(order => urgentStatuses.includes(order.status)).length
    : 0
}

// 返回主页
const goBackToMall = () => {
  router.push('/shopping')
}

const isUrgent = (status) => {
  const urgentStatuses = activeTab.value === 'purchases' ? [0, 2, 6] : [1, 6]
  return urgentStatuses.includes(status)
}

// 获取订单列表
const fetchOrders = async () => {
  loading.value = true
  const apiMap = { purchases: '/api/order/my/purchases', sales: '/api/order/my/sales' }

  try {
    const res = await request.get(apiMap[activeTab.value])
    const json = res.data
    if (json.code === 200) {
      // 按紧急程度排序：需要处理的订单排最前面
      const urgentStatuses = activeTab.value === 'purchases'
        ? [0, 2, 6]   // 买家：待支付、待收货、退款处理中
        : [1, 6]       // 卖家：待发货、退款申请中
      const sorted = [...json.data].sort((a, b) => {
        const aUrgent = urgentStatuses.includes(a.status) ? 0 : 1
        const bUrgent = urgentStatuses.includes(b.status) ? 0 : 1
        return aUrgent - bUrgent
      })
      orderList.value = sorted
      await fetchTabCounts()
      // 买家视角：检查 status=3 的订单是否已评价
      if (activeTab.value === 'purchases') {
        const completedIds = json.data.filter(o => o.status === 3).map(o => o.id)
        await checkReviewedBatch(completedIds)
      }
    } else {
      ElMessage.error(json.message)
    }
  } catch (err) {
    ElMessage.error('获取订单失败')
  } finally {
    loading.value = false
  }
}

const fetchTabCounts = async () => {
  try {
    const [purchasesRes, salesRes] = await Promise.all([
      request.get('/api/order/my/purchases'),
      request.get('/api/order/my/sales')
    ])
    const purchasesJson = purchasesRes.data
    const salesJson = salesRes.data
    purchaseTabCount.value = purchasesJson.code === 200 ? getPendingOrderCount(purchasesJson.data, 'purchases') : 0
    salesTabCount.value = salesJson.code === 200 ? getPendingOrderCount(salesJson.data, 'sales') : 0
  } catch (e) {
    purchaseTabCount.value = 0
    salesTabCount.value = 0
  }
}

// 批量检查哪些订单已评价
const checkReviewedBatch = async (orderIds) => {
  if (!orderIds.length) return
  const results = await Promise.allSettled(
    orderIds.map(id => request.get(`/api/review/check/${id}`))
  )
  const newSet = new Set()
  results.forEach((r, idx) => {
    if (r.status === 'fulfilled' && r.value.data?.reviewed) {
      newSet.add(orderIds[idx])
    }
  })
  reviewedOrders.value = newSet
}

const handleTabChange = () => fetchOrders()

const loadCarrierOptions = async () => {
  try {
    const res = await getCarrierDictApi()
    carrierOptions.value = res.code === 200 && Array.isArray(res.data) ? res.data : []
  } catch (e) {
    carrierOptions.value = []
  }
}


const getCover = (imgs) => {
  if (!imgs) return '/uploads/default-placeholder.png'
  return toStaticUrl(imgs.split(',')[0])
}

const formatTime = (time) => time ? time.replace('T', ' ').slice(0, 16) : ''
const goToDetail = (id) => router.push(`/goods/${id}`)

const AUTO_CONFIRM_MS = 3 * 24 * 60 * 60 * 1000

const formatMeetupAutoConfirmLeft = (order) => {
  const handoff = order?.handoffConfirmTime
  if (!handoff) return '-'
  const start = new Date(handoff).getTime()
  if (Number.isNaN(start)) return '-'
  const remain = start + AUTO_CONFIRM_MS - nowTick.value
  if (remain <= 0) return '已到期，等待系统自动确认'
  const totalSeconds = Math.floor(remain / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  if (days > 0) return `${days}天${hours}小时`
  if (hours > 0) return `${hours}小时${minutes}分钟`
  return `${minutes}分钟`
}

// ==================== 核心操作逻辑 ====================

// 通用的状态更新函数
// 1. 去支付 (双渠道选择)
const handlePay = (order) => {
  ElMessageBox.confirm(
    `订单金额：<span style="color:#ff5000;font-size:20px;font-weight:bold;">¥${order.orderPrice}</span><br/>请选择您的支付方式：`,
    '收银台',
    {
      dangerouslyUseHTMLString: true,
      distinguishCancelAndClose: true,
      confirmButtonText: '微信/支付宝',
      cancelButtonText: '平台余额支付',
      type: 'success',
      center: true
    }
  ).then(() => {
    executePay(order.id, 'WECHAT')
  }).catch((action) => {
    if (action === 'cancel') {
      executePay(order.id, 'BALANCE')
    }
  })
}

const handleCancel = (order) => {
  ElMessageBox.prompt('请输入取消原因', '取消订单', {
    inputPlaceholder: '例如：不想买了/地址填错',
    confirmButtonText: '确认取消',
    cancelButtonText: '关闭'
  }).then(async ({ value }) => {
    try {
      const res = await cancelOrderApi(order.id, { reason: value || '买家主动取消' })
      if (res.code === 200) {
        ElMessage.success('订单已取消')
        fetchOrders()
      } else {
        ElMessage.error(res.message || '取消失败')
      }
    } catch (e) {
      ElMessage.error('取消订单失败')
    }
  }).catch(() => {})
}

// 真实执行支付的请求
const executePay = async (orderId, method) => {
  try {
    const json = await payOrderApi(orderId, method)
    if (json.code === 200) {
      ElMessage.success(method === 'BALANCE' ? '余额支付成功！' : '模拟支付成功！')
      fetchOrders()
    } else {
      ElMessage.error(json.message)
    }
  } catch (err) {
    ElMessage.error('支付请求失败')
  }
}

const openMailShipDialog = (order) => {
  const defaultCarrier = carrierOptions.value[0]?.code || ''
  shipDialog.orderId = order.id
  shipDialog.form.carrierCode = defaultCarrier
  shipDialog.form.trackingNo = ''
  shipDialog.visible = true
}

const submitMailShipment = async () => {
  if (!shipDialog.orderId) {
    ElMessage.warning('订单信息无效')
    return
  }
  const carrierCode = String(shipDialog.form.carrierCode || '').trim().toUpperCase()
  const trackingNo = String(shipDialog.form.trackingNo || '').trim()
  if (!carrierCode) {
    ElMessage.warning('请选择快递公司')
    return
  }
  if (!carrierOptions.value.some(item => item.code === carrierCode)) {
    ElMessage.warning('快递公司无效')
    return
  }
  if (!trackingNo) {
    ElMessage.warning('运单号不能为空')
    return
  }

  shipDialog.submitting = true
  try {
    const json = await shipOrderApi(shipDialog.orderId, { carrierCode, trackingNo })
    if (json.code === 200) {
      ElMessage.success('已确认发货')
      shipDialog.visible = false
      fetchOrders()
    } else {
      ElMessage.error(json.message || '发货失败')
    }
  } catch (e) {
    ElMessage.error('发货失败')
  } finally {
    shipDialog.submitting = false
  }
}

// 2. 确认发货 (卖家)
const handleShip = async (order) => {
  if (order.deliveryMethod === '校园面交') {
    const addressText = order.meetupAddress || '未填写'
    try {
      const { value } = await ElMessageBox.prompt(
        `买家面交地址：${addressText}\n请输入买家手机号后4位确认交货`,
        '校园面交确认',
        {
          inputPlaceholder: '例如：1234',
          confirmButtonText: '确认交货',
          cancelButtonText: '取消'
        }
      )
      const suffix = String(value || '').trim()
      if (!/^\d{4}$/.test(suffix)) {
        ElMessage.warning('请输入4位数字后缀')
        return
      }
      const json = await shipOrderApi(order.id, { buyerPhoneSuffix: suffix })
      if (json.code === 200) {
        ElMessage.success('已确认面交')
        fetchOrders()
      } else {
        ElMessage.error(json.message || '确认失败')
      }
    } catch (e) {
    }
    return
  }

  if (!carrierOptions.value.length) {
    await loadCarrierOptions()
  }
  if (!carrierOptions.value.length) {
    ElMessage.error('快递公司列表加载失败')
    return
  }

  openMailShipDialog(order)
}

// 3. 确认收货 (买家)
const handleConfirm = async (orderId) => {
  try {
    const json = await receiveOrderApi(orderId)
    if (json.code === 200) {
      ElMessage.success('交易完成，感谢评价！')
      fetchOrders()
    } else {
      ElMessage.error(json.message || '确认收货失败')
    }
  } catch (e) {
    ElMessage.error('确认收货失败')
  }
}

// 4. 申请退款 (买家)
const handleApplyRefund = (order) => {
  if (order.status === 2 && order.refundStage === 7) {
    ElMessage.warning('卖家已拒绝退款，请申请客服介入')
    handleEscalateAfterReject(order)
    return
  }
  refundDialog.currentOrder = order
  refundDialog.form.refundType = order.status === 1 || order.deliveryMethod === '校园面交' ? 1 : 2
  refundDialog.form.amountMode = 'full'
  refundDialog.form.partialAmount = null
  refundDialog.form.reasonCode = ''
  refundDialog.form.reasonDetail = ''
  refundDialog.form.buyerEvidence = ''
  resetRefundEvidence()
  refundDialog.visible = true
}

const submitRefundApply = async () => {
  if (!refundFormRef.value || !refundDialog.currentOrder) return
  await refundFormRef.value.validate(async (valid) => {
    if (!valid) return

    const currentOrder = refundDialog.currentOrder
    const requestedAmount = refundDialog.form.amountMode === 'full'
      ? Number(currentOrder.orderPrice)
      : Number(refundDialog.form.partialAmount)

    if (Number.isNaN(requestedAmount) || requestedAmount <= 0) {
      ElMessage.warning('请输入有效退款金额')
      return
    }

    const selectedReason = refundReasonOptions.find(item => item.value === refundDialog.form.reasonCode)
    const reasonLabel = selectedReason?.label || '其他'
    const reason = `${reasonLabel}：${refundDialog.form.reasonDetail}`
    const evidenceText = refundDialog.form.buyerEvidence.trim()
    const evidenceUrlsText = refundDialog.evidenceUrls.join('\n')
    const buyerEvidence = [evidenceText, evidenceUrlsText].filter(Boolean).join('\n') || `订单号:${currentOrder.orderNo}`

    refundDialog.submitting = true
    try {
      const json = await applyRefundApi(currentOrder.id, {
        refundType: refundDialog.form.refundType,
        requestedAmount,
        reason,
        reasonCode: refundDialog.form.reasonCode,
        reasonDetail: refundDialog.form.reasonDetail,
        buyerEvidence
      })
      if (json.code === 200) {
        ElMessage.success('退款申请已提交')
        refundDialog.visible = false
        fetchOrders()
      } else if (String(json.message || '').includes('请申请客服介入')) {
        refundDialog.visible = false
        ElMessage.warning(json.message)
        handleEscalateAfterReject(currentOrder)
      } else {
        ElMessage.error(json.message || '退款申请失败')
      }
    } catch (e) {
      ElMessage.error('退款申请失败')
    } finally {
      refundDialog.submitting = false
    }
  })
}

// 5. 同意退款 (卖家)
const handleApproveRefund = (order) => {
  ElMessageBox.prompt('请输入同意退款金额', '同意退款', {
    inputPlaceholder: `例如：${order.refundRequestedAmount || order.orderPrice}`,
    confirmButtonText: '确认同意',
    cancelButtonText: '取消'
  }).then(async ({ value }) => {
    const approvedAmount = Number(value)
    if (Number.isNaN(approvedAmount) || approvedAmount <= 0) {
      ElMessage.warning('请输入有效退款金额')
      return
    }
    try {
      const json = await approveRefundApi(order.id, { approvedAmount })
      if (json.code === 200) {
        ElMessage.success('已同意退款')
        fetchOrders()
      } else {
        ElMessage.error(json.message || '同意退款失败')
      }
    } catch (e) {
      ElMessage.error('同意退款失败')
    }
  }).catch(() => {})
}

// 6. 拒绝退款 (卖家)
const handleRejectRefund = async (orderId) => {
  try {
    const json = await rejectRefundApi(orderId)
    if (json.code === 200) {
      ElMessage.success('已拒绝买家的退款申请')
      fetchOrders()
    } else {
      ElMessage.error(json.message || '拒绝退款失败')
    }
  } catch (e) {
    ElMessage.error('拒绝退款失败')
  }
}

const handleSubmitReturnTracking = (order) => {
  ElMessageBox.prompt('请输入买家回寄物流单号', '提交回寄单号', {
    inputPlaceholder: '例如：YT1234567890'
  }).then(async ({ value }) => {
    if (!value) {
      ElMessage.warning('回寄单号不能为空')
      return
    }
    try {
      const json = await submitReturnTrackingApi(order.id, { returnTrackingNo: value.trim() })
      if (json.code === 200) {
        ElMessage.success('回寄单号已提交')
        fetchOrders()
      } else {
        ElMessage.error(json.message || '提交失败')
      }
    } catch (e) {
      ElMessage.error('提交回寄单号失败')
    }
  }).catch(() => {})
}

const handleConfirmReturn = (order) => {
  ElMessageBox.prompt('请输入确认退款金额', '确认收货并退款', {
    inputPlaceholder: `例如：${order.refundRequestedAmount || order.orderPrice}`
  }).then(async ({ value }) => {
    const approvedAmount = Number(value)
    if (Number.isNaN(approvedAmount) || approvedAmount <= 0) {
      ElMessage.warning('请输入有效退款金额')
      return
    }
    try {
      const json = await confirmReturnApi(order.id, { approvedAmount })
      if (json.code === 200) {
        ElMessage.success('已确认收货并退款')
        fetchOrders()
      } else {
        ElMessage.error(json.message || '操作失败')
      }
    } catch (e) {
      ElMessage.error('确认收货并退款失败')
    }
  }).catch(() => {})
}

const handleViewLogistics = async (order) => {
  logisticsDialog.visible = true
  logisticsDialog.loading = true
  logisticsDialog.traces = []
  try {
    const json = await getOrderLogisticsApi(order.id)
    if (json.code === 200) {
      const traces = json.data?.traces
      logisticsDialog.traces = Array.isArray(traces) ? traces : []
    } else {
      ElMessage.error(json.message || '获取物流轨迹失败')
    }
  } catch (e) {
    ElMessage.error('获取物流轨迹失败')
  } finally {
    logisticsDialog.loading = false
  }
}
const handleEscalateAfterReject = (order) => {
  ElMessageBox.confirm('卖家已拒绝退款申请，提交后将进入客服介入处理。确认继续吗？', '申请客服介入', { type: 'warning' }).then(async () => {
    try {
      const res = await escalateAfterRejectApi({
        orderId: order.id,
        reason: '卖家拒绝退款后申请客服介入',
        buyerEvidence: `订单号:${order.orderNo}`,
        priority: 2
      })
      if (res.code === 200) {
        ElMessage.success('已提交客服介入，平台将尽快处理')
        fetchOrders()
      } else {
        ElMessage.error(res.message || '提交失败')
      }
    } catch (e) {
      ElMessage.error('提交客服介入失败')
    }
  }).catch(() => {})
}

// 7. 交易评价
const openReviewDialog = (orderId) => {
  reviewDialog.orderId = orderId
  reviewDialog.score = 5
  reviewDialog.content = ''
  reviewDialog.visible = true
}

const submitReview = async () => {
  if (!reviewDialog.score) {
    ElMessage.warning('请选择评分')
    return
  }
  reviewDialog.submitting = true
  try {
    const res = await request.post('/api/review/submit', {
      orderId: reviewDialog.orderId,
      score: reviewDialog.score,
      content: reviewDialog.content
    })
    const json = res.data
    if (json.code === 200) {
      ElMessage.success('评价成功！感谢您的反馈')
      reviewDialog.visible = false
      reviewedOrders.value = new Set([...reviewedOrders.value, reviewDialog.orderId])
    } else {
      ElMessage.error(json.message || '评价失败')
    }
  } catch (err) {
    ElMessage.error('评价请求失败')
  } finally {
    reviewDialog.submitting = false
  }
}

onMounted(() => {
  if (!userStore.token) {
    router.push('/login')
    return
  }
  fetchOrders()
  loadCarrierOptions()
  autoConfirmTimer = setInterval(() => {
    nowTick.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (autoConfirmTimer) {
    clearInterval(autoConfirmTimer)
    autoConfirmTimer = null
  }
})
</script>

<style scoped>
/* 样式保持你原来的不变，非常完美 */
.order-list-container { max-width: 1000px; margin: 20px auto; padding: 0 15px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.header-title { font-size: 20px; font-weight: bold; }
.order-item-card { border: 1px solid #ebeef5; border-radius: 8px; margin-bottom: 20px; overflow: hidden; }
.order-urgent { border-color: #ff9900; box-shadow: 0 0 0 2px rgba(255,153,0,0.15); }
.order-urgent .order-header { background-color: #fff8f0; }
.order-header { background-color: #f8f9fa; padding: 10px 20px; display: flex; justify-content: space-between; font-size: 13px; color: #666; }
.order-content { padding: 20px; display: flex; align-items: center; }
.goods-img { width: 80px; height: 80px; border-radius: 4px; margin-right: 20px; }
.goods-info { flex: 1; }
.goods-title { font-weight: bold; font-size: 16px; margin-bottom: 8px; }
.order-meta, .order-time { font-size: 12px; color: #999; margin-top: 4px; }
.order-price { width: 150px; text-align: center; border-left: 1px solid #eee; border-right: 1px solid #eee; }
.price-label { font-size: 12px; color: #999; }
.price-value { font-size: 18px; color: #ff5000; font-weight: bold; margin-top: 5px; }
.order-ops {
  width: 220px;
  padding-left: 20px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
  align-content: center;
  justify-items: stretch;
  box-sizing: border-box;
}
.order-ops .order-action-btn {
  width: 100%;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  font-size: 12px;
  box-sizing: border-box;
}
.order-ops .el-button + .el-button { margin-left: 0; }
.tab-badge { line-height: 1; }
.tab-badge :deep(.el-badge__content) { top: 2px; right: 0; }
.evidence-block { padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; white-space: pre-wrap; }
</style>