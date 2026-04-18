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
            <el-radio-button label="purchases">我买到的</el-radio-button>
            <el-radio-button label="sales">我卖出的</el-radio-button>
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
              </div>

              <div class="order-price">
                <div class="price-label">{{ activeTab === 'purchases' ? '实付款' : '预计收入' }}</div>
                <div class="price-value">¥ {{ activeTab === 'purchases' ? order.orderPrice : order.sellerIncome }}</div>
              </div>

              <div class="order-ops">
                <template v-if="activeTab === 'purchases'">
                  <el-button v-if="order.status === 0" type="primary" @click="handlePay(order)">去支付</el-button>
                  <el-button v-if="order.status === 2" type="success" @click="handleConfirm(order.id)">确认收货</el-button>

                  <el-button
                    v-if="order.status === 1 || order.status === 2"
                    type="danger"
                    plain
                    @click="handleApplyRefund(order)"
                  >
                    申请退款
                  </el-button>
                  <el-button v-if="order.status === 6" type="info" disabled>退款处理中...</el-button>
                  <el-button
                    v-if="order.status === 2"
                    type="warning"
                    plain
                    @click="handleEscalateAfterReject(order)"
                  >申请客服介入</el-button>
                  <el-button
                    v-if="order.status === 3"
                    type="warning"
                    plain
                    :disabled="reviewedOrders.has(order.id)"
                    @click="openReviewDialog(order.id)"
                  >{{ reviewedOrders.has(order.id) ? '已评价' : '去评价' }}</el-button>
                </template>

                <template v-else>
                  <el-button v-if="order.status === 1" type="warning" @click="handleShip(order.id)">确认发货</el-button>
                  
                  <template v-if="order.status === 6">
                    <el-button type="success" @click="handleApproveRefund(order.id)">同意退款</el-button>
                    <el-button type="danger" @click="handleRejectRefund(order.id)">拒绝退款</el-button>
                  </template>
                </template>
                
                <el-button size="default" plain @click="goToDetail(order.goodsId)">商品详情</el-button>
              </div>
            </div>
          </div>
        </div>
        <el-empty v-else :description="activeTab === 'purchases' ? '还没有买过东西哦' : '还没有卖出过宝贝哦'" />
      </div>
    </el-card>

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
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/store/user'
import { ArrowLeft } from '@element-plus/icons-vue'
import request from '@/utils/request'
import { escalateAfterRejectApi } from '@/api/dispute'

const router = useRouter()
const userStore = useUserStore()

const activeTab = ref('purchases')
const loading = ref(false)
const orderList = ref([])

// 已评价的订单 ID 集合（防止重复评价）
const reviewedOrders = ref(new Set())

// 评价弹窗状态
const reviewDialog = reactive({
  visible: false,
  orderId: null,
  score: 5,
  content: '',
  submitting: false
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

const getCover = (imgs) => {
  if (!imgs) return '/default-placeholder.png'
  let url = imgs.split(',')[0]
  if (!url.startsWith('http')) {
    url = `http://localhost:8080${url.startsWith('/') ? url : '/' + url}`
  }
  return url
}

const formatTime = (time) => time ? time.replace('T', ' ').slice(0, 16) : ''
const goToDetail = (id) => router.push(`/goods/${id}`)

// ==================== 核心操作逻辑 ====================

// 通用的状态更新函数
const updateOrderStatus = async (orderId, endpoint, successMsg) => {
  try {
    const res = await request.put(`/api/order/${endpoint}/${orderId}`)
    const json = res.data
    if (json.code === 200) {
      ElMessage.success(successMsg)
      fetchOrders()
    } else {
      ElMessage.error(json.message)
    }
  } catch (err) {
    ElMessage.error('操作失败，请检查网络')
  }
}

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
    // 点击了微信/支付宝
    executePay(order.id, 'WECHAT')
  }).catch((action) => {
    // 点击了余额支付 (注意排除掉点击右上角X关闭的情况)
    if (action === 'cancel') {
      executePay(order.id, 'BALANCE')
    }
  })
}

// 真实执行支付的请求
const executePay = async (orderId, method) => {
  try {
    const res = await request.put(`/api/order/pay/${orderId}`, null, { params: { method } })
    const json = res.data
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

// 2. 确认发货 (卖家)
const handleShip = (orderId) => {
  ElMessageBox.confirm('确认已经发货或与买家完成线下交接了吗？', '发货确认', { type: 'warning' }).then(() => {
    updateOrderStatus(orderId, 'ship', '已确认发货')
  }).catch(() => {})
}

// 3. 确认收货 (买家)
const handleConfirm = (orderId) => {
  ElMessageBox.confirm('确认已收到货且没有质量问题吗？确认后钱款将打入卖家余额。', '确认收货', { type: 'warning' }).then(() => {
    updateOrderStatus(orderId, 'receive', '交易完成，感谢评价！')
  }).catch(() => {})
}

// 4. 申请退款 (买家)
const handleApplyRefund = (order) => {
  let msg = order.status === 1 
    ? '卖家尚未发货，申请后将直接为您退款，确认申请吗？' 
    : '卖家已发货，申请退款需要卖家同意。确认申请吗？'
  ElMessageBox.confirm(msg, '申请退款提示', { type: 'warning' }).then(() => {
    updateOrderStatus(order.id, 'refund/apply', '退款申请成功！')
  }).catch(() => {})
}

// 5. 同意退款 (卖家)
const handleApproveRefund = (orderId) => {
  ElMessageBox.confirm('同意后钱款将原路退回给买家，确认同意吗？', '同意退款', { type: 'warning' }).then(() => {
    updateOrderStatus(orderId, 'refund/approve', '已同意退款，库存已恢复')
  }).catch(() => {})
}

// 6. 拒绝退款 (卖家)
const handleRejectRefund = (orderId) => {
  ElMessageBox.confirm('您确定要拒绝买家的退款申请吗？', '拒绝退款', { type: 'warning', confirmButtonText: '残忍拒绝' }).then(() => {
    updateOrderStatus(orderId, 'refund/reject', '已拒绝买家的退款申请')
  }).catch(() => {})
}

const handleEscalateAfterReject = (order) => {
  ElMessageBox.confirm('卖家拒绝退款后，可提交客服介入申请。确认提交吗？', '申请客服介入', { type: 'warning' }).then(async () => {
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
.order-ops { width: 200px; padding-left: 30px; display: flex; flex-direction: column; gap: 10px; }
</style>