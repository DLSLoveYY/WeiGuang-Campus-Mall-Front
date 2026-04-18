<template>
  <div class="post-detail-container" v-if="goods">
    <div class="top-actions">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item :to="{ path: '/' }">商城首页</el-breadcrumb-item>
        <el-breadcrumb-item>{{ goods.category || '未分类' }}</el-breadcrumb-item>
        <el-breadcrumb-item>商品详情</el-breadcrumb-item>
      </el-breadcrumb>
      <el-button type="info" @click="router.back()" size="small" plain style="margin-top: 15px;">
        返回上一页
      </el-button>
    </div>

    <div class="product-summary">
      <div class="product-image-box">
        <img :src="getFirstImage(goods) || '/default-placeholder.png'" alt="商品封面" class="main-image" />
      </div>

      <div class="product-info-box">
        <h1 class="product-title">
          <el-tag v-if="goods.isNotice || goods.is_notice" type="danger" size="small">公告</el-tag>
          <el-tag v-if="goods.isFeatured || goods.is_featured" type="warning" size="small">精选</el-tag>
          {{ goods.title }}
        </h1>

        <div class="product-price-panel">
          <div class="price-row">
            <span class="price-label">二手价</span>
            <span class="price-symbol">¥</span>
            <span class="price-current">{{ goods.price != null ? goods.price : '面议' }}</span>
            <span class="price-original" v-if="goods.originalPrice || goods.original_price">
              原价: ¥{{ goods.originalPrice || goods.original_price }}
            </span>
          </div>
        </div>

        <div class="product-attributes">
          <el-descriptions :column="1" size="small" border>
            <el-descriptions-item label="商品状态">
              <el-tag :type="getStatusType(goods.status)" size="small">{{ getStatusName(goods.status) }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="新旧程度">
              <el-tag type="warning" size="small">{{ goods.conditionLevel || goods.condition_level || '成色未知' }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="交易方式">
              <el-tag type="info" size="small">{{ goods.deliveryMethod || goods.delivery_method || '协商交易' }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="发布时间">
              {{ formatTime(goods.createTime || goods.create_time) }}
            </el-descriptions-item>
            <el-descriptions-item label="浏览热度">
              {{ goods.viewCount || goods.view_count || 0 }} 次浏览
            </el-descriptions-item>
          </el-descriptions>
          <el-descriptions :column="1" size="small" border>
          <el-descriptions-item label="剩余库存">
            <el-tag :type="goods.stock > 0 ? 'success' : 'danger'" size="small">
              {{ goods.stock }} 件
            </el-tag>
          </el-descriptions-item>

          <el-descriptions-item label="发布时间">
            {{ formatTime(goods.createTime || goods.create_time) }}
          </el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="seller-card">
          <el-avatar
            :src="getAvatarUrl(seller?.avatar || goods.sellerAvatar || goods.seller_avatar)"
            size="default"
            style="cursor: pointer;"
            @click="goToUser(goods.sellerId || goods.seller_id)"
          />
          <div class="seller-info-text">
            <div class="seller-name">{{ seller?.username || goods.sellerName || goods.seller_name || '匿名卖家' }}</div>
            <div class="seller-status">实名认证用户</div>
          </div>
          <el-button
            v-if="showFollowButton"
            :type="isFollowed ? 'default' : 'primary'"
            size="small"
            @click="toggleFollow"
            round
            plain
          >
            {{ isFollowed ? '已关注' : '+ 关注卖家' }}
          </el-button>
          <el-button
            v-if="showFollowButton"
            type="info"
            size="small"
            round
            plain
            @click="openChat"
          >
            发私信
          </el-button>
        </div>

        <div class="action-buttons">
          <el-button 
            type="danger" 
            size="large" 
            style="width: 150px;" 
            :disabled="goods.status !== 1 || goods.stock <= 0"
            @click="openOrderDialog"
          >
            {{ goods.stock > 0 ? (goods.status === 1 ? '立即购买' : '暂时无法购买') : '已售罄' }}
          </el-button>
          <el-button
            :icon="isFavorited ? 'el-icon-star-on' : 'el-icon-star-off'"
            :type="isFavorited ? 'warning' : 'default'"
            size="large"
            @click="handleFavorite"
          >
            {{ isFavorited ? '已收藏' : '加入收藏' }} ({{ goods.favoritesCount || goods.favorites_count || 0 }})
          </el-button>
        </div>
      </div>
    </div>

    <div class="product-detail-section">
      <div class="section-title">商品详情</div>
      <el-divider />
      <div class="content" v-html="htmlContent" />
    </div>

    <div class="comment-section">
      <div class="section-title" style="display: inline-block;">留言板</div>
      <el-button
        size="small"
        type="text"
        @click="() => { showOnlyAuthor = !showOnlyAuthor; currentPage = 1 }"
        style="margin-left: 10px;"
      >
        {{ showOnlyAuthor ? '查看全部留言' : '只看卖家回复' }}
      </el-button>

      <el-divider />
      <div v-if="nestedComments.length === 0" class="no-comments">暂无留言，快来问问细节吧~</div>

      <div class="comment-list">
        <div class="comment-item" v-for="(comment, index) in pagedTopLevelComments" :key="comment.id">
          <div class="comment-header">
            <el-avatar
              :src="getAvatarUrl(comment.user?.avatar)"
              size="large"
              style="cursor: pointer;"
              @click="goToUser(comment.user?.id)"
            />

            <div class="header-info">
              <strong>{{ comment.user?.username }}</strong>
              <el-tag v-if="comment.user?.username === (seller?.username || goods.sellerName || goods.seller_name)" type="danger" size="small" effect="plain" style="margin-left:5px;">卖家</el-tag>

              <el-button
                v-if="followStatusLoaded && userStore.userId != null && comment.user?.id && comment.user?.id !== userStore.userId"
                :type="followStatusMap[comment.user?.id] ? 'success' : 'primary'"
                size="small"
                plain
                @click="toggleFollowUser(comment.user?.id)"
                style="margin-left: 8px;"
              >
                {{ followStatusMap[comment.user?.id] ? '已关注' : '关注TA' }}
              </el-button>

              <div class="meta">
                #{{ index + 1 + (currentPage - 1) * pageSize }}楼 | {{ formatTime(comment.createTime || comment.create_time) }}
              </div>
            </div>
          </div>
          <div class="comment-body" v-html="marked.parse(comment.content)" />

          <div class="sub-meta">
            <el-button text size="small" class="reply-btn" @click="toggleReply(comment.id)">回复</el-button>
          </div>

          <div v-if="replyVisibleMap[comment.id]" class="reply-box">
            <div :ref="el => replyEditorRoots[comment.id] = el" class="editor-root" />
            <el-button size="small" type="primary" style="margin-top: 5px" @click="submitReply(comment.id)">提交回复</el-button>
          </div>

          <div v-if="comment.flatReplies?.length" class="sub-comment-box">
            <div class="sub-comment" v-for="reply in getDisplayReplies(comment)" :key="reply.id">
              <div class="sub-header">
                <el-avatar :src="getAvatarUrl(reply.user?.avatar)" size="small" style="cursor: pointer;" @click="goToUser(reply.user?.id)" />
                <strong>{{ reply.user?.username }}</strong>
                <el-tag v-if="reply.user?.username === (seller?.username || goods.sellerName || goods.seller_name)" type="danger" size="small" effect="plain" style="margin-left:5px;">卖家</el-tag>
                
                <span class="reply-text">
                  回复 {{ reply.replyTo?.username || '卖家' }}：
                  <i class="quoted">{{ extractPlainText(reply.replyTo?.content) }}</i>
                </span>
              </div>
              <div class="sub-body" v-html="marked.parse(reply.content)" />
              <div class="sub-meta">
                {{ formatTime(reply.createTime || reply.create_time) }}
                <el-button text size="small" class="reply-btn" @click="toggleReply(reply.id)">回复</el-button>
              </div>

              <div v-if="replyVisibleMap[reply.id]" class="reply-box">
                <div :ref="el => replyEditorRoots[reply.id] = el" class="editor-root" />
                <el-button size="small" type="primary" style="margin-top: 5px" @click="submitReply(reply.id)">提交回复</el-button>
              </div>
            </div>

            <div class="expand-btn" v-if="comment.flatReplies.length > 3 && !replyControlMap[comment.id]?.showAll">
              <el-button size="small" type="link" @click="toggleShowAll(comment.id)">
                展开全部 {{ comment.flatReplies.length }} 条回复
              </el-button>
            </div>
            <div class="pagination-controls" v-if="replyControlMap[comment.id]?.showAll">
              <el-button size="small" @click="changePage(comment.id, -1)" :disabled="replyControlMap[comment.id].page === 1">上一页</el-button>
              <el-button
                v-for="p in Math.ceil(comment.flatReplies.length / 5)"
                :key="p"
                size="small"
                :type="replyControlMap[comment.id].page === p ? 'primary' : 'default'"
                @click="jumpToPage(comment.id, p)"
              >{{ p }}</el-button>
              <el-button size="small" @click="changePage(comment.id, 1)" :disabled="replyControlMap[comment.id].page >= Math.ceil(comment.flatReplies.length / 5)">下一页</el-button>
              <el-button type="link" size="small" @click="toggleShowAll(comment.id)">收起</el-button>
            </div>
          </div>
        </div>
      </div>

      <div class="floor-pagination" v-if="totalPages > 1">
        <el-button size="small" :disabled="currentPage === 1" @click="currentPage--">上一页</el-button>
        <el-button v-for="p in totalPages" :key="p" size="small" :type="p === currentPage ? 'primary' : 'default'" @click="currentPage = p">{{ p }}</el-button>
        <el-button size="small" :disabled="currentPage === totalPages" @click="currentPage++">下一页</el-button>
      </div>
    </div>

    <div class="comment-box">
      <h4>给卖家留言</h4>
      <div ref="commentEditorRoot" class="editor-root" />
      <div class="reply-actions">
        <div>
          <el-button @click.stop="toggleEmoji" class="emoji-btn">😀 插入表情</el-button>
          <div v-if="showEmoji" ref="emojiWrapper" class="emoji-popover">
            <emoji-picker @select="onEmojiSelect" />
          </div>
        </div>
        <el-button type="primary" @click="submitComment">发送留言</el-button>
      </div>
    </div>
    <el-dialog title="确认订单" v-model="showOrderDialog" width="500px" append-to-body>
  <el-form :model="orderForm" label-width="80px">
    <el-form-item label="商品名称">
      <el-text truncated>{{ goods.title }}</el-text>
    </el-form-item>
    <el-form-item label="支付金额">
      <span style="color: #ff5000; font-size: 20px; font-weight: bold;">¥ {{ goods.price }}</span>
      <span style="font-size: 12px; color: #999; margin-left: 10px;">(含担保服务费)</span>
    </el-form-item>
    <el-form-item label="交易方式">
      <el-radio-group v-model="orderForm.deliveryMethod">
        <el-radio label="校园面交">校园面交</el-radio>
        <el-radio label="自提">自提</el-radio>
        <el-radio label="邮寄">邮寄</el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item label="备注信息">
      <el-input 
        v-model="orderForm.deliveryAddress" 
        type="textarea" 
        placeholder="请输入您的联系电话、微信号或收货地址"
      />
    </el-form-item>
  </el-form>
  <template #footer>
    <el-button @click="showOrderDialog = false">取 消</el-button>
    <el-button type="primary" :loading="submittingOrder" @click="handleCreateOrder">
      确认下单
    </el-button>
  </template>
</el-dialog>
  </div>

  <div v-else class="loading">
    <el-skeleton :rows="10" animated />
  </div>

</template>

<script setup>
import { ref, onMounted, nextTick, computed, reactive, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { marked } from 'marked'
import { useUserStore } from '@/store/user'
import Editor from '@toast-ui/editor'
import EmojiPicker from 'vue3-emoji-picker'
import 'vue3-emoji-picker/css'

const getStatusName = (val) => {
  const map = { 0: '审核中', 1: '在售中', 2: '已预订', 3: '已售出', 4: '违规下架' }
  return map[val] || '未知状态'
}
const getStatusType = (val) => {
  const map = { 0: 'info', 1: 'success', 2: 'warning', 3: 'info', 4: 'danger' }
  return map[val] || 'info'
}

const followStatusMap = ref({})
const loadingFollowMap = ref({})
const followStatusLoaded = ref(false)
const showEmoji = ref(false)
const emojiWrapper = ref(null)

const toggleEmoji = () => { showEmoji.value = !showEmoji.value }
const onEmojiSelect = (emoji) => {
  if (commentEditorInstance) { commentEditorInstance.insertText(emoji.i) }
  showEmoji.value = false
}

const goToUser = (userId) => {
  if (!userId) return
  if (Number(userId) === Number(userStore.userId)) { router.push('/profile') } 
  else { router.push(`/user/${userId}`) }
}

const replyEmojiVisibleMap = ref({})
const replyEmojiWrapperMap = ref({})
const toggleReplyEmoji = (commentId) => { replyEmojiVisibleMap.value[commentId] = !replyEmojiVisibleMap.value[commentId] }
const onReplyEmojiSelect = (emoji, commentId) => {
  const editor = replyEditorRefs.value[commentId]
  if (editor) { editor.insertText(emoji.i) }
  replyEmojiVisibleMap.value[commentId] = false
}

const handleClickOutside = (event) => {
  if (showEmoji.value && emojiWrapper.value && !emojiWrapper.value.contains(event.target)) {
    showEmoji.value = false
  }
  Object.keys(replyEmojiVisibleMap.value).forEach(commentId => {
    const wrapper = replyEmojiWrapperMap.value[commentId]
    if (replyEmojiVisibleMap.value[commentId] && wrapper && !wrapper.contains(event.target)) {
      replyEmojiVisibleMap.value[commentId] = false
    }
  })
}

const replyEditorRefs = ref({})
const replyEditorRoots = reactive({})
const commentEditorRoot = ref(null)
let commentEditorInstance = null
const nestedComments = ref([])

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const goods = ref(null)
const seller = ref(null) // 🚀 新增：保存卖家的独立信息
const htmlContent = ref('')

const mode = route.query.from || ''
const id = route.params.id
const replyVisibleMap = ref({})
const replyContentMap = ref({})
const replyControlMap = ref({})
const isFavorited = ref(false)
const favoriteKey = `favorited_goods_${id}`
const showOnlyAuthor = ref(false)
const currentPage = ref(1)
const pageSize = 10

// --- 购买流程相关变量 ---
const showOrderDialog = ref(false) // 控制弹窗显示
const submittingOrder = ref(false) // 防止重复提交
const orderForm = reactive({
  deliveryMethod: '校园面交', // 默认选中面交
  deliveryAddress: ''       // 联系方式或地址
})

// 打开购买弹窗
const openOrderDialog = () => {
  if (!userStore.token) {
    ElMessage.warning('请先登录后再购买')
    router.push('/login')
    return
  }
  // 不能买自己的东西
  if (Number(userStore.userId) === Number(goods.value.sellerId || goods.value.seller_id)) {
    ElMessage.warning('这是你自己发布的商品哦')
    return
  }
  showOrderDialog.value = true
}

const pagedTopLevelComments = computed(() => {
  const list = filteredTopLevelComments.value
  const start = (currentPage.value - 1) * pageSize
  return list.slice(start, start + pageSize)
})

const totalPages = computed(() => Math.ceil(filteredTopLevelComments.value.length / pageSize))

const handleFavorite = async () => {
  if (!userStore.token) { ElMessage.warning('请先登录'); return }
  try {
    const res = await fetch(`/api/goods/${id}/favorite`, { method: 'POST', headers: { Authorization: `Bearer ${userStore.token}` } })
    const json = await res.json()
    if (json.code === 200) {
      isFavorited.value = json.isFavorited
      goods.value.favoritesCount = json.count !== undefined ? json.count : (goods.value.favoritesCount || 0)
      if (isFavorited.value) {
        localStorage.setItem(favoriteKey, '1')
        ElMessage.success('收藏成功')
      } else {
        localStorage.removeItem(favoriteKey)
        ElMessage.success('已取消收藏')
      }
    } else { ElMessage.error(json.message || '操作失败') }
  } catch (err) { ElMessage.error('网络错误，操作失败') }
}

const getDisplayReplies = (comment) => {
  const replies = comment.flatReplies || []
  const control = replyControlMap.value[comment.id]
  if (!control) return replies.slice(0, 3)
  if (!control.showAll) return replies.slice(0, 3)
  const start = (control.page - 1) * 5
  return replies.slice(start, start + 5)
}

const toggleShowAll = (commentId) => {
  const control = replyControlMap.value[commentId] || { showAll: false, page: 1 }
  replyControlMap.value[commentId] = { ...control, showAll: !control.showAll, page: 1 }
}

const changePage = (commentId, delta) => {
  const control = replyControlMap.value[commentId]
  if (!control) return
  const totalPages = Math.ceil(nestedComments.value.find(c => c.id === commentId)?.flatReplies.length / 5)
  const newPage = Math.min(Math.max(1, control.page + delta), totalPages)
  replyControlMap.value[commentId].page = newPage
}

const jumpToPage = (commentId, page) => { replyControlMap.value[commentId].page = page }

const toggleReply = async (id) => {
  replyVisibleMap.value[id] = !replyVisibleMap.value[id]
  if (replyVisibleMap.value[id] && !replyEditorRefs.value[id]) {
    await nextTick()
    const el = replyEditorRoots[id]
    if (!el) return

    const instance = new Editor({
      el, height: '150px', initialEditType: 'markdown', previewStyle: 'tab', hideModeSwitch: true,
      hooks: {
        addImageBlobHook: async (blob, callback) => {
          const formData = new FormData()
          formData.append('file', blob)
          const res = await fetch('/api/upload', { method: 'POST', body: formData })
          const json = await res.json()
          if (json.url) { callback(`http://localhost:8080${json.url}`, blob.name) } 
          else { ElMessage.error(json.error || '上传失败') }
        }
      }
    })
    
    const pmView = instance.mdEditor?.view
    if (pmView && typeof pmView.dispatchTransaction === 'function') {
      const oldDispatch = pmView.dispatchTransaction.bind(pmView)
      pmView.dispatchTransaction = (tr) => {
        try { oldDispatch(tr) } 
        catch (err) { if (!(err instanceof RangeError && /mismatched transaction/.test(err.message))) throw err }
      }
    }
    replyEditorRefs.value[id] = instance
  }
}

const submitReply = async (parentId) => {
  const editor = replyEditorRefs.value[parentId]
  if (!editor) return ElMessage.error('回复编辑器未加载')
  const content = editor.getMarkdown()
  if (!content.trim()) return ElMessage.warning('回复内容不能为空')

  try {
    const res = await fetch('/api/comment/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userStore.token}` },
      body: JSON.stringify({ goodsId: id, parentId, content })
    })
    const json = await res.json()
    if (json.code === 200) {
      ElMessage.success('回复成功')
      replyContentMap.value[parentId] = ''
      replyVisibleMap.value[parentId] = false
      await loadNestedComments()
    } else { ElMessage.error(json.message) }
  } catch (err) { ElMessage.error('提交失败') }
}

const submitComment = async () => {
  if (!commentEditorInstance) return ElMessage.error('评论编辑器尚未加载')
  const content = commentEditorInstance.getMarkdown()
  if (!content.trim()) return ElMessage.warning('留言不能为空')

  try {
    const res = await fetch('/api/comment/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userStore.token}` },
      body: JSON.stringify({ goodsId: id, content }) 
    })
    const json = await res.json()
    if (json.code === 200) {
      ElMessage.success('留言成功')
      commentEditorInstance.setMarkdown('')
      await loadNestedComments()
    } else { ElMessage.error(json.message) }
  } catch (err) { ElMessage.error('留言提交失败') }
}

// 🚀 修改后的 loadGoods
const loadGoods = async () => {
  try {
    const res = await fetch(`/api/goods/detail/${id}`, { 
      headers: userStore.token ? { Authorization: `Bearer ${userStore.token}` } : {}
    })
    const json = await res.json()
    
    if (json.code === 200 || json.data) { 
      // 这一步拿到了 { goods: {...}, seller: {...}, isFavorited: ... }
      const data = json.data || json 
      console.log("加载到的数据结构:", data) 

      // ✅ 核心修复：精准取值！
      // 1. 把 data 里的 goods 对象赋值给 goods.value
      goods.value = data.goods 
      
      // 2. 把 data 里的 seller 对象赋值给 seller.value (不用再单独发 fetchSellerInfo 请求了！)
      seller.value = data.seller 
      
      // 3. 详情文本也要从 data.goods 里面取
      htmlContent.value = marked.parse(data.goods?.description || data.goods?.content || '')
      
      // 4. 获取收藏状态
      isFavorited.value = !!data.isFavorited

    } else { 
      ElMessage.error(json.message || '商品不存在') 
    }
  } catch (err) { 
    ElMessage.error('加载商品失败') 
  }
}


const loadNestedComments = async () => {
  if (mode === 'check') return 
  const res = await fetch(`/api/comment/flat?goodsId=${id}`)
  const json = await res.json()
  const flatList = json.data || json || []
  nestedComments.value = buildDisplayComments(flatList)
}

const buildDisplayComments = (comments) => {
  const commentMap = new Map()
  comments.forEach(c => commentMap.set(c.id, { ...c, replies: [] }))
  for (const comment of commentMap.values()) {
    if (comment.parentId && comment.parentId !== 0) {
      const parent = commentMap.get(comment.parentId)
      if (parent) {
        parent.replies.push(comment)
        comment.replyTo = { username: parent.user?.username || '楼主', content: parent.content }
      }
    }
  }

  const roots = []
  for (const comment of commentMap.values()) {
    if (!comment.parentId || comment.parentId === 0) {
      const flatReplies = []
      const dfs = (node) => {
        for (const reply of node.replies) { flatReplies.push(reply); dfs(reply) }
      }
      dfs(comment)
      comment.flatReplies = flatReplies
      comment._level = 1
      roots.push(comment)
      if (!replyControlMap.value[comment.id]) { replyControlMap.value[comment.id] = { showAll: false, page: 1 } }
    }
  }
  return roots
}

const topLevelComments = computed(() => nestedComments.value.filter(c => c._level === 1))

const formatTime = (timeStr) => timeStr ? timeStr.replace('T', ' ').slice(0, 19) : ''

// 🚀 核心修复：完善获取头像的逻辑
const getAvatarUrl = (path) => {
  if (!path) return 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png' // 默认头像
  if (path.startsWith('http')) return path
  return `http://localhost:8080${path.startsWith('/') ? path : '/' + path}`
}

// 🚀 核心修复：更健壮的封面图获取，强制加上 localhost:8080
const getFirstImage = (item) => {
  if (!item) return null;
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
        resultImg = imgs.split(',')[0]; // 如果不是 JSON 直接按逗号截取
      }
    }
  } else {
    // 从 description 中提取 markdown 图片
    const desc = item.description || item.content;
    if (desc) {
      const regex = /!\[.*?\]\((.*?)\)/;
      const match = desc.match(regex);
      if (match) resultImg = match[1];
    }
  }

  if (!resultImg) return null;
  // 如果是相对路径，给它强行加上后端端口
  if (!resultImg.startsWith('http')) {
    resultImg = `http://localhost:8080${resultImg.startsWith('/') ? resultImg : '/' + resultImg}`;
  }
  
  return resultImg;
}

const extractPlainText = (markdown) => {
  if (!markdown) return ''
  const stripped = markdown.replace(/!\[.*?\]\(.*?\)/g, '图片')
  return stripped.length > 30 ? stripped.slice(0, 30) + '...' : stripped
}

const filteredTopLevelComments = computed(() => {
  if (!showOnlyAuthor.value) return nestedComments.value
  const authorName = seller.value?.username || goods.value?.sellerName || goods.value?.seller_name
  return nestedComments.value.filter(c => c.user?.username === authorName)
})

const isFollowed = ref(false)
const showFollowButton = ref(false)

// 私信聊天
const openChat = () => {
  const sellerId = goods.value?.sellerId || goods.value?.seller_id
  if (!userStore.token) { ElMessage.warning('请先登录'); return }
  if (!sellerId) { ElMessage.warning('卖家信息暂不可用'); return }
  const image = getFirstImage(goods.value) || ''
  router.push({
    path: '/profile',
    query: {
      tab: 'messages',
      chatUserId: String(sellerId),
      fromGoodsId: String(id),
      fromGoodsTitle: goods.value?.title || '',
      fromGoodsPrice: goods.value?.price != null ? String(goods.value.price) : '',
      fromGoodsImage: image
    }
  })
}

const fetchFollowStatusForComments = async () => {
  const uniqueUserIds = new Set()
  nestedComments.value.forEach(comment => {
    const uid = comment.user?.id
    if (uid && uid !== userStore.userId) uniqueUserIds.add(uid)
    comment.flatReplies?.forEach(reply => {
      const rid = reply.user?.id
      if (rid && rid !== userStore.userId) uniqueUserIds.add(rid)
    })
  })

  for (const userId of uniqueUserIds) {
    if (!userId) continue
    try {
      const res = await fetch(`/api/follow/is-following/${userId}`, { headers: { Authorization: `Bearer ${userStore.token}` } })
      const json = await res.json()
      followStatusMap.value[userId] = json.following
    } catch (e) { followStatusMap.value[userId] = false }
  }
  followStatusLoaded.value = true
}

const toggleFollowUser = async (userId) => {
  if (!userId || userId === userStore.userId) return
  const followed = followStatusMap.value[userId]
  try {
    loadingFollowMap.value[userId] = true
    const res = await fetch(`/api/follow/${followed ? 'remove' : 'add'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userStore.token}` },
      body: JSON.stringify({ followeeId: userId })
    })
    if (res.ok) {
      followStatusMap.value[userId] = !followed
      ElMessage.success(followed ? '取消关注成功' : '关注成功')
    }
  } catch (e) {} finally { loadingFollowMap.value[userId] = false }
}

const fetchFollowStatus = async () => {
  const authorId = goods.value?.sellerId || goods.value?.seller_id
  const currentUserId = userStore.userId
  if (!userStore.token || !authorId || authorId === currentUserId) {
    showFollowButton.value = false; return
  }
  try {
    const res = await fetch(`/api/follow/is-following/${authorId}`, { headers: { Authorization: `Bearer ${userStore.token}` } })
    const json = await res.json()
    isFollowed.value = json.following === true
    showFollowButton.value = true
  } catch (e) { showFollowButton.value = false }
}

const toggleFollow = async () => {
  const authorId = goods.value?.sellerId || goods.value?.seller_id
  if (!authorId) return
  try {
    const method = isFollowed.value ? 'remove' : 'add'
    const res = await fetch(`/api/follow/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userStore.token}` },
      body: JSON.stringify({ followeeId: authorId })
    })
    if (res.ok) {
      isFollowed.value = !isFollowed.value
      ElMessage.success(isFollowed.value ? '关注成功' : '已取消关注')
    }
  } catch (e) {}
}

onMounted(async () => {
  document.addEventListener('click', handleClickOutside)
  await loadGoods()
  if (localStorage.getItem(favoriteKey)) { isFavorited.value = true }
  await loadNestedComments()

  await nextTick()
  if (commentEditorRoot.value) {
    commentEditorInstance = new Editor({
      el: commentEditorRoot.value, height: '200px', initialEditType: 'markdown', previewStyle: 'tab', hideModeSwitch: true, autofocus: false,
      hooks: {
        addImageBlobHook: async (blob, callback) => {
          const formData = new FormData()
          formData.append('file', blob)
          const res = await fetch('/api/upload', { method: 'POST', body: formData })
          const json = await res.json()
          if (json.url) { callback(`http://localhost:8080${json.url}`, blob.name) } 
          else { ElMessage.error(json.error || '上传失败') }
        }
      }
    })
  }
})

watchEffect(() => {
  const uid = userStore.userId
  const aid = goods.value?.sellerId || goods.value?.seller_id
  if (uid && aid) {
    fetchFollowStatus()
    fetchFollowStatusForComments()
  }
})
// 提交订单到后端并触发支付流程
const handleCreateOrder = async () => {
  if (!orderForm.deliveryAddress.trim()) {
    ElMessage.warning('请填写备注信息（联系方式或地址）')
    return
  }

  submittingOrder.value = true
  try {
    const res = await fetch('/api/order/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userStore.token}`
      },
      body: JSON.stringify({
        goodsId: id,
        deliveryMethod: orderForm.deliveryMethod,
        deliveryAddress: orderForm.deliveryAddress
      })
    })

    const json = await res.json()
    if (json.code === 200) {
      showOrderDialog.value = false 
      const orderId = json.data     
      
      // 🚀 核心优化：高仿收银台，支持双渠道支付
      ElMessageBox.confirm(
        `订单创建成功！<br/>需支付金额：<span style="color:#ff5000;font-size:24px;font-weight:bold;">¥${goods.value.price}</span>`,
        '模拟支付收银台',
        { 
          dangerouslyUseHTMLString: true,
          distinguishCancelAndClose: true, // 区分点击取消和点击右上角关闭
          confirmButtonText: '微信/支付宝', 
          cancelButtonText: '平台余额支付', 
          type: 'success',
          center: true,
          closeOnClickModal: false 
        }
      ).then(async () => {
        // 用户点击了【微信/支付宝】
        await executeImmediatePay(orderId, 'WECHAT')
      }).catch(async (action) => {
        // 用户点击了【余额支付】
        if (action === 'cancel') {
          await executeImmediatePay(orderId, 'BALANCE')
        } else {
          // 点击了右上角 X 或按了 ESC (稍后支付)
          ElMessage.info('订单已保存，请尽快前往订单中心完成支付')
          router.push('/order')
        }
      })
      
    } else {
      ElMessage.error(json.message || '下单失败')
    }
  } catch (err) {
    ElMessage.error('网络错误，请稍后再试')
  } finally {
    submittingOrder.value = false
  }
}

// 封装立即支付的网络请求
const executeImmediatePay = async (orderId, method) => {
  try {
    const payRes = await fetch(`/api/order/pay/${orderId}?method=${method}`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${userStore.token}` }
    })
    const payJson = await payRes.json()
    
    if (payJson.code === 200) {
       ElMessage.success(method === 'BALANCE' ? '余额支付成功！' : '微信/支付宝支付成功！')
    } else {
       ElMessage.error(payJson.message || '支付失败')
    }
  } catch (e) {
    ElMessage.error('支付请求异常')
  } finally {
    // 无论支付成功与否，都跳到订单列表让用户查看状态
    router.push('/order')
  }
}
</script>

<style scoped>
.post-detail-container {
  max-width: 1200px;
  margin: 40px auto;
  padding: 30px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  font-family: -apple-system, "Segoe UI", Roboto, sans-serif;
}

.top-actions {
  margin-bottom: 25px;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 15px;
}

.product-summary {
  display: flex;
  gap: 40px;
  margin-bottom: 40px;
}

.product-image-box {
  width: 450px;
  height: 450px;
  flex-shrink: 0;
  border-radius: 8px;
  overflow: hidden;
  background-color: #f8f9fa;
  border: 1px solid #eee;
  display: flex;
  align-items: center;
  justify-content: center;
}

.product-image-box .main-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.product-info-box {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
}

.product-title {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  line-height: 1.4;
  margin-bottom: 15px;
  margin-top: 0;
}

.product-price-panel {
  background: #fff8f6;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.price-row {
  color: #ff5000;
  display: flex;
  align-items: baseline;
}

.price-label { font-size: 14px; color: #666; margin-right: 15px; }
.price-symbol { font-size: 18px; font-weight: bold; }
.price-current { font-size: 32px; font-weight: bold; }
.price-original { font-size: 14px; color: #999; text-decoration: line-through; margin-left: 15px; }

.product-attributes {
  margin-bottom: 25px;
}

.seller-card {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background: #fafafa;
  border-radius: 8px;
  margin-bottom: 30px;
  border: 1px solid #eee;
}

.seller-info-text {
  margin-left: 15px;
  flex-grow: 1;
}

.seller-name { font-size: 16px; font-weight: bold; color: #333; }
.seller-status { font-size: 12px; color: #67c23a; margin-top: 4px; }

.action-buttons {
  display: flex;
  gap: 20px;
  margin-top: auto;
}

.product-detail-section {
  margin-top: 40px;
}

.section-title {
  font-size: 20px;
  font-weight: bold;
  color: #333;
  padding-left: 10px;
  border-left: 4px solid #ff5000;
  line-height: 1;
}

.content {
  font-size: 16px;
  line-height: 1.8;
  color: #444;
  margin-bottom: 30px;
  padding: 20px 0;
}

.content :deep(img) {
  max-width: 100%;
  display: block;
  margin: 15px auto;
  border-radius: 8px;
}

.comment-section { margin-top: 50px; }
.no-comments { color: #aaa; font-style: italic; margin: 20px 0; text-align: center; }
.comment-list { margin-top: 20px; }
.comment-item { padding: 20px; background: #fff; border: 1px solid #ebeef5; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.02); }
.comment-header { display: flex; align-items: center; gap: 12px; }
.header-info { display: flex; flex-direction: column; }
.meta { font-size: 12px; color: #999; margin-top: 4px; }
.comment-body { font-size: 15px; line-height: 1.6; color: #333; margin-top: 15px; white-space: pre-wrap; }
.comment-body :deep(img) { max-width: 400px; height: auto; display: block; margin: 10px 0; border-radius: 6px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); }
.sub-comment-box { margin-top: 15px; padding: 15px 20px; background: #f8f9fa; border-radius: 6px; }
.sub-comment { padding: 12px 0; border-bottom: 1px dashed #ebeef5; }
.sub-comment:last-child { border-bottom: none; }
.sub-header { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 8px; }
.reply-text { margin-left: 4px; color: #666; }
.quoted { color: #999; font-style: italic; background: #eee; padding: 2px 6px; border-radius: 4px; font-size: 12px; }
.sub-body { font-size: 14px; line-height: 1.6; color: #444; margin: 6px 0 6px 36px; }
.comment-box { margin-top: 40px; background: #fafafa; padding: 25px; border-radius: 8px; border: 1px solid #eee; }
.editor-root { margin-top: 15px; }
.sub-meta { font-size: 12px; color: #999; display: flex; justify-content: space-between; align-items: center; margin-top: 8px; margin-left: 36px; }
.reply-btn { margin-left: auto; color: #409EFF; cursor: pointer; }
.expand-btn { margin-top: 12px; text-align: center; }
.pagination-controls { margin-top: 15px; display: flex; justify-content: center; gap: 8px; }
.sub-body :deep(img) { max-width: 200px; max-height: 150px; display: block; margin: 10px 0; border-radius: 6px; object-fit: contain; }
.floor-pagination { margin-top: 30px; display: flex; justify-content: center; gap: 8px; }
.emoji-popover { position: absolute; z-index: 999; background: white; border: 1px solid #ddd; padding: 10px; border-radius: 8px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1); }
.reply-actions { margin-top: 15px; display: flex; justify-content: space-between; align-items: center; }

@media (max-width: 768px) {
  .product-summary { flex-direction: column; }
  .product-image-box { width: 100%; height: auto; aspect-ratio: 1; }
  .action-buttons { flex-direction: column; }
  .action-buttons .el-button { width: 100% !important; margin-left: 0 !important; margin-bottom: 10px; }
}
</style>