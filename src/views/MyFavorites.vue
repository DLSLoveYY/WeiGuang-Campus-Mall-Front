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
        <div v-if="favoriteList.length > 0" class="product-grid">
          <div v-for="goods in favoriteList" :key="goods.id" class="product-card" @click="goToDetail(goods.id)">
            <div class="product-image-wrapper">
              <img :src="getCover(goods.images)" alt="商品图片" class="product-image" />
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
                <span class="badge-want price-want">{{ goods.favoritesCount || 0 }}人想要</span>
              </div>

              <div class="product-condition">
                <el-tag size="small" :type="getConditionTagType(goods.conditionLevel || goods.condition_level)" effect="dark">
                  {{ goods.conditionLevel || goods.condition_level || '成色未知' }}
                </el-tag>
              </div>

              <div class="product-meta">
                <span>{{ goods.category || '未分类' }}</span>
                <span>👀 {{ goods.viewCount || 0 }} | ❤️ {{ goods.favoritesCount || 0 }}</span>
              </div>

              <div class="product-actions" @click.stop>
                <el-button size="small" type="primary" plain @click="goToDetail(goods.id)">查看详情</el-button>
                <el-button size="small" type="danger" plain @click="cancelFavorite(goods.id)">取消收藏</el-button>
              </div>
            </div>
          </div>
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
import { toStaticUrl } from '@/utils/url'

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
  if (!imgs) return '/uploads/default-placeholder.png'
  return toStaticUrl(imgs.split(',')[0])
}

const goToDetail = (id) => router.push(`/goods/${id}`)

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
  const score = Number(goods?.sellerCreditScore)
  return Number.isFinite(score) && score >= 90
}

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
.product-actions {
  display: flex;
  gap: 8px;
  padding-top: 10px;
  margin-top: 8px;
  border-top: 1px solid #edf2fa;
}
</style>
