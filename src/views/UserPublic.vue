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
        <h2 class="content-title">{{ activeTab === 'info' ? '卖家信息' : (activeTab === 'goods' ? 'Ta的在售宝贝' : '交易评价') }}</h2>
        <el-button type="primary" plain @click="goBack">
          <el-icon><ArrowLeft /></el-icon> 返回商城首页
        </el-button>
      </div>

      <div v-if="activeTab === 'info'" class="info-section">
        <div class="seller-card">
          <img :src="getFullAvatarUrl(user.avatar) || '/default-avatar.png'" alt="头像" class="seller-avatar" />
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
        <el-empty v-if="goodsList.length === 0" description="Ta目前没有在售的闲置物品哦" />
        <div v-else class="product-grid">
          <div v-for="goods in goodsList" :key="goods.id" class="product-card" @click="goToGoods(goods.id)">
            <div class="product-image-wrapper">
              <img :src="getFirstImage(goods)" alt="商品图片" class="product-image" />
            </div>
            <div class="product-info">
              <h3 class="product-title">{{ goods.title }}</h3>
              <div class="product-price-row">
                <span class="price-symbol">¥</span>
                <span class="price-current">{{ goods.price }}</span>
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
  if (!path) return '/default-avatar.png'
  return path.startsWith('http') ? path : `http://localhost:8080${path}`
}

// 提取商品封面图逻辑 (和商城主页保持一致)
const getFirstImage = (item) => {
  if (!item) return '/default-placeholder.png';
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

  if (!resultImg) return '/default-placeholder.png';
  if (!resultImg.startsWith('http')) {
    resultImg = `http://localhost:8080${resultImg.startsWith('/') ? resultImg : '/' + resultImg}`;
  }
  return resultImg;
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
    ElMessage.error('加载在售闲置失败')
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
  router.push(`/goods/${id}`) // 路由跳转到商品详情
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

/* 商品卡片网格样式 (高度复用商城主页样式) */
.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.product-card {
  background: #fff;
  border-radius: 8px;
  border: 1px solid #ebeef5;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
}

.product-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 24px rgba(0,0,0,0.12);
}

.product-image-wrapper {
  position: relative;
  width: 100%;
  padding-top: 100%; 
  background-color: #f8f8f8;
}

.product-image {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  object-fit: cover; 
}

.product-info {
  padding: 12px;
  display: flex;
  flex-direction: column;
  flex-grow: 1;
}

.product-title {
  font-size: 14px;
  color: #333;
  margin: 0 0 10px 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-price-row {
  color: #ff5000;
  margin-top: auto;
  margin-bottom: 8px;
  display: flex;
  align-items: baseline;
}

.price-symbol { font-size: 12px; font-weight: bold; }
.price-current { font-size: 18px; font-weight: bold; }

.product-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #999;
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
.review-content { font-size: 14px; color: #606266; line-height: 1.6; }
</style>