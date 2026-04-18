<template>
  <div class="forum-container">
    <div class="top-bar">
      <span class="forum-title">微光校园商城 - 校园二手交易平台</span>
      <div>
        <el-button
          v-if="userStore.isAdmin"
          type="warning"
          size="small"
          @click="goAdminPage"
          style="margin-right: 10px;"
        >
          管理员面板
        </el-button>
        <el-button
          v-if="userStore.isAdmin"
          type="danger"
          size="small"
          @click="goAdminCsPage"
          style="margin-right: 10px;"
        >
          客服工单台
        </el-button>

        <span v-if="userStore.username" style="display: inline-flex; align-items: center; gap: 6px;">
          欢迎您，
          <span style="position: relative; display: inline-flex; align-items: center; gap: 6px;">
            <el-avatar
              :size="22"
              :src="getTopbarAvatar()"
              style="cursor: pointer;"
              @click="goProfile"
            />
            <span @click="goProfile" style="color: #7ec8ff; cursor: pointer; font-weight: bold;">{{ userStore.username }}</span>
            <span v-if="chatUnreadCount > 0" class="topbar-badge">{{ chatUnreadCount > 99 ? '99+' : chatUnreadCount }}</span>
          </span>
          <span style="position: relative; display: inline-flex; align-items: center; margin-left: 15px;">
            <el-button size="small" type="text" @click="goOrderList" style="color: #fff;">我的订单</el-button>
            <span v-if="orderNotifyCount > 0" class="topbar-badge">{{ orderNotifyCount > 99 ? '99+' : orderNotifyCount }}</span>
          </span>
          <el-button size="small" type="text" @click="logout" style="color: #ffcccc; margin-left: 10px;">退出</el-button>
        </span>
        <el-button v-else type="primary" @click="goLogin">登录 / 注册</el-button>
      </div>
    </div>

    <div class="header">
      <div class="logo-area">
        <div class="site-title">
          <div class="cn">微光校园商城</div>
          <div class="en">NANCHANG UNIVERSITY MARKET</div>
        </div>
      </div>

      <div class="search-container">
        <el-input 
          v-model="searchQuery" 
          placeholder="搜索闲置商品、书籍、数码..." 
          class="search-box"
          size="large"
          @keyup.enter="handleSearch"
        >
          <template #append>
            <el-button @click="handleSearch" icon="Search">搜索商品</el-button>
          </template>
        </el-input>
      </div>
      
      <el-button type="primary" plain @click="goProfile">我的闲置主页</el-button>
    </div>

    <div class="main-content">
      <div class="left-sidebar">
        <el-menu :default-active="activeMenu" class="category-menu">
          <el-menu-item index="1" @click="loadAllGoods">🛒 全部闲置</el-menu-item>
          <el-menu-item index="2" @click="loadFeaturedGoods">💎 精华推荐</el-menu-item>
          <el-menu-item index="3" @click="loadHotGoods">🔥 热门商品</el-menu-item>
          <el-menu-item index="5" @click="loadLikedGoods">⭐ 我的收藏</el-menu-item>
          <el-menu-item index="7" @click="goOrderList" style="display: flex; align-items: center;">
            <span style="flex: 1;">📦 我的订单</span>
            <span v-if="orderNotifyCount > 0" class="sidebar-notify-badge">{{ orderNotifyCount > 99 ? '99+' : orderNotifyCount }}</span>
          </el-menu-item>
          <el-menu-item index="8" @click="goCustomerService">🎧 客服工单</el-menu-item>
          <el-menu-item index="4" @click="goNotice">📢 平台公告</el-menu-item>
          <el-menu-item index="6" @click="goProfile">⚙️ 个人信息</el-menu-item>
        </el-menu>
      </div>

      <div class="center-posts">
        <template v-if="activeMenu === '4'">
          <div class="notice-list">
            <div
              v-for="notice in goodsList"
              :key="notice.id"
              class="notice-card"
              @click="openNotice(notice)"
            >
              <div class="notice-header">
                <el-tag type="danger" size="small" effect="dark">公告</el-tag>
                <h3 class="notice-title">{{ notice.title }}</h3>
              </div>
              <div class="notice-meta">
                <span>{{ notice.author || '平台管理员' }}</span>
                <span>{{ formatNoticeTime(notice.createTime) }}</span>
              </div>
              <p class="notice-excerpt">{{ getNoticeExcerpt(notice.content) }}</p>
            </div>
          </div>

          <el-empty v-if="goodsList.length === 0" description="暂无平台公告"></el-empty>
        </template>

        <template v-else>
          <div class="product-grid">
            <div v-for="goods in goodsList" :key="goods.id" class="product-card" @click="goGoodsDetail(goods.id)">
              <div class="product-image-wrapper">
                <img :src="getFirstImage(goods) || '/default-placeholder.png'" alt="商品图片" class="product-image" />
                <div v-if="goods.status === 2" class="status-overlay trading">交易中</div>
                <div v-if="goods.status === 3" class="status-overlay sold">已售出</div>
              </div>

              <div class="product-info">
                <h3 class="product-title">
                  <el-tag v-if="goods.isFeatured" type="warning" size="small" effect="dark">精</el-tag>
                  {{ goods.title }}
                </h3>

                <div class="product-price-row">
                  <span class="price-symbol">¥</span>
                  <span class="price-current">{{ goods.price != null ? goods.price : '面议' }}</span>
                  <span v-if="goods.originalPrice" class="price-original">¥{{ goods.originalPrice }}</span>
                </div>

                <div class="product-condition">
                  <el-tag size="small" :type="getConditionTagType(goods.conditionLevel || goods.condition_level)" effect="dark">
                    {{ goods.conditionLevel || goods.condition_level || '成色未知' }}
                  </el-tag>
                </div>

                <div class="product-meta">
                  <span class="seller-name">
                    <el-avatar :size="18" src="https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png" style="margin-right: 4px; vertical-align: middle;" />
                    {{ goods.sellerName || '匿名卖家' }}
                  </span>
                  <span class="view-likes">👀 {{ goods.viewCount || 0 }} | ❤️ {{ goods.favoritesCount || 0 }}</span>
                </div>
              </div>
            </div>
          </div>

          <el-empty v-if="goodsList.length === 0" description="这里空空如也，快去发布第一件闲置吧！"></el-empty>
        </template>

        <el-pagination
          v-if="['1', '2', '3', '4', '5','search'].includes(activeMenu) && totalGoods > 0"
          background
          layout="total, prev, pager, next"
          :current-page="currentPage"
          :page-size="pageSize"
          :total="totalGoods"
          @current-change="handlePageChange"
          class="pagination-container"
        />
      </div>

      <el-dialog v-model="noticeDialogVisible" title="平台公告" width="720px">
        <template v-if="currentNotice">
          <h3 class="notice-dialog-title">{{ currentNotice.title }}</h3>
          <div class="notice-dialog-meta">
            <span>{{ currentNotice.author || '平台管理员' }}</span>
            <span>{{ formatNoticeTime(currentNotice.createTime) }}</span>
          </div>
          <div class="notice-dialog-content">{{ currentNotice.content }}</div>
        </template>
      </el-dialog>

      <div class="right-bar">
        <el-button type="danger" size="large" class="post-btn" @click="goAddGoods">
          <el-icon style="margin-right: 5px;"><Plus /></el-icon> 免费发布闲置
        </el-button>

        <div class="right-content">
          <div class="hot-posts">
            <h4 class="hot-posts-title">🔥 大家都在看</h4>
            <ul class="hot-posts-list">
              <li 
                v-for="(goods, index) in top3HotGoods" 
                :key="goods.id" 
                class="hot-post-item"
                @click="goGoodsDetail(goods.id)"
              >
                <span :class="['rank-badge', index < 3 ? 'top-' + (index + 1) : '']">{{ index + 1 }}</span>
                <span class="hot-post-title">{{ goods.title }}</span>
                <span class="hot-post-price">¥{{ goods.price || '?' }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { Plus } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()

const logout = () => {
  userStore.logout()
  ElMessage.success('已退出')
  router.push('/login')
}

const goAdminPage = () => router.push('/admin')
const goAdminCsPage = () => router.push('/admin/customer-service')
const goLogin = () => router.push('/login')
const goProfile = () => router.push('/profile')
// 跳转到我的订单页面
const goOrderList = () => {
  if (!userStore.token) {
    ElMessage.warning('请先登录才能查看订单哦')
    router.push('/login')
    return
  }
  // 跳转到刚刚配置好的订单路由
  router.push('/order')
}

const goCustomerService = () => {
  if (!userStore.token) {
    ElMessage.warning('请先登录后查看客服工单')
    router.push('/login')
    return
  }
  router.push('/customer-service')
}
const top3HotGoods = ref([])
const goodsList = ref([])
const currentPage = ref(1)
const pageSize = 12
const totalGoods = ref(0)
const activeMenu = ref('1')
const searchQuery = ref('')

// ==================== 通知角标 ====================
const orderNotifyCount = ref(0)
const chatUnreadCount = ref(0)
const noticeDialogVisible = ref(false)
const currentNotice = ref(null)
let notifyTimer = null

const fetchNotifyCounts = async () => {
  if (!userStore.token) return
  try {
    const [orderRes, chatRes] = await Promise.all([
      fetch('/api/order/notify-count', { headers: { Authorization: `Bearer ${userStore.token}` } }),
      fetch('/api/chat/unread-count', { headers: { Authorization: `Bearer ${userStore.token}` } })
    ])
    const orderJson = await orderRes.json()
    const chatJson = await chatRes.json()
    if (orderJson.code === 200) orderNotifyCount.value = Number(orderJson.data) || 0
    if (chatJson.code === 200) chatUnreadCount.value = Number(chatJson.data) || 0
  } catch (e) {}
}

// 获取侧边栏热门商品
const fetchTop3HotGoods = async () => {
  try {
    const res = await fetch('/api/goods/hot?size=5')
    const json = await res.json()
    if (json.data) {
      top3HotGoods.value = json.data
    }
  } catch (e) {
    console.error('获取热门商品失败', e)
  }
}

const goAddGoods = () => {
  if (!userStore.token) {
    ElMessage.warning('请先登录才能发布闲置')
    router.push('/login')
  } else {
    // ⚠️ 确保你的 Vue Router 里配置了 /goods/publish 页面
    router.push('/goods/publish') 
  }
}

const handlePageChange = (val) => {
  currentPage.value = val
}

const handleSearch = async () => {
  if (!searchQuery.value.trim()) {
    ElMessage.warning('请输入搜索关键词')
    return
  }
  currentPage.value = 1 
  activeMenu.value = 'search' 
  await fetchSearchResults() 
}

const goGoodsDetail = (id) => {
  // 后端的 /api/goods/detail/{id} 接口会自动增加浏览量，无需前端再发 PUT 请求
  router.push(`/goods/${id}`)
}

// 获取全部商品列表
const fetchGoodsPageData = async () => {
  try {
    const res = await fetch(`/api/goods/list?page=${currentPage.value}&size=${pageSize}`)
    const json = await res.json()
    if (json.data) {
      goodsList.value = json.data
      totalGoods.value = json.total
    }
  } catch (e) {
    console.error('获取商品列表失败', e)
  }
}
const loadAllGoods = async () => { activeMenu.value = '1'; currentPage.value = 1; await fetchGoodsPageData() }

// 获取精选商品 (假设后端通过 /api/goods/list?isFeatured=true 支持)
const fetchFeaturedPageData = async () => {
  try {
    const res = await fetch(`/api/goods/list?isFeatured=true&page=${currentPage.value}&size=${pageSize}`)
    const json = await res.json()
    if (json.data) { 
      goodsList.value = json.data
      totalGoods.value = json.total 
    }
  } catch (e) {}
}
const loadFeaturedGoods = async () => { activeMenu.value = '2'; currentPage.value = 1; await fetchFeaturedPageData() }

// 获取热门商品 (大厅)
const fetchHotPageData = async () => {
  try {
    const res = await fetch(`/api/goods/hot?page=${currentPage.value}&size=${pageSize}`)
    const json = await res.json()
    if (json.data) { 
      goodsList.value = json.data
      totalGoods.value = json.total 
    }
  } catch (e) {}
}
const loadHotGoods = async () => { activeMenu.value = '3'; currentPage.value = 1; await fetchHotPageData() }

// 获取系统公告 (后端已分离为 SysNotice)
const fetchNoticePageData = async () => {
  try {
    // ⚠️ 需确保后端存在此公告接口，否则可暂时留空或指向通用接口
    const res = await fetch(`/api/sysNotice/list?page=${currentPage.value}&size=${pageSize}`)
    const json = await res.json()
    if (json.data) { 
      goodsList.value = json.data
      totalGoods.value = json.total 
    }
  } catch (e) {}
}
const goNotice = async () => { activeMenu.value = '4'; currentPage.value = 1; await fetchNoticePageData() }

const openNotice = (notice) => {
  currentNotice.value = notice
  noticeDialogVisible.value = true
}

const getNoticeExcerpt = (content) => {
  const text = (content || '').replace(/\s+/g, ' ').trim()
  if (!text) return '暂无内容'
  return text.length > 120 ? `${text.slice(0, 120)}...` : text
}

const formatNoticeTime = (time) => {
  if (!time) return '未知时间'
  const date = new Date(time)
  if (Number.isNaN(date.getTime())) return String(time)
  return date.toLocaleString('zh-CN', { hour12: false })
}

// 搜索结果
const fetchSearchResults = async () => {
  try {
    const res = await fetch(`/api/goods/list?keyword=${encodeURIComponent(searchQuery.value)}&page=${currentPage.value}&size=${pageSize}`)
    const json = await res.json()
    if (json.code === 200) {
      goodsList.value = json.data || []
      totalGoods.value = json.total || 0
    }
  } catch (e) {}
}

// 我的收藏
const loadLikedGoods = async () => {
  activeMenu.value = '5'
  currentPage.value = 1
  try {
    const res = await fetch(`/api/goods/favorites/my?page=${currentPage.value}&size=${pageSize}`, {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    const json = await res.json()
    if (json.code === 200) {
      goodsList.value = json.data
      totalGoods.value = json.total
    }
  } catch (e) {}
}

watch(currentPage, async () => {
  switch (activeMenu.value) {
    case '1': await fetchGoodsPageData(); break
    case '2': await fetchFeaturedPageData(); break
    case '3': await fetchHotPageData(); break
    case '4': await fetchNoticePageData(); break
    case '5': await loadLikedGoods(); break
    case 'search': await fetchSearchResults(); break
  }
  window.scrollTo({ top: 0, behavior: 'smooth' })
})

// 提取封面图逻辑
const getFirstImage = (goods) => {
  // 1. 如果有单独的 images 字段（可能是逗号分隔的字符串或 JSON 数组）
  if (goods.images) {
    try {
      // 尝试解析 JSON
      const imgArray = JSON.parse(goods.images);
      if (Array.isArray(imgArray) && imgArray.length > 0) return imgArray[0];
    } catch (e) {
      // 如果不是 JSON，尝试逗号分隔
      const parts = goods.images.split(',');
      if (parts.length > 0) return parts[0];
    }
  }
  // 2. 兜底：从商品详情（原 content）中提取 Markdown 图片
  if (!goods.description) return null;
  const regex = /!\[.*?\]\((.*?)\)/;
  const match = goods.description.match(regex);
  return match ? match[1] : null;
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

const getTopbarAvatar = () => {
  const avatar = userStore.avatar || ''
  if (!avatar) return 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
  return avatar.startsWith('http') ? avatar : `http://localhost:8080${avatar}`
}

onMounted(() => {
  loadAllGoods()
  fetchTop3HotGoods()
  if (userStore.token) {
    fetchNotifyCounts()
    notifyTimer = setInterval(fetchNotifyCounts, 30000)
  }
})

onUnmounted(() => {
  if (notifyTimer) clearInterval(notifyTimer)
})
</script>

<style scoped>
/* 样式部分保持不变，你的 CSS 已经写得很完美了，完全适应瀑布流展示 */
.forum-container {
  font-family: Inter, "PingFang SC", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif;
  min-height: 100vh;
  background: linear-gradient(180deg, #f6f9ff 0%, #f3f6fb 100%);
}

.top-bar {
  background: linear-gradient(90deg, #0f172a, #1e293b);
  color: #fff;
  padding: 10px 32px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.22);
}
.forum-title { font-weight: 700; letter-spacing: .6px; color: #dbeafe; }

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 32px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid #e5eaf3;
  position: sticky;
  top: 0;
  z-index: 10;
}
.logo-area { display: flex; align-items: center; }
.site-title .cn { font-size: 24px; font-weight: 800; color: #1d4ed8; letter-spacing: 1px; }
.site-title .en { font-size: 11px; color: #8aa0bf; letter-spacing: 1px; }

.search-container { flex-grow: 1; max-width: 680px; margin: 0 28px; }
.search-box :deep(.el-input__wrapper) {
  border-radius: 999px;
  box-shadow: 0 6px 18px rgba(37, 99, 235, 0.12);
}
.search-box :deep(.el-input-group__append) {
  background: linear-gradient(135deg, #2563eb, #3b82f6);
  color: #fff;
  border: none;
}

.main-content { display: flex; padding: 24px 32px; gap: 20px; max-width: 1600px; margin: 0 auto; }
.left-sidebar { width: 200px; flex-shrink: 0; }
.category-menu {
  border-right: none;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08);
  border: 1px solid #e5eaf3;
  background: #fff;
}
.category-menu .el-menu-item { font-size: 14px; font-weight: 600; height: 46px; line-height: 46px; }
.category-menu .el-menu-item.is-active { background-color: #eef4ff; color: #1d4ed8; border-left: 4px solid #2563eb; }

.center-posts { flex: 1; min-height: 600px; }
.notice-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.notice-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px 18px;
  border: 1px solid #e8eef8;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.06);
  cursor: pointer;
  transition: all 0.2s ease;
}
.notice-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.12);
}
.notice-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}
.notice-title {
  margin: 0;
  font-size: 18px;
  color: #1f2937;
}
.notice-meta {
  display: flex;
  justify-content: space-between;
  color: #94a3b8;
  font-size: 12px;
  margin-bottom: 10px;
}
.notice-excerpt {
  margin: 0;
  color: #475569;
  line-height: 1.7;
  white-space: pre-wrap;
}
.notice-dialog-title {
  margin: 0;
  font-size: 22px;
  color: #1f2937;
}
.notice-dialog-meta {
  margin-top: 8px;
  margin-bottom: 14px;
  display: flex;
  justify-content: space-between;
  color: #94a3b8;
  font-size: 12px;
}
.notice-dialog-content {
  color: #334155;
  line-height: 1.85;
  white-space: pre-wrap;
  max-height: 58vh;
  overflow-y: auto;
}
.right-bar { width: 280px; flex-shrink: 0; }
.post-btn { width: 100%; margin-bottom: 20px; font-weight: 700; font-size: 16px; border-radius: 12px; height: 46px; }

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

.status-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(15, 23, 42, 0.56);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 2px;
}

.product-info { padding: 12px 14px; display: flex; flex-direction: column; flex-grow: 1; }
.product-title {
  font-size: 15px;
  color: #111827;
  margin: 0 0 10px 0;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-weight: 600;
}

.product-price-row {
  color: #ef4444;
  margin-top: auto;
  margin-bottom: 8px;
  display: flex;
  align-items: baseline;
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
.seller-name { display: flex; align-items: center; max-width: 60%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.view-likes { font-size: 11px; color: #64748b; }

.pagination-container {
  margin-top: 26px;
  display: flex;
  justify-content: center;
}

.hot-posts {
  background: #fff;
  border-radius: 14px;
  padding: 18px;
  border: 1px solid #e6edf8;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
}
.hot-posts-title { font-size: 16px; font-weight: 700; border-bottom: 1px solid #edf2fa; padding-bottom: 10px; margin-bottom: 14px; color: #334155; }
.hot-posts-list { padding: 0; margin: 0; list-style: none; }
.hot-post-item {
  display: flex;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px dashed #e2e8f0;
  cursor: pointer;
  transition: all 0.2s;
}
.hot-post-item:hover { transform: translateX(4px); color: #1d4ed8; }
.hot-post-item:last-child { border-bottom: none; }
.rank-badge { width: 20px; height: 20px; background: #e2e8f0; color: #475569; border-radius: 5px; display: inline-flex; justify-content: center; align-items: center; font-size: 12px; font-weight: 700; margin-right: 10px; flex-shrink: 0; }
.rank-badge.top-1 { background: #fee2e2; color: #dc2626; }
.rank-badge.top-2 { background: #ffedd5; color: #ea580c; }
.rank-badge.top-3 { background: #fef3c7; color: #d97706; }
.hot-post-title { flex: 1; font-size: 14px; color: #334155; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px; }
.hot-post-price { font-size: 14px; font-weight: 700; color: #ef4444; }

.topbar-badge {
  background: #ef4444;
  color: #fff;
  border-radius: 10px;
  padding: 0 5px;
  font-size: 11px;
  min-width: 16px;
  height: 16px;
  line-height: 16px;
  text-align: center;
  position: absolute;
  top: -6px;
  right: -8px;
}
.sidebar-notify-badge {
  background: #ef4444;
  color: #fff;
  border-radius: 10px;
  padding: 0 6px;
  font-size: 11px;
  min-width: 18px;
  height: 18px;
  line-height: 18px;
  text-align: center;
  margin-left: auto;
  display: inline-block;
}

@media (max-width: 1200px) {
  .main-content { padding: 18px; }
  .right-bar { width: 100%; }
}

@media (max-width: 992px) {
  .header { flex-wrap: wrap; gap: 12px; }
  .search-container { margin: 0; max-width: 100%; }
  .main-content { flex-direction: column; padding: 14px; }
  .left-sidebar, .right-bar { width: 100%; }
}</style>