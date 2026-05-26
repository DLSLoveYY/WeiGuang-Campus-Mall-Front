<template>
  <div class="admin-dashboard">
    <el-menu class="sidebar" :default-active="activeMenu" @select="handleMenuClick">
      <el-menu-item index="review">待审核商品</el-menu-item>
      <el-menu-item index="goods">商品管理</el-menu-item>
      <el-menu-item index="users">用户管理</el-menu-item>
      <el-menu-item index="announce">发布公告</el-menu-item>
    </el-menu>

    <div class="main-content">
      <div class="top-actions">
        <el-button type="primary" plain @click="router.push('/shopping')">返回商城首页</el-button>
      </div>

      <template v-if="activeMenu === 'review'">
        <h2>待审核商品</h2>
        <div class="search-container">
          <el-input v-model="searchQuery" placeholder="输入关键词搜索待审核商品" style="width: 320px;" @keyup.enter="fetchReview" />
          <el-button type="primary" @click="fetchReview">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>
        <el-table :data="reviewList" border style="width: 100%">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
          <el-table-column prop="price" label="价格" width="120" />
          <el-table-column prop="conditionLevel" label="新旧度" width="120" />
          <el-table-column prop="createTime" label="提交时间" width="180" />
          <el-table-column label="操作" width="280">
            <template #default="{ row }">
              <el-button size="small" @click="goToGoodsView(row.id, 'review')">查看</el-button>
              <el-button size="small" type="success" @click="approveGoods(row.id)">通过</el-button>
              <el-button size="small" type="danger" @click="rejectGoods(row.id)">驳回</el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>

      <template v-else-if="activeMenu === 'goods'">
        <h2>商品管理</h2>
        <div class="search-container">
          <el-input v-model="searchQuery" placeholder="输入关键词搜索商品" style="width: 320px;" @keyup.enter="fetchGoods" />
          <el-button type="primary" @click="fetchGoods">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>
        <el-table :data="goodsList" border style="width: 100%">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
          <el-table-column prop="price" label="价格" width="100" />
          <el-table-column prop="status" label="状态" width="110">
            <template #default="{ row }">
              <el-tag :type="statusTag(row.status)">{{ statusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="360">
            <template #default="{ row }">
              <el-button size="small" @click="goToRealGoodsEdit(row.id, 'goods')">编辑</el-button>
              <el-button size="small" type="warning" @click="toggleFeatured(row.id)">{{ row.isFeatured ? '取消精选' : '设为精选' }}</el-button>
              <el-button size="small" type="danger" @click="takedownGoods(row.id)">下架</el-button>
              <el-button v-if="row.status === 4" size="small" type="success" @click="restoreGoods(row.id)">恢复</el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>

      <template v-else-if="activeMenu === 'users'">
        <h2>用户管理</h2>
        <div class="search-container">
          <el-input v-model="searchQuery" placeholder="输入ID或用户名搜索用户" style="width: 320px;" @keyup.enter="fetchUsers" />
          <el-button type="primary" @click="fetchUsers">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>
        <el-table :data="users" border style="width: 100%">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="username" label="用户名" width="150" />
          <el-table-column prop="email" label="邮箱" min-width="220" show-overflow-tooltip />
          <el-table-column prop="enabled" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.enabled ? 'success' : 'danger'">{{ row.enabled ? '正常' : '封禁' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="isAdmin" label="管理员" width="100">
            <template #default="{ row }">
              <el-tag :type="row.isAdmin ? 'warning' : 'info'">{{ row.isAdmin ? '是' : '否' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="300">
            <template #default="{ row }">
              <el-button size="small" @click="openUserEdit(row)">编辑</el-button>
              <el-button size="small" :type="row.enabled ? 'danger' : 'success'" @click="row.enabled ? banUser(row.username) : unbanUser(row.username)">
                {{ row.enabled ? '封禁' : '解封' }}
              </el-button>
              <el-button
                size="small"
                :type="row.isAdmin ? 'warning' : 'primary'"
                :disabled="row.isAdmin && row.username === userStore.username"
                @click="row.isAdmin ? unsetAdmin(row.username) : setAdmin(row.username)"
              >
                {{ row.isAdmin ? '取消管理员' : '设为管理员' }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>

      <template v-else-if="activeMenu === 'announce'">
        <h2>发布公告</h2>
        <el-card>
          <el-form :model="announceForm" label-width="60px">
            <el-form-item label="标题">
              <el-input v-model="announceForm.title" placeholder="请输入公告标题" />
            </el-form-item>
            <el-form-item label="内容">
              <div ref="editorRoot" class="editor-root" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="submitAnnouncement">提交</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </template>

      <el-pagination
        v-if="activeMenu !== 'announce'"
        style="margin-top: 20px"
        layout="prev, pager, next"
        :total="total"
        :page-size="pageSize"
        :current-page="currentPage"
        @current-change="handlePageChange"
      />
    </div>

    <el-dialog v-model="showUserEdit" title="编辑用户" width="620px">
      <el-form :model="userEditForm" label-width="90px">
        <el-form-item label="用户名"><el-input v-model="userEditForm.username" /></el-form-item>
        <el-form-item label="邮箱"><el-input v-model="userEditForm.email" /></el-form-item>
        <el-form-item label="签名"><el-input v-model="userEditForm.signature" /></el-form-item>
        <el-form-item label="手机号"><el-input v-model="userEditForm.contactPhone" /></el-form-item>
        <el-form-item label="微信号"><el-input v-model="userEditForm.wechatId" /></el-form-item>
        <el-form-item label="住址"><el-input v-model="userEditForm.dormBuilding" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showUserEdit = false">取消</el-button>
        <el-button type="primary" @click="submitUserEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, nextTick, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import Editor from '@toast-ui/editor'
import '@toast-ui/editor/dist/toastui-editor.css'

const router = useRouter()
const userStore = useUserStore()
const activeMenu = ref(localStorage.getItem('adminActiveMenu') || 'review')
const currentPage = ref(1)
const pageSize = 10
const total = ref(0)
const searchQuery = ref('')

const reviewList = ref([])
const goodsList = ref([])
const users = ref([])

const announceForm = ref({ title: '' })
const editorRoot = ref(null)
let editorInstance = null

const showUserEdit = ref(false)
const userEditForm = ref({ id: null, username: '', email: '', signature: '', contactPhone: '', wechatId: '', dormBuilding: '' })

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` })

const statusText = (status) => ({ 0: '待审核', 1: '在售', 2: '交易中', 3: '已售出', 4: '已下架' }[status] || '未知')
const statusTag = (status) => ({ 0: 'warning', 1: 'success', 2: '', 3: 'info', 4: 'danger' }[status] || 'info')

const resetSearch = () => {
  searchQuery.value = ''
  currentPage.value = 1
  fetchByMenu()
}

const handlePageChange = (p) => {
  currentPage.value = p
  fetchByMenu()
}

const handleMenuClick = async (key) => {
  activeMenu.value = key
  localStorage.setItem('adminActiveMenu', key)
  currentPage.value = 1
  searchQuery.value = ''
  await fetchByMenu()
}

const fetchByMenu = async () => {
  if (activeMenu.value === 'review') return fetchReview()
  if (activeMenu.value === 'goods') return fetchGoods()
  if (activeMenu.value === 'users') return fetchUsers()
  if (activeMenu.value === 'announce') {
    await nextTick()
    initEditor()
  }
}

const fetchReview = async () => {
  const params = new URLSearchParams({ page: currentPage.value, size: pageSize })
  if (searchQuery.value.trim()) params.set('keyword', searchQuery.value.trim())
  const url = searchQuery.value.trim() ? `/api/admin/checkGoods/search?${params}` : `/api/admin/checkGoods/page?${params}`
  const res = await fetch(url, { headers: authHeaders() })
  const json = await res.json()
  if (json.code === 200) {
    reviewList.value = json.data?.records || []
    total.value = json.data?.total || 0
  } else ElMessage.error(json.message || '加载失败')
}

const fetchGoods = async () => {
  const params = new URLSearchParams({ page: currentPage.value, size: pageSize })
  if (searchQuery.value.trim()) params.set('keyword', searchQuery.value.trim())
  const url = searchQuery.value.trim() ? `/api/admin/goods/search?${params}` : `/api/admin/goods/page?${params}`
  const res = await fetch(url, { headers: authHeaders() })
  const json = await res.json()
  if (json.code === 200) {
    goodsList.value = json.data?.records || []
    total.value = json.data?.total || 0
  } else ElMessage.error(json.message || '加载失败')
}

const fetchUsers = async () => {
  const params = new URLSearchParams({ page: currentPage.value, size: pageSize })
  if (searchQuery.value.trim()) params.set('keyword', searchQuery.value.trim())
  const url = searchQuery.value.trim() ? `/api/admin/userSearch?${params}` : `/api/admin/userPage?${params}`
  const res = await fetch(url, { headers: authHeaders() })
  const json = await res.json()
  if (json.code === 200) {
    users.value = json.data?.records || []
    total.value = json.data?.total || 0
  } else ElMessage.error(json.message || '加载失败')
}

const approveGoods = async (id) => {
  const res = await fetch('/api/admin/checkGoods/approve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ id })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('审核通过')
    fetchReview()
  } else ElMessage.error(json.message || '操作失败')
}

const rejectGoods = async (id) => {
  const res = await fetch('/api/admin/checkGoods/reject', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ id })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('已驳回并下架')
    fetchReview()
  } else ElMessage.error(json.message || '操作失败')
}

const takedownGoods = async (id) => {
  const res = await fetch('/api/admin/goods/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ id })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('商品已下架')
    fetchGoods()
  } else ElMessage.error(json.message || '操作失败')
}

const restoreGoods = async (id) => {
  const res = await fetch('/api/admin/goods/restore', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ id })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('商品已恢复')
    fetchGoods()
  } else ElMessage.error(json.message || '操作失败')
}

const toggleFeatured = async (id) => {
  const res = await fetch('/api/admin/goods/toggleFeatured', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ id })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success(json.message || '操作成功')
    fetchGoods()
  } else ElMessage.error(json.message || '操作失败')
}

const setAdmin = async (username) => {
  const res = await fetch('/api/admin/makeAdmin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ username })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('已设为管理员')
    fetchUsers()
  } else ElMessage.error(json.message || '操作失败')
}

const unsetAdmin = async (username) => {
  const res = await fetch('/api/admin/unsetAdmin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ username })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('已取消管理员')
    fetchUsers()
  } else ElMessage.error(json.message || '操作失败')
}

const banUser = async (username) => {
  const res = await fetch('/api/admin/ban', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ username })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('用户已封禁')
    fetchUsers()
  } else ElMessage.error(json.message || '操作失败')
}

const unbanUser = async (username) => {
  const res = await fetch('/api/admin/unban', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ username })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('用户已解封')
    fetchUsers()
  } else ElMessage.error(json.message || '操作失败')
}

const goToRealGoodsEdit = (id, fromMenu = 'goods') => {
  localStorage.setItem('adminActiveMenu', fromMenu)
  router.push(`/goods/edit/${id}?admin=1&from=${fromMenu}`)
}

const goToGoodsView = (id, fromMenu = 'review') => {
  localStorage.setItem('adminActiveMenu', fromMenu)
  router.push(`/goods/${id}?admin=1&from=${fromMenu}`)
}

const openUserEdit = (row) => {
  userEditForm.value = {
    id: row.id,
    username: row.username || '',
    email: row.email || '',
    signature: row.signature || '',
    contactPhone: row.contactPhone || '',
    wechatId: row.wechatId || '',
    dormBuilding: row.dormBuilding || ''
  }
  showUserEdit.value = true
}

const submitUserEdit = async () => {
  const res = await fetch('/api/admin/user/update', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(userEditForm.value)
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('用户信息已更新')
    showUserEdit.value = false
    fetchUsers()
  } else ElMessage.error(json.message || '保存失败')
}

const initEditor = () => {
  if (!editorRoot.value || editorInstance) return
  editorInstance = new Editor({
    el: editorRoot.value,
    height: '360px',
    initialEditType: 'markdown',
    previewStyle: 'vertical',
    hideModeSwitch: true,
    hooks: {
      addImageBlobHook: async (blob, callback) => {
        const formData = new FormData()
        formData.append('file', blob)
        const res = await fetch('/api/upload', { method: 'POST', body: formData })
        const json = await res.json()
        if (json.url) callback(json.url, blob.name)
      }
    }
  })
}

const submitAnnouncement = async () => {
  const title = announceForm.value.title.trim()
  const content = editorInstance?.getMarkdown()?.trim()
  if (!title || !content) {
    ElMessage.warning('标题和内容不能为空')
    return
  }

  const res = await fetch('/api/admin/announce', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ title, content })
  })
  const json = await res.json()
  if (json.code === 200) {
    ElMessage.success('公告发布成功')
    announceForm.value.title = ''
    editorInstance?.setMarkdown('')
  } else ElMessage.error(json.message || '发布失败')
}

watch(activeMenu, async (val, oldVal) => {
  if (oldVal === 'announce' && editorInstance) {
    editorInstance.destroy()
    editorInstance = null
  }
  await fetchByMenu()
  if (val === 'announce') {
    await nextTick()
    initEditor()
  }
})

onMounted(async () => {
  await fetchByMenu()
  if (activeMenu.value === 'announce') {
    await nextTick()
    initEditor()
  }
})
</script>

<style scoped>
.admin-dashboard {
  display: flex;
  min-height: 100vh;
  background: linear-gradient(180deg, #f6f9ff 0%, #f1f5fb 100%);
}
.sidebar {
  width: 230px;
  border-right: 1px solid #e6edf8;
  background: #ffffff;
  box-shadow: 4px 0 14px rgba(15, 23, 42, 0.04);
}
.sidebar :deep(.el-menu-item) {
  height: 48px;
  line-height: 48px;
  font-weight: 600;
}
.sidebar :deep(.el-menu-item.is-active) {
  color: #1d4ed8;
  background: #eef4ff;
  border-right: 3px solid #2563eb;
}
.main-content {
  flex: 1;
  padding: 22px;
  overflow-y: auto;
}
.main-content h2 {
  margin: 6px 0 14px;
  font-size: 22px;
  color: #1f2937;
}
.top-actions {
  margin-bottom: 14px;
}
.search-container {
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border: 1px solid #e6edf8;
  border-radius: 12px;
  background: #fff;
}
.main-content :deep(.el-table) {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
}
.main-content :deep(.el-table__header th) {
  background: #f8fbff;
  color: #334155;
  font-weight: 700;
}
.main-content :deep(.el-dialog) {
  border-radius: 14px;
}
.editor-root {
  width: 100%;
  border: 1px solid #e6edf8;
  border-radius: 10px;
  overflow: hidden;
}
</style>
