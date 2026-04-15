<template>
  <div class="admin-dashboard">
    <!-- 左侧导航栏 -->
    <el-menu class="sidebar" :default-active="activeMenu" @select="handleMenuClick">
      <el-menu-item index="review">人工审核</el-menu-item>
      <el-menu-item index="posts">帖子管理</el-menu-item>
      <el-menu-item index="announce">发布公告</el-menu-item>
    </el-menu>

    <!-- 右侧内容区域 -->
    <div class="main-content">
       <!-- 🔁 添加返回论坛主页按钮 -->
        <div style="margin-bottom: 20px;">
          <el-button type="primary" plain @click="router.push('/forum')">
            返回论坛主页
          </el-button>
        </div>
      <!-- 人工审核 -->
      <template v-if="activeMenu === 'review'">
        <h2>待人工审核的帖子</h2>
          <!-- 添加搜索框 -->
        <!-- 搜索框部分 - 简化版 -->
        <div class="search-container">
          <el-input
            v-model="searchQuery"
            placeholder="输入关键词搜索"
            style="width: 300px; margin-right: 10px;"
            @keyup.enter="searchPosts"
          />
          <el-button type="primary" @click="searchPosts">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>



        <el-table :data="checkPosts" border style="width: 100%">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="title" label="标题" />
          <el-table-column prop="author" label="作者" width="120" />
          <el-table-column prop="createTime" label="提交时间" width="180" />
          <el-table-column prop="riskLevel" label="风险等级" width="100" />
          <el-table-column label="操作" width="200">
            <template #default="{ row }">
                <el-button size="small" @click="viewPost(row.id, 'check')">查看</el-button>
                <el-button type="success" size="small" @click="approve(row.id)">通过</el-button>
                <el-button type="danger" size="small" @click="remove(row.id)">删除</el-button>

            </template>
          </el-table-column>
        </el-table>
        <el-pagination
          style="margin-top: 20px"
          layout="prev, pager, next"
          :total="total"
          :page-size="pageSize"
          :current-page="currentPage"
          @current-change="(p) => { currentPage = p; fetchData('review') }"
        />
      </template>
            <!-- 帖子管理 -->
      <template v-else-if="activeMenu === 'posts'">
        <h2>已发布的帖子</h2>
  
        <!-- 添加搜索框 -->
        <!-- 搜索框部分 - 简化版 -->
        <div class="search-container">
          <el-input
            v-model="searchQuery"
            placeholder="输入关键词搜索"
            style="width: 300px; margin-right: 10px;"
            @keyup.enter="searchPosts"
          />
          <el-button type="primary" @click="searchPosts">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>


        <el-table :data="posts" border style="width: 100%">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="title" label="标题" />
          <el-table-column prop="author" label="作者" width="120" />
          <el-table-column prop="createTime" label="发布时间" width="180" />
          <el-table-column label="操作" width="220">
            <template #default="{ row }">
                <el-button size="small" @click="viewPost(row.id)">查看</el-button>
                <el-button type="primary" size="small" @click="toggleFeatured(row.id, row.featured)">
                {{ row.featured ? '取消精华' : '设为精华' }}
                </el-button>
                <el-button type="danger" size="small" @click="deletePost(row.id)">删除</el-button>

            </template>
          </el-table-column>
        </el-table>
        <el-pagination
          style="margin-top: 20px"
          layout="prev, pager, next"
          :total="total"
          :page-size="pageSize"
          :current-page="currentPage"
          @current-change="(p) => { currentPage = p; fetchData('posts') }"
        />
      </template>

      <!-- 发布公告 -->
      <template v-else-if="activeMenu === 'announce'">
        <h2>发布公告</h2>
        <el-card>
          <el-form :model="form" label-width="60px">
            <el-form-item label="标题">
              <el-input v-model="form.title" placeholder="请输入公告标题" />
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


    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import Editor from '@toast-ui/editor'
import '@toast-ui/editor/dist/toastui-editor.css'

const router = useRouter()

const activeMenu = ref(localStorage.getItem('adminActiveMenu') || 'review')
const currentPage = ref(1)
const pageSize = 10
const total = ref(0)

const checkPosts = ref([])
const posts = ref([])
const users = ref([])

const boolText = (row, column, value) => (value ? '是' : '否')

const searchQuery = ref('')

// 4. 搜索方法
const searchPosts = async () => {
  if (!searchQuery.value.trim()) {
    ElMessage.warning('请输入搜索关键词')
    return
  }

  try {
    const params = new URLSearchParams({
      keyword: searchQuery.value,
      page: currentPage.value,
      size: pageSize
    });

    let url = ''
    if (activeMenu.value === 'review') {
      // ✅ 审核搜索路径已修改为 /api/checkPost/search
      url = `/api/checkPost/search?${params.toString()}`
    } else {
      // 帖子管理搜索路径保持不变
      url = `/api/nadmin/post/search?${params.toString()}`
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    })

    const res = await response.json()
    
    if (res.code === 200) {
      if (activeMenu.value === 'review') {
        checkPosts.value = res.data?.records || []
      } else {
        posts.value = res.data?.records || []
      }
      total.value = res.data?.total || 0
    } else {
      ElMessage.error(res.message || '搜索失败')
    }
  } catch (e) {
    console.error(e)
    ElMessage.error('搜索失败')
  }
}

const resetSearch = () => {
  searchQuery.value = ''
  currentPage.value = 1
  fetchData(activeMenu.value)
}

const form = ref({ title: '' })
const editorRoot = ref(null)
let editorInstance = null

const initEditor = () => {
  if (editorRoot.value && !editorInstance) {
    editorInstance = new Editor({
      el: editorRoot.value,
      height: '400px',
      initialEditType: 'markdown',
      previewStyle: 'vertical',
      hideModeSwitch: true,
      hooks: {
        addImageBlobHook: async (blob, callback) => {
          const formData = new FormData()
          formData.append('file', blob)
          const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
          })
          const json = await res.json()
          if (json.url) {
            callback(json.url, blob.name)
          } else {
            ElMessage.error('上传失败')
          }
        }
      }
    })
  }
}

const submitAnnouncement = async () => {
  const title = form.value.title.trim()
  const content = editorInstance?.getMarkdown()

  if (!title || !content) {
    ElMessage.warning('标题和内容不能为空')
    return
  }

  try {
    const res = await fetch('/api/nadmin/announce', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ title, content })
    })
    const json = await res.json()
    if (json.code === 200) {
      ElMessage.success('公告发布成功')
      form.value.title = ''
      editorInstance.setMarkdown('')
    } else {
      ElMessage.error(json.message || '发布失败')
    }
  } catch (err) {
    console.error('提交失败', err)
    ElMessage.error('服务器错误，发布失败')
  }
}

watch(activeMenu, async (val, oldVal) => {
  if (oldVal === 'announce' && editorInstance) {
    editorInstance.destroy()
    editorInstance = null
  }

  if (val === 'announce') {
    await nextTick()
    initEditor()
  } else {
    fetchData(val)
  }
})

const handleMenuClick = async (key) => {
  activeMenu.value = key
  localStorage.setItem('adminActiveMenu', key)
  currentPage.value = 1
  if (key !== 'announce') {
    await fetchData(key)
  }
}

// 3. 获取分页列表数据方法
const fetchData = async (type) => {
  let url = ''
  // ✅ 人工审核列表路径已修改为 /api/checkPost/page
  if (type === 'review') url = `/api/checkPost/page?page=${currentPage.value}&size=${pageSize}`
  // 帖子管理路径保持不变
  if (type === 'posts') url = `/api/nadmin/post/adminPage?page=${currentPage.value}&size=${pageSize}`

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    })
    const res = await response.json()
    if (res.code === 200 && res.data) {
      const { records, total: count } = res.data
      if (type === 'review') checkPosts.value = records
      if (type === 'posts') posts.value = records
      total.value = count
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (e) {
    console.error(e)
    ElMessage.error('服务器连接失败')
  }
}

onMounted(() => {
  if (activeMenu.value === 'announce') {
    nextTick(initEditor)
  } else {
    fetchData(activeMenu.value)
  }
})

// 1. 审核通过方法
const approve = async (id) => {
  try {
    // ✅ 路径已修改为 /api/checkPost/approve
    const res = await fetch('/api/checkPost/approve', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ id })
    })
    const json = await res.json()
    if (json.code === 200) {
      ElMessage.success('审核通过')
      fetchData('review')
    } else {
      ElMessage.error(json.message)
    }
  } catch (err) {
    ElMessage.error('操作失败')
  }
}

// 2. 审核驳回/删除方法 (触发存入 un_post)
const remove = async (id) => {
  try {
    // ✅ 路径已修改为 /api/checkPost/delete
    const res = await fetch('/api/checkPost/delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ id })
    })
    const json = await res.json()
    if (json.code === 200) {
      ElMessage.success('已驳回并移入违规记录')
      fetchData('review')
    } else {
      ElMessage.error(json.message)
    }
  } catch (err) {
    ElMessage.error('操作失败')
  }
}

const deletePost = async (id) => {
  try {
    const res = await fetch('/api/nadmin/post/delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ id })
    })
    const json = await res.json()
    if (json.code === 200) {
      ElMessage.success('已删除帖子')
      fetchData('posts')
    } else {
      ElMessage.error(json.message)
    }
  } catch (err) {
    ElMessage.error('操作失败')
  }
}

const toggleFeatured = async (id, currentStatus) => {
  try {
    const res = await fetch('/api/nadmin/post/toggleFeatured', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ id })
    })
    const json = await res.json()
    if (json.code === 200) {
      ElMessage.success(json.message)
      fetchData('posts')
    } else {
      ElMessage.error(json.message)
    }
  } catch (err) {
    ElMessage.error('操作失败')
  }
}

const viewPost = (id, mode = '') => {
  if (mode === 'check') {
    router.push(`/post/${id}?from=check`)
  } else {
    router.push(`/post/${id}`)
  }
}
</script>

<style scoped>
.search-container {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
}


.admin-dashboard {
  display: flex;
  height: 100vh;
}

.sidebar {
  width: 200px;
  border-right: 1px solid #ddd;
}

.main-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

.admin-dashboard {
  display: flex;
  height: 100vh;
}

.sidebar {
  width: 200px;
  border-right: 1px solid #ddd;
}

.main-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}
.editor-root {
  width: 100%;
  overflow: hidden;
}

.toastui-editor {
  width: 100% !important;
  box-sizing: border-box;
  max-height: 600px; /* 最大高度限制 */
  overflow-y: auto;
}

.toastui-editor-defaultTextLayer {
  min-height: 200px;
}

</style>
