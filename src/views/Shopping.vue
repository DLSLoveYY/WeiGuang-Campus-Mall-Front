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

        <span v-if="userStore.username" style="display: inline-flex; align-items: center; gap: 4px;">
          欢迎您，
          <span style="position: relative; display: inline-flex; align-items: center;">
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
          <el-menu-item index="4" @click="goNotice">📢 平台公告</el-menu-item>
          <el-menu-item index="6" @click="goProfile">⚙️ 个人信息</el-menu-item>
        </el-menu>
      </div>

      <div class="center-posts">
        <div class="product-grid">
          <div v-for="goods in goodsList" :key="goods.id" class="product-card" @click="goGoodsDetail(goods.id)">
            <div class="product-image-wrapper">
              <img :src="getFirstImage(goods) || '/default-placeholder.png'" alt="商品图片" class="product-image" />
              <div v-if="goods.status === 2" class="status-overlay trading">交易中</div>
              <div v-if="goods.status === 3" class="status-overlay sold">已售出</div>
            </div>

            <div class="product-info">
              <h3 class="product-title">
                <el-tag v-if="goods.isNotice" type="danger" size="small" effect="dark">公告</el-tag>
                <el-tag v-if="goods.isFeatured" type="warning" size="small" effect="dark">精</el-tag>
                {{ goods.title }}
              </h3>
              
              <div class="product-price-row">
                <span class="price-symbol">¥</span>
                <span class="price-current">{{ goods.price != null ? goods.price : '面议' }}</span>
                <span v-if="goods.originalPrice" class="price-original">¥{{ goods.originalPrice }}</span>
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
        
        <el-empty v-if="goodsList.length === 0" description="这里空空如也，快去发布第一件闲置吧！"></el-empty>
      </div>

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

const goAdminPage = () => router.push('/nadmin')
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
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  min-height: 100vh;
  background-color: #f4f4f4;
}

.top-bar {
  background: #2c3e50;
  color: #fff;
  padding: 8px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 14px;
}
.forum-title { font-weight: bold; letter-spacing: 1px; }

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 25px 50px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}
.logo-area { display: flex; align-items: center; }
.site-title .cn { font-size: 28px; font-weight: 800; color: #ff5000; letter-spacing: 2px; }
.site-title .en { font-size: 12px; color: #999; letter-spacing: 1px; }

.search-container { flex-grow: 1; max-width: 600px; margin: 0 40px; }
.search-box :deep(.el-input-group__append) {
  background-color: #ff5000;
  color: white;
  border: 1px solid #ff5000;
}

.main-content { display: flex; padding: 20px 50px; gap: 20px; }
.left-sidebar { width: 180px; flex-shrink: 0; }
.category-menu { border-right: none; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
.category-menu .el-menu-item { font-size: 15px; font-weight: 500; }
.category-menu .el-menu-item.is-active { background-color: #fff0e6; color: #ff5000; border-left: 4px solid #ff5000; }

.center-posts { flex: 1; min-height: 600px; }
.right-bar { width: 260px; flex-shrink: 0; }
.post-btn { width: 100%; margin-bottom: 20px; font-weight: bold; font-size: 16px; border-radius: 8px; }

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px;
}

.product-card {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0,0,0,0.06);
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

.status-overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.5);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: bold;
  letter-spacing: 2px;
}

.product-info { padding: 12px; display: flex; flex-direction: column; flex-grow: 1; }
.product-title {
  font-size: 15px;
  color: #333;
  margin: 0 0 10px 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-weight: 500;
}

.product-price-row {
  color: #ff5000;
  margin-top: auto;
  margin-bottom: 8px;
  display: flex;
  align-items: baseline;
}
.price-symbol { font-size: 14px; font-weight: bold; }
.price-current { font-size: 22px; font-weight: bold; }
.price-original {
  font-size: 12px;
  color: #999;
  text-decoration: line-through;
  margin-left: 8px;
}

.product-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #999;
  border-top: 1px solid #f0f0f0;
  padding-top: 8px;
}
.seller-name { display: flex; align-items: center; max-width: 60%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.view-likes { font-size: 11px; }

.pagination-container {
  margin-top: 30px;
  display: flex;
  justify-content: center;
}

.hot-posts { background: #fff; border-radius: 12px; padding: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
.hot-posts-title { font-size: 16px; font-weight: bold; border-bottom: 1px solid #eee; padding-bottom: 10px; margin-bottom: 15px; }
.hot-posts-list { padding: 0; margin: 0; list-style: none; }
.hot-post-item {
  display: flex; align-items: center; padding: 12px 0; border-bottom: 1px dashed #eee; cursor: pointer; transition: all 0.2s;
}
.hot-post-item:hover { transform: translateX(4px); }
.hot-post-item:last-child { border-bottom: none; }
.rank-badge { width: 20px; height: 20px; background: #eee; color: #666; border-radius: 4px; display: inline-flex; justify-content: center; align-items: center; font-size: 12px; font-weight: bold; margin-right: 10px; flex-shrink: 0; }
.rank-badge.top-1 { background: #ffe4e4; color: #ff5000; }
.rank-badge.top-2 { background: #fff0e6; color: #ff8c00; }
.rank-badge.top-3 { background: #fff8e6; color: #e6a23c; }
.hot-post-title { flex: 1; font-size: 14px; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 10px; }
.hot-post-price { font-size: 14px; font-weight: bold; color: #ff5000; }

.topbar-badge {
  background: #f56c6c;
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
  background: #f56c6c;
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

@media (max-width: 992px) {
  .main-content { flex-direction: column; padding: 15px; }
  .left-sidebar, .right-bar { width: 100%; }
}
</style>