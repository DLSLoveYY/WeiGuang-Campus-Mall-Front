<template>
  <div class="favorites-container">
    <el-card shadow="never" class="main-card">
      <template #header>
        <div class="card-header">
          <div style="display: flex; align-items: center;">
            <el-button :icon="ArrowLeft" circle @click="router.push('/profile')" style="margin-right: 15px;" title="返回个人中心" />
            <span class="header-title">我的收藏</span>
          </div>
          <span class="count-tip">共收藏 {{ favoriteList.length }} 件商品</span>
        </div>
      </template>

      <div v-loading="loading">
        <div v-if="favoriteList.length > 0" class="goods-grid">
          <el-card
            v-for="goods in favoriteList"
            :key="goods.id"
            class="goods-card"
            :class="{ 'sold-out': goods.status !== 1 }"
            shadow="hover"
          >
            <div class="goods-img-wrap" @click="goToDetail(goods.id)">
              <el-image :src="getCover(goods.images)" fit="cover" class="goods-img" />
              <div v-if="goods.status !== 1" class="sold-overlay">已售出</div>
            </div>

            <div class="goods-body">
              <div class="goods-title" @click="goToDetail(goods.id)">{{ goods.title }}</div>
              <div class="goods-price">¥ {{ goods.price }}</div>
              <div class="goods-meta">
                <el-tag size="small" type="info" effect="plain">{{ goods.category }}</el-tag>
                <el-tag v-if="goods.status === 1" size="small" type="success" effect="plain">在售</el-tag>
                <el-tag v-else size="small" type="info" effect="plain">已售出</el-tag>
              </div>
            </div>

            <div class="goods-ops">
              <el-button size="small" type="primary" plain @click="goToDetail(goods.id)">查看详情</el-button>
              <el-button size="small" type="danger" plain @click="cancelFavorite(goods.id)">取消收藏</el-button>
            </div>
          </el-card>
        </div>

        <el-empty v-else description="还没有收藏任何宝贝哦，快去逛逛吧~">
          <el-button type="primary" @click="router.push('/shopping')">去商城逛逛</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import request from '@/utils/request'

const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const favoriteList = ref([])

const fetchFavorites = async () => {
  loading.value = true
  try {
    const res = await request.get('/api/goods/favorites/my')
    const json = res.data
    if (json.code === 200) {
      favoriteList.value = json.data
    } else {
      ElMessage.error(json.message || '获取收藏失败')
    }
  } catch (err) {
    ElMessage.error('获取收藏失败')
  } finally {
    loading.value = false
  }
}

const getCover = (imgs) => {
  if (!imgs) return '/default-placeholder.png'
  let url = imgs.split(',')[0]
  if (!url.startsWith('http')) {
    url = `http://localhost:8080${url.startsWith('/') ? url : '/' + url}`
  }
  return url
}

const goToDetail = (id) => router.push(`/goods/${id}`)

const cancelFavorite = async (goodsId) => {
  try {
    await ElMessageBox.confirm('确认取消收藏该商品吗？', '取消收藏', { type: 'warning' })
    const res = await request.post(`/api/goods/${goodsId}/favorite`)
    const json = res.data
    if (json.code === 200) {
      ElMessage.success('已取消收藏')
      favoriteList.value = favoriteList.value.filter(g => g.id !== goodsId)
    } else {
      ElMessage.error(json.message || '操作失败')
    }
  } catch (action) {
    if (action === 'cancel' || action === 'close') return
  }
}

onMounted(() => {
  if (!userStore.token) {
    router.push('/login')
    return
  }
  fetchFavorites()
})
</script>

<style scoped>
.favorites-container { max-width: 1100px; margin: 20px auto; padding: 0 15px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.header-title { font-size: 20px; font-weight: bold; }
.count-tip { font-size: 14px; color: #909399; }
.goods-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px; }
.goods-card { display: flex; flex-direction: column; cursor: default; transition: transform 0.2s; }
.goods-card:hover { transform: translateY(-3px); }
.goods-card.sold-out { opacity: 0.6; }
.goods-img-wrap { position: relative; cursor: pointer; }
.goods-img { width: 100%; height: 180px; border-radius: 4px; }
.sold-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 18px; font-weight: bold; border-radius: 4px; }
.goods-body { padding: 10px 0 6px; flex: 1; }
.goods-title { font-size: 14px; font-weight: 600; color: #303133; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 6px; }
.goods-title:hover { color: #409EFF; }
.goods-price { font-size: 18px; color: #ff5000; font-weight: bold; margin-bottom: 6px; }
.goods-meta { display: flex; gap: 6px; flex-wrap: wrap; }
.goods-ops { display: flex; gap: 8px; padding-top: 10px; border-top: 1px solid #f0f2f5; margin-top: 6px; }
</style>
