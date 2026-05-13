<template>
  <div class="public-profile-layout">
    <el-menu
      class="profile-menu"
      :default-active="activeTab"
      @select="handleSelect"
    >
      <div class="menu-header">卖家主页</div>
      <el-menu-item index="info">
        <el-icon><User /></el-icon>
        <span>卖家信息</span>
      </el-menu-item>
      <el-menu-item index="goods">
        <el-icon><Goods /></el-icon>
        <span>Ta的闲置</span>
      </el-menu-item>
      <el-menu-item index="reviews">
        <el-icon><ChatLineRound /></el-icon>
        <span>交易评价</span>
      </el-menu-item>
    </el-menu>

    <div class="profile-content">
      <div class="content-header">
        <h2 class="content-title">{{ activeTab === 'info' ? '卖家信息' : (activeTab === 'goods' ? 'Ta的闲置' : '交易评价') }}</h2>
        <el-button type="primary" plain @click="goBack">
          <el-icon><ArrowLeft /></el-icon> 返回商城首页
        </el-button>
      </div>

      <div v-if="activeTab === 'info'" class="info-section">
        <div class="seller-card">
          <img :src="getFullAvatarUrl(user.avatar) || '/uploads/default-avatar.png'" alt="头像" class="seller-avatar" />
          <div class="seller-brief">
            <h3>{{ user.username }}</h3>
            <p class="signature">{{ user.signature || '这个卖家很懒，还没写个性签名~' }}</p>
          </div>
          <div class="seller-stats">
            <div class="stat-item">
              <span class="stat-label">信用分</span>
              <span class="stat-value" style="color: #67c23a;">{{ user.creditScore || 100 }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">社区积分</span>
              <span class="stat-value">{{ user.points || 0 }}</span>
            </div>
          </div>
        </div>

        <el-descriptions class="detail-desc" title="公开信息" border :column="2">
          <el-descriptions-item label="性别">
            <el-tag :type="user.gender === '女' ? 'danger' : (user.gender === '男' ? '' : 'info')" size="small">
              {{ user.gender || '保密' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="年龄">{{ user.age != null ? user.age + ' 岁' : '保密' }}</el-descriptions-item>
          <el-descriptions-item label="常驻宿舍/区域" :span="2">
            {{ user.dormBuilding || '未公开 (建议在下单前通过备注或私信沟通面交地点)' }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <div v-if="activeTab === 'goods'">
        <el-empty v-if="goodsList.length === 0" description="Ta还没有发布闲置物品哦" />
        <div v-else class="product-grid">
          <div v-for="goods in goodsList" :key="goods.id" class="product-card" @click="goToGoods(goods.id)">
            <div class="product-image-wrapper">
              <img :src="getFirstImage(goods)" alt="商品图片" class="product-image" />
              <div v-if="goods.status === 3" class="sold-stamp">卖掉了</div>
            </div>

            <div class="product-info">
              <h3 class="product-title">{{ goods.title }}</h3>

              <div class="product-badges">
                <span v-if="isExcellentSeller(goods)" class="badge-credit">卖家信用优秀</span>
                <span v-for="(method, idx) in getDeliveryMethods(goods)" :key="`${goods.id}-dm-${idx}`" class="badge-delivery">
                  {{ method }}
                </span>
              </div>

              <div class="product-price-row">
                <div class="price-main">
                  <span class="price-symbol">¥</span>
                  <span class="price-current">{{ goods.price != null ? goods.price : '面议' }}</span>
                  <span v-if="goods.originalPrice" class="price-original">¥{{ goods.originalPrice }}</span>
                </div>
                <span class="badge-want price-want">{{ goods.favoritesCount || goods.likes || 0 }}人想要</span>
              </div>

              <div class="product-condition">
                <el-tag size="small" :type="getConditionTagType(goods.conditionLevel || goods.condition_level)" effect="dark">
                  {{ goods.conditionLevel || goods.condition_level || '成色未知' }}
                </el-tag>
              </div>

              <div class="product-meta">
                <span>曝光 {{ goods.viewCount || goods.views || 0 }}</span>
                <span>收藏 {{ goods.favoritesCount || goods.likes || 0 }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activeTab === 'reviews'">
        <div v-if="reviewsLoading" v-loading="true" style="min-height: 120px;" />
        <template v-else>
          <div class="review-summary" v-if="reviews.total > 0">
            <span class="avg-score">{{ reviews.avgScore }}</span>
            <el-rate :model-value="reviews.avgScore" disabled show-score text-color="#ff9900" />
            <span class="review-count">共 {{ reviews.total }} 条评价</span>
          </div>
          <el-empty v-if="reviews.data.length === 0" description="暂无交易评价" />
          <div v-else class="review-list">
            <div v-for="r in reviews.data" :key="r.id" class="review-item">
              <div class="review-header">
                <el-avatar :src="getFullAvatarUrl(r.reviewerAvatar)" size="small" />
                <span class="reviewer-name">{{ r.reviewerName }}</span>
                <el-rate :model-value="r.score" disabled size="small" style="margin-left: 8px;" />
                <span class="review-time">{{ formatTime(r.createTime) }}</span>
              </div>
              <div v-if="r.goodsId || r.goodsTitle" class="review-goods">
                <span class="review-goods-label">评价商品：</span>
                <span
                  class="review-goods-title"
                  :class="{ 'review-goods-link': r.goodsId }"
                  @click="r.goodsId && goToGoods(r.goodsId)"
                >{{ r.goodsTitle || ('商品 #' + r.goodsId) }}</span>
              </div>
              <div class="review-content">{{ r.content || '该用户没有填写评价内容' }}</div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import { User, Goods, ArrowLeft, ChatLineRound } from '@element-plus/icons-vue'
import { toStaticUrl } from '@/utils/url'

const route = useRoute()
const router = useRouter()
const userId = route.params.id

const activeTab = ref('info')
const user = ref({})
const goodsList = ref([])
const reviewsLoading = ref(false)
const reviews = ref({ data: [], avgScore: 0, total: 0 })

// 获取完整的头像地址
const getFullAvatarUrl = (path) => {
  if (!path) return '/uploads/default-avatar.png'
  return toStaticUrl(path)
}

// 提取商品封面图逻辑 (和商城主页保持一致)
const getFirstImage = (item) => {
  if (!item) return '/uploads/default-placeholder.png';
  const imgs = item.images || item.coverImg || item.cover_img;
  
  let resultImg = null;
  if (imgs) {
    if (typeof imgs === 'string' && imgs.includes('http')) {
      resultImg = imgs.split(',')[0];
    } else {
      try {
        const imgArray = JSON.parse(imgs);
        if (Array.isArray(imgArray) && imgArray.length > 0) resultImg = imgArray[0];
      } catch (e) {
        resultImg = imgs.split(',')[0];
      }
    }
  } else {
    const desc = item.description || item.content;
    if (desc) {
      const regex = /!\[.*?\]\((.*?)\)/;
      const match = desc.match(regex);
      if (match) resultImg = match[1];
    }
  }

  if (!resultImg) return '/uploads/default-placeholder.png';
  return toStaticUrl(resultImg);
}

// 加载公开的用户信息 (注意这里隐藏了邮箱等敏感信息)
const loadUser = async () => {
  try {
    const res = await axios.get(`/api/user/public-info/${userId}`)
    user.value = res.data
  } catch (e) {
    ElMessage.error('加载卖家信息失败')
  }
}

// 🚀 核心修改：调用商城专属的 public-goods 接口
const loadGoodsList = async () => {
  try {
    const res = await axios.get(`/api/user/public-goods/${userId}`)
    goodsList.value = res.data
  } catch (e) {
    ElMessage.error('加载闲置失败')
  }
}

const handleSelect = (tab) => {
  activeTab.value = tab
  if (tab === 'goods') loadGoodsList()
  if (tab === 'reviews') loadReviews()
}

const loadReviews = async () => {
  reviewsLoading.value = true
  try {
    const res = await axios.get(`/api/review/seller/${userId}`)
    if (res.data.code === 200) {
      reviews.value = { data: res.data.data, avgScore: res.data.avgScore, total: res.data.total }
    }
  } catch (e) {
    ElMessage.error('加载评价失败')
  } finally {
    reviewsLoading.value = false
  }
}

const formatTime = (time) => time ? String(time).replace('T', ' ').slice(0, 16) : ''

const goBack = () => router.push('/shopping')

const goToGoods = (id) => {
  router.push(`/goods/${id}`)
}

const getConditionTagType = (condition) => {
  const text = (condition || '').toString()
  if (!text) return 'info'
  if (text.includes('全新') || text.includes('99')) return 'success'
  if (text.includes('95') || text.includes('9成新') || text.includes('9 成新')) return ''
  if (text.includes('8成新') || text.includes('8 成新')) return 'warning'
  if (text.includes('有明显') || text.includes('痕迹')) return 'danger'
  if (text.includes('未知')) return 'info'
  return 'info'
}

const getDeliveryMethods = (goods) => {
  const raw = goods?.deliveryMethods || goods?.deliveryMethod || ''
  if (Array.isArray(raw)) return raw.filter(Boolean)
  if (!raw) return []
  return String(raw).split(',').map(item => item.trim()).filter(Boolean)
}

const isExcellentSeller = (goods) => {
  const score = Number(goods?.sellerCreditScore ?? user.value?.creditScore)
  return Number.isFinite(score) && score >= 90
}

onMounted(() => {
  loadUser()
  if (activeTab.value === 'goods') loadGoodsList()
})
</script>

<style scoped>
.public-profile-layout {
  display: flex;
  min-height: calc(100vh - 60px);
  padding: 30px;
  background: #f4f6f9;
}

.profile-menu {
  width: 200px;
  margin-right: 20px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  border-right: none;
  overflow: hidden;
  height: fit-content;
}

.menu-header {
  padding: 20px;
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 10px;
}

.profile-content {
  flex: 1;
  background: #fff;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

.content-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  border-bottom: 2px solid #f0f2f5;
  padding-bottom: 15px;
}

.content-title {
  margin: 0;
  font-size: 22px;
  color: #303133;
}

/* 卖家名片样式 */
.seller-card {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%);
  padding: 30px;
  border-radius: 12px;
  margin-bottom: 30px;
}

.seller-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  border: 4px solid #fff;
  box-shadow: 0 4px 10px rgba(0,0,0,0.1);
  margin-right: 25px;
}

.seller-brief {
  flex: 1;
}

.seller-brief h3 {
  margin: 0 0 8px 0;
  font-size: 22px;
}

.signature {
  color: #909399;
  font-size: 13px;
  margin: 0;
}

.seller-stats {
  display: flex;
  gap: 30px;
  border-left: 1px solid #dcdfe6;
  padding-left: 30px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-label {
  font-size: 12px;
  color: #606266;
  margin-bottom: 5px;
}

.stat-value {
  font-size: 20px;
  font-weight: bold;
}

/* 商品卡片网格样式（与商城首页一致） */
.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 18px;
}

.product-card {
  background: #fff;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #e6edf8;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
  cursor: pointer;
  transition: all 0.25s ease;
  display: flex;
  flex-direction: column;
}
.product-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 16px 30px rgba(37, 99, 235, 0.16);
  border-color: #c7dafd;
}

.product-image-wrapper {
  position: relative;
  width: 100%;
  padding-top: 100%;
  background: linear-gradient(145deg, #f7faff, #eef4fc);
}

.product-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sold-stamp {
  position: absolute;
  top: 50%;
  left: 50%;
  padding: 10px 22px;
  border: 2px solid #d1d5db;
  border-radius: 8px;
  background: rgba(55, 55, 55, 0.88);
  color: #f8fafc;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 3px;
  white-space: nowrap;
  transform: translate(-50%, -50%) rotate(-12deg);
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.22);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
  pointer-events: none;
}

.product-info { padding: 12px 14px; display: flex; flex-direction: column; flex-grow: 1; }
.product-title {
  font-size: 15px;
  color: #111827;
  margin: 0 0 10px 0;
  line-height: 1.45;
  line-clamp: 2;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-weight: 600;
}

.product-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}
.product-badges span {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1.4;
  white-space: nowrap;
}
.badge-credit {
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}
.badge-delivery {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}
.badge-want {
  background: #fff1f2;
  color: #e11d48;
  border: 1px solid #fecdd3;
}

.product-price-row {
  color: #ef4444;
  margin-top: auto;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.price-main {
  display: inline-flex;
  align-items: baseline;
  min-width: 0;
}
.price-want {
  flex-shrink: 0;
  padding: 3px 10px;
  font-size: 11px;
}
.price-symbol { font-size: 14px; font-weight: 600; }
.price-current { font-size: 23px; font-weight: 800; }
.price-original {
  font-size: 12px;
  color: #94a3b8;
  text-decoration: line-through;
  margin-left: 8px;
}

.product-condition {
  margin-bottom: 8px;
  display: flex;
  align-items: center;
}

.product-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #94a3b8;
  border-top: 1px solid #edf2fa;
  padding-top: 8px;
}

/* 评价样式 */
.review-summary { display: flex; align-items: center; gap: 12px; padding: 16px; background: #fff9f0; border-radius: 8px; margin-bottom: 20px; }
.avg-score { font-size: 36px; font-weight: bold; color: #ff9900; line-height: 1; }
.review-count { font-size: 13px; color: #909399; }
.review-list { display: flex; flex-direction: column; gap: 12px; }
.review-item { border: 1px solid #ebeef5; border-radius: 8px; padding: 14px 18px; }
.review-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.reviewer-name { font-weight: 600; font-size: 14px; }
.review-time { margin-left: auto; font-size: 12px; color: #909399; }
.review-goods { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #606266; margin-bottom: 6px; }
.review-goods-label { color: #909399; }
.review-goods-title { max-width: 420px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.review-goods-link { color: #409eff; cursor: pointer; }
.review-goods-link:hover { text-decoration: underline; }
.review-content { font-size: 14px; color: #606266; line-height: 1.6; }
</style>