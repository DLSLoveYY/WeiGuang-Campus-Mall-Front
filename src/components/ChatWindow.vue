<template>
  <el-dialog
    v-model="props.visible"
    :title="`与 ${targetUser.username || '...'} 的私信`"
    width="480px"
    :close-on-click-modal="false"
    @close="handleClose"
    class="chat-dialog"
  >
    <!-- 消息列表 -->
    <div class="msg-list" ref="msgListRef">
      <div v-if="loading" class="loading-tip">加载历史消息...</div>
      <div
        v-for="msg in messages"
        :key="msg.id || msg._localId"
        class="msg-row"
        :class="msg.senderId === myUserId ? 'msg-right' : 'msg-left'"
      >
        <el-avatar
          v-if="msg.senderId !== myUserId"
          :src="getAvatar(targetUser.avatar)"
          size="small"
          class="msg-avatar"
        />
        <div class="msg-bubble">{{ msg.content }}</div>
        <el-avatar
          v-if="msg.senderId === myUserId"
          :src="getAvatar(myAvatar)"
          size="small"
          class="msg-avatar"
        />
      </div>
      <div v-if="messages.length === 0 && !loading" class="empty-tip">发送第一条消息吧～</div>
    </div>

    <!-- 输入区 -->
    <div class="input-area">
      <el-input
        v-model="inputText"
        type="textarea"
        :autosize="{ minRows: 2, maxRows: 6 }"
        placeholder="输入消息..."
        :disabled="!connected"
        maxlength="500"
      />
      <el-button type="primary" @click="sendMsg" :disabled="!connected || !inputText.trim()">发送</el-button>
    </div>
    <div v-if="!connected" class="connect-tip">正在连接...</div>
  </el-dialog>
</template>

<script setup>
import { ref, watch, nextTick, onUnmounted, computed } from 'vue'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'
import { useUserStore } from '@/store/user'
import { toSockJsUrl, toStaticUrl } from '@/utils/url'

const props = defineProps({
  visible: { type: Boolean, required: true },
  targetUserId: { type: [Number, String], default: null }
})
const emit = defineEmits(['update:visible'])

const userStore = useUserStore()
const myUserId = computed(() => userStore.userId)
const myAvatar = computed(() => userStore.avatar)

const messages = ref([])
const inputText = ref('')
const loading = ref(false)
const connected = ref(false)
const targetUser = ref({ username: '', avatar: '' })
const msgListRef = ref(null)

let stompClient = null
let localIdCounter = 0

const getAvatar = (path) => {
  if (!path) return '/uploads/default-avatar.png'
  return toStaticUrl(path)
}

const scrollToBottom = async () => {
  await nextTick()
  if (msgListRef.value) {
    msgListRef.value.scrollTop = msgListRef.value.scrollHeight
  }
}

// 加载历史消息
const loadHistory = async () => {
  if (!props.targetUserId) return
  loading.value = true
  try {
    const res = await request.get(`/api/chat/history/${props.targetUserId}`)
    if (res.data.code === 200) {
      messages.value = res.data.data
      await scrollToBottom()
    }
  } catch (e) {
    ElMessage.error('加载历史消息失败')
  } finally {
    loading.value = false
  }
}

// 加载目标用户信息
const loadTargetUser = async () => {
  if (!props.targetUserId) return
  try {
    const res = await request.get(`/api/user/public-info/${props.targetUserId}`)
    targetUser.value = res.data
  } catch (e) { /* ignore */ }
}

// 建立 WebSocket 连接
const connectWs = () => {
  if (stompClient) return
  const token = localStorage.getItem('token')
  stompClient = new Client({
    webSocketFactory: () => new SockJS(toSockJsUrl('/ws')),
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 5000,
    onConnect: () => {
      connected.value = true
      // 订阅自己的私信队列
      stompClient.subscribe(
        `/user/${myUserId.value}/queue/messages`,
        (frame) => {
          const msg = JSON.parse(frame.body)
          // 去重：如果是自己发出的消息已经乐观添加，就跳过
          const exists = messages.value.some(
            m => m.id && m.id === msg.id
          )
          if (!exists) {
            messages.value.push(msg)
            scrollToBottom()
          }
        }
      )
    },
    onDisconnect: () => { connected.value = false },
    onStompError: () => { connected.value = false }
  })
  stompClient.activate()
}

const disconnectWs = () => {
  if (stompClient) {
    stompClient.deactivate()
    stompClient = null
    connected.value = false
  }
}

const sendMsg = () => {
  const content = inputText.value.trim()
  if (!content || !connected.value) return

  // 乐观更新：先展示自己的消息
  const localMsg = {
    _localId: ++localIdCounter,
    senderId: myUserId.value,
    receiverId: Number(props.targetUserId),
    content,
    createTime: new Date().toISOString()
  }
  messages.value.push(localMsg)
  scrollToBottom()
  inputText.value = ''

  stompClient.publish({
    destination: '/app/chat.send',
    body: JSON.stringify({ receiverId: Number(props.targetUserId), content })
  })
}

const handleClose = () => {
  emit('update:visible', false)
}

// 打开时初始化，关闭时断开
watch(() => props.visible, async (val) => {
  if (val) {
    messages.value = []
    await loadTargetUser()
    await loadHistory()
    connectWs()
  } else {
    disconnectWs()
  }
}, { immediate: true })

onUnmounted(() => {
  disconnectWs()
})
</script>

<style scoped>
.msg-list {
  height: 340px;
  overflow-y: auto;
  padding: 10px;
  background: #f8f9fa;
  border-radius: 8px;
  margin-bottom: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.loading-tip, .empty-tip, .connect-tip {
  text-align: center;
  color: #909399;
  font-size: 13px;
  padding: 20px 0;
}
.connect-tip { color: #e6a23c; margin-top: 6px; text-align: center; font-size: 12px; }
.msg-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.msg-right { flex-direction: row-reverse; }
.msg-avatar { flex-shrink: 0; }
.msg-bubble {
  max-width: 65%;
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
  background: #fff;
  border: 1px solid #ebeef5;
}
.msg-right .msg-bubble {
  background: #409EFF;
  color: #fff;
  border-color: #409EFF;
}
.input-area {
  display: flex;
  gap: 8px;
}
</style>
