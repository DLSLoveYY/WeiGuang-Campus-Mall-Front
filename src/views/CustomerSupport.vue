<template>
  <div class="support-page">
    <div class="support-body">
      <div class="faq-panel">
        <div class="section-title">常见问题分类</div>
        <div class="section-subtitle">点击问题即可生成标准回复，引导你快速自助处理。</div>
        <div class="faq-tabs">
          <button
            v-for="tab in faqTabs"
            :key="tab"
            type="button"
            :class="['faq-tab', { active: activeTab === tab }]"
            @click="activeTab = tab"
          >
            {{ tab }}
          </button>
        </div>
        <div class="faq-list">
          <div
            v-for="item in filteredFaqs"
            :key="item.id"
            class="faq-item"
            @click="sendFaq(item)"
          >
            <div class="faq-question">{{ item.question }}</div>
            <div class="faq-desc">{{ item.summary }}</div>
          </div>
        </div>
      </div>

      <div class="chat-panel">
        <div class="section-title">自动回复客服</div>
        <div class="chat-card">
          <div class="chat-meta">
            <div class="meta-name">
              微光客服助手
              <span v-if="aiMode" class="ai-tag">AI</span>
            </div>
            <div class="meta-desc">
              <span>{{ aiMode ? 'AI 智能回答（基于商城规则）' : '关键词自动回复' }} · 人工处理支持工单提交</span>
              <el-switch
                v-model="aiMode"
                :disabled="aiLoading"
                active-text="AI 模式"
                inactive-text="基础模式"
                inline-prompt
                style="margin-left: 10px;"
              />
            </div>
          </div>

          <div class="chat-stream" ref="chatStreamRef">
            <div
              v-for="msg in messages"
              :key="msg.id"
              :class="['chat-bubble', msg.role]"
            >
              <div class="bubble-role">{{ msg.role === 'user' ? '我' : (msg.ai ? '客服(AI)' : '客服') }}</div>
              <div v-if="msg.loading" class="bubble-text typing">
                <span class="dot"></span><span class="dot"></span><span class="dot"></span>
              </div>
              <div v-else class="bubble-text" v-html="msg.content"></div>
              <div class="bubble-time">{{ msg.time }}</div>
            </div>
          </div>

          <div class="quick-actions">
            <div class="quick-title">快捷入口</div>
            <div class="quick-list">
              <button v-for="quick in quickActions" :key="quick" type="button" @click="sendQuick(quick)">
                {{ quick }}
              </button>
            </div>
          </div>

          <div class="chat-input">
            <el-input
              ref="inputRef"
              v-model="inputText"
              type="textarea"
              :rows="3"
              maxlength="200"
              show-word-limit
              placeholder="描述你的问题，例如：订单一直显示交易中怎么办？"
              @keyup.enter.exact.prevent="sendMessage"
            />
            <div class="input-actions">
              <el-button plain :disabled="aiLoading" @click="resetChat">清空对话</el-button>
              <el-button type="primary" :loading="aiLoading" @click="sendMessage">发送</el-button>
            </div>
          </div>
        </div>

        <div class="support-tips">
          <div class="section-title">需要人工客服？</div>
          <ol>
            <li>先在自动回复中选择问题类型，获取标准处理指引。</li>
            <li>涉及退款/争议请准备订单号、聊天记录与图片证据。</li>
            <li>若问题仍未解决，请通过“客服工单”提交人工处理。</li>
          </ol>
          <el-button class="ticket-btn" @click="goTicket">进入客服工单</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { aiSupportChatApi } from '@/api/ai'

const router = useRouter()
const inputRef = ref(null)
const chatStreamRef = ref(null)
const inputText = ref('')
const activeTab = ref('订单')
const aiMode = ref(true)
const aiLoading = ref(false)

const faqTabs = ['订单', '退款/争议', '支付/余额', '面交/物流', '账号安全', '信用/举报']

const faqList = [
  {
    id: 1,
    category: '订单',
    question: '订单一直显示交易中怎么办？',
    summary: '确认买家/卖家是否已完成确认收货或发货。',
    answer: `请先确认：
  1. 卖家是否已点击“发货/移交”。
  2. 买家是否已点击“确认收货”。
  若双方已完成操作但状态未更新，请在客服工单中提交订单号，我们将人工核实。`
  },
  {
    id: 2,
    category: '订单',
    question: '如何取消订单？',
    summary: '未发货/未面交前可取消，已发货需走退款。',
    answer: `订单在未发货/未面交前可直接取消。
  若卖家已发货或已移交，请在订单详情里发起退款申请，并填写原因与证据。`
  },
  {
    id: 3,
    category: '退款/争议',
    question: '发起退款需要提供什么材料？',
    summary: '建议准备聊天记录、商品照片或快递面单。',
    answer: `建议准备以下材料：
  - 订单号
  - 问题照片/视频
  - 双方沟通记录
  - 快递单号（如有）
  材料越完整，处理越快。`
  },
  {
    id: 4,
    category: '退款/争议',
    question: '争议处理多久能出结果？',
    summary: '通常 24-48 小时，复杂案件会更长。',
    answer: `一般 24-48 小时内给出处理结果。
  如遇复杂情况或需补充材料，会通过通知中心提醒。`
  },
  {
    id: 5,
    category: '支付/余额',
    question: '余额充值成功但余额未更新？',
    summary: '建议先刷新余额或稍等 3-5 分钟。',
    answer: `建议先在个人中心点击“刷新余额”。
  若 3-5 分钟仍未更新，请提供充值时间与金额。`
  },
  {
    id: 6,
    category: '支付/余额',
    question: '退款多久到账？',
    summary: '原路退回，1-3 个工作日到账。',
    answer: `退款将原路退回，通常 1-3 个工作日到账。
  如超时未到，请提供订单号与退款截图。`
  },
  {
    id: 7,
    category: '面交/物流',
    question: '面交地点如何修改？',
    summary: '可在订单详情修改或双方私信确认。',
    answer: `建议双方先私信确认新的面交地点。
  如需修改订单信息，请在订单详情中更新面交地址。`
  },
  {
    id: 8,
    category: '面交/物流',
    question: '邮寄后如何填写物流信息？',
    summary: '订单详情页填写快递公司与单号。',
    answer: `在订单详情页点击“填写物流”，选择快递公司并输入单号。
  填写后买家可实时查看物流信息。`
  },
  {
    id: 9,
    category: '账号安全',
    question: '账号被盗怎么办？',
    summary: '立即修改密码并在工单里提交申诉。',
    answer: `请立即修改密码，并提交客服工单说明情况。
  我们会协助冻结异常交易并核实身份。`
  },
  {
    id: 10,
    category: '信用/举报',
    question: '如何举报违规商品/用户？',
    summary: '在商品详情或用户主页点击举报。',
    answer: `请在商品详情或用户主页点击“举报”，填写违规原因并上传证据。
平台会在 24 小时内处理。`
  }
]

const faqJumpHint = {
  1: { text: '若仍无法恢复，请前往订单中心查看最新状态，必要时提交客服工单。', links: [{ label: '订单中心', route: '/order' }, { label: '客服工单', route: '/customer-service' }] },
  2: { text: '您可以前往订单中心按照上述流程发起退款申请。', links: [{ label: '订单中心', route: '/order' }] },
  3: { text: '材料准备好后，可在订单中心提交退款或争议申请。', links: [{ label: '订单中心', route: '/order' }] },
  4: { text: '若需要人工跟进，可前往客服工单提交补充说明。', links: [{ label: '客服工单', route: '/customer-service' }] },
  5: { text: '建议进入个人中心刷新余额信息。', links: [{ label: '个人中心', route: '/profile' }] },
  6: { text: '可在订单中心查看退款进度。', links: [{ label: '订单中心', route: '/order' }] },
  7: { text: '可在订单中心更新面交地址或备注。', links: [{ label: '订单中心', route: '/order' }] },
  8: { text: '可在订单中心填写快递公司与单号。', links: [{ label: '订单中心', route: '/order' }] },
  9: { text: '建议先前往个人中心修改密码，并在客服工单说明情况。', links: [{ label: '个人中心', route: '/profile' }, { label: '客服工单', route: '/customer-service' }] },
  10: { text: '如需进一步处理，可前往客服工单提交举报说明。', links: [{ label: '客服工单', route: '/customer-service' }] }
}

const faqKeywordMap = {
  1: ['交易中', '订单', '状态', '确认收货', '发货', '移交'],
  2: ['取消', '订单', '退款', '退货'],
  3: ['退款', '退货', '材料', '证据', '聊天记录', '照片'],
  4: ['争议', '处理', '多久', '时间', '结果', '补充材料'],
  5: ['余额', '充值', '到账', '未更新', '刷新'],
  6: ['退款', '到账', '多久', '原路'],
  7: ['面交', '地点', '修改', '地址'],
  8: ['物流', '快递', '单号', '填写'],
  9: ['账号', '盗', '密码', '封禁', '冻结'],
  10: ['举报', '违规', '诈骗', '虚假']
}

const quickActions = [
  '订单状态异常',
  '退款进度查询',
  '余额/充值问题',
  '面交/物流问题',
  '账号安全问题',
  '举报违规'
]

const formatTime = (time) => {
  const date = new Date(time)
  return date.toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' })
}

const messages = ref([
  {
    id: 1,
    role: 'bot',
    content: '你好，我是微光客服助手。默认已开启 AI 智能回答，你可以直接描述问题，也可以点击下方快捷入口或常见问题。',
    time: formatTime(new Date())
  }
])

const filteredFaqs = computed(() => faqList.filter(item => item.category === activeTab.value))

const focusInput = () => {
  nextTick(() => {
    if (inputRef.value?.focus) inputRef.value.focus()
  })
}

const openFaqTab = (tab) => {
  activeTab.value = tab
  nextTick(() => {
    scrollChatToBottom()
  })
}

const sendFaq = (item) => {
  appendMessage('user', item.question)
  if (aiMode.value) {
    respondWithAi(item.question)
  } else {
    appendMessage('bot', formatAnswer(item.answer) + buildInlineJump(item.id))
  }
}

const sendQuick = (text) => {
  appendMessage('user', text)
  if (aiMode.value) {
    respondWithAi(text)
  } else {
    const { reply, actions } = autoReply(text)
    appendMessage('bot', formatAnswer(reply) + buildInlineJump(actions))
  }
}

const sendMessage = () => {
  const text = inputText.value.trim()
  if (!text) return
  if (aiLoading.value) return
  appendMessage('user', text)
  inputText.value = ''
  if (aiMode.value) {
    respondWithAi(text)
  } else {
    const { reply, actions } = autoReply(text)
    appendMessage('bot', formatAnswer(reply) + buildInlineJump(actions))
  }
}

const resetChat = () => {
  messages.value = [
    {
      id: Date.now(),
      role: 'bot',
      content: '对话已清空。请告诉我你遇到的问题。',
      time: formatTime(new Date())
    }
  ]
}

const autoReply = (text) => {
  const lower = text.toLowerCase()
  if (matchKeywords(lower, ['退款', '退货', '退回', '赔付', '争议'])) {
    return {
      reply: `退款/争议建议：
1. 在订单详情发起退款或争议。
2. 上传聊天记录与问题图片。
3. 若 48 小时未处理，请提交客服工单。`
      ,
      actions: 3
    }
  }
  if (matchKeywords(lower, ['订单', '交易中', '取消', '发货', '收货'])) {
    return {
      reply: `订单问题建议：
1. 确认买卖双方是否完成“发货/确认收货”。
2. 状态异常请提供订单号。
3. 需要人工介入可提交客服工单。`
      ,
      actions: 1
    }
  }
  if (matchKeywords(lower, ['余额', '充值', '提现', '支付'])) {
    return {
      reply: `支付/余额建议：
1. 刷新余额或稍等 3-5 分钟。
2. 提供充值时间与金额。
3. 如遇扣款未到账，请提交截图。`
      ,
      actions: 5
    }
  }
  if (matchKeywords(lower, ['物流', '快递', '面交', '地址'])) {
    return {
      reply: `面交/物流建议：
1. 面交请双方确认时间地点。
2. 邮寄需在订单填写快递公司与单号。
3. 物流异常请提供单号。`
      ,
      actions: 8
    }
  }
  if (matchKeywords(lower, ['账号', '封禁', '冻结', '密码', '盗号'])) {
    return {
      reply: `账号安全建议：
1. 立即修改密码。
2. 提交客服工单说明异常情况。
3. 我们会协助核实与处理。`
      ,
      actions: 9
    }
  }
  if (matchKeywords(lower, ['举报', '违规', '虚假', '诈骗'])) {
    return {
      reply: `举报建议：
1. 在商品详情或用户主页点击“举报”。
2. 上传相关证据。
3. 平台会在 24 小时内处理。`
      ,
      actions: 10
    }
  }
  return {
    reply: `我已收到你的问题。建议先描述订单号、问题发生时间、相关截图。
如果需要人工介入，请前往客服工单提交。`,
    actions: []
  }
}

const matchKeywords = (text, words) => words.some(word => text.includes(word))

const appendMessage = (role, content) => {
  const msg = {
    id: Date.now() + Math.random(),
    role,
    content,
    time: formatTime(new Date())
  }
  messages.value.push(msg)
  nextTick(scrollChatToBottom)
  return msg
}

const appendLoadingBot = () => {
  const msg = {
    id: Date.now() + Math.random(),
    role: 'bot',
    content: '',
    loading: true,
    ai: true,
    time: formatTime(new Date())
  }
  messages.value.push(msg)
  nextTick(scrollChatToBottom)
  return msg
}

const respondWithAi = async (text) => {
  // history 不包含当前这条用户消息（后端会把 message 作为最新一条加上去）
  const history = messages.value
    .filter(m => !m.loading)
    .slice(-9, -1)
    .map(m => ({ role: m.role, content: stripHtml(m.content) }))
  const placeholder = appendLoadingBot()
  aiLoading.value = true
  try {
    const res = await aiSupportChatApi(text, history)
    if (res?.code === 200 && res.data?.reply) {
      placeholder.loading = false
      const matched = findBestFaq(text)
      placeholder.content = formatAnswer(res.data.reply) + buildInlineJump(matched?.id)
      placeholder.ai = true
    } else {
      placeholder.loading = false
      placeholder.content = formatAnswer(res?.message || 'AI 暂时没有回应，建议切换到基础模式或提交客服工单。')
    }
  } catch (err) {
    placeholder.loading = false
    const msgText = err?.response?.data?.message || 'AI 服务暂时不可用，请稍后再试或切换到基础模式。'
    placeholder.content = formatAnswer(msgText)
    ElMessage.error(msgText)
  } finally {
    aiLoading.value = false
    nextTick(scrollChatToBottom)
  }
}

const buildInlineJump = (faqId) => {
  if (!faqId) return ''
  const hint = faqJumpHint[faqId]
  if (!hint || !Array.isArray(hint.links)) return ''
  let text = hint.text
  hint.links.forEach((link) => {
    text = text.replace(link.label, `<a class="inline-jump-link" href="${link.route}">${link.label}</a>`)
  })
  return `<div class="inline-jump">${text}</div>`
}

const findBestFaq = (text) => {
  if (!text) return null
  const content = String(text)
  let best = null
  let bestScore = 0
  faqList.forEach((item) => {
    const keywords = faqKeywordMap[item.id] || []
    const score = keywords.reduce((sum, key) => (content.includes(key) ? sum + 1 : sum), 0)
    if (score > bestScore) {
      bestScore = score
      best = item
    }
  })
  if (bestScore < 2) return null
  return { ...best }
}

const stripHtml = (html) => String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim()

const scrollChatToBottom = () => {
  if (!chatStreamRef.value) return
  chatStreamRef.value.scrollTop = chatStreamRef.value.scrollHeight
}

const formatAnswer = (text) => {
  return String(text)
    .replace(/\n/g, '<br />')
    .replace(/\d+\./g, (match) => `<strong>${match}</strong>`)
}

const goTicket = () => {
  router.push('/customer-service')
}
</script>

<style scoped>
.support-page {
  min-height: 100vh;
  padding: 28px 32px 36px;
  background: radial-gradient(circle at top, #fff6e5 0%, #f7f2ff 35%, #eaf0ff 100%);
  color: #1f2937;
  font-family: "Poppins", "PingFang SC", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif;
}
.support-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  gap: 24px;
}
.section-title {
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 12px;
  color: #1f2937;
}
.section-subtitle {
  margin-bottom: 16px;
  font-size: 13px;
  color: #64748b;
}
.faq-panel {
  background: #ffffff;
  border-radius: 18px;
  padding: 22px;
  border: 1px solid #e9e7ff;
  box-shadow: 0 10px 30px rgba(31, 41, 55, 0.08);
}
.faq-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}
.faq-tab {
  border: none;
  background: #f1f5ff;
  color: #1d4ed8;
  padding: 8px 14px;
  border-radius: 999px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}
.faq-tab.active {
  background: #1d4ed8;
  color: #fff;
}
.faq-list {
  display: grid;
  gap: 12px;
}
.faq-item {
  border-radius: 14px;
  padding: 12px 16px;
  border: 1px solid #eef2ff;
  background: #fdfdff;
  cursor: pointer;
  transition: all 0.2s ease;
}
.faq-item:hover {
  border-color: #c7d2fe;
  box-shadow: 0 12px 20px rgba(99, 102, 241, 0.12);
}
.faq-question {
  font-weight: 700;
  color: #111827;
  margin-bottom: 6px;
}
.faq-desc {
  font-size: 13px;
  color: #64748b;
}

.chat-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.chat-card {
  background: #fff;
  border-radius: 18px;
  border: 1px solid #e2e8f0;
  padding: 18px;
  box-shadow: 0 16px 32px rgba(15, 23, 42, 0.08);
}
.chat-meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 14px;
}
.meta-name {
  font-weight: 700;
}
.meta-desc {
  font-size: 12px;
  color: #94a3b8;
}
.chat-stream {
  background: #f8fafc;
  border-radius: 14px;
  padding: 14px;
  min-height: 260px;
  max-height: 320px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.chat-bubble {
  max-width: 80%;
  padding: 12px 14px;
  border-radius: 16px;
  background: #eef2ff;
  position: relative;
  box-shadow: 0 10px 20px rgba(30, 41, 59, 0.08);
}
.chat-bubble.user {
  align-self: flex-end;
  background: #1d4ed8;
  color: #fff;
}
.chat-bubble.bot {
  align-self: flex-start;
}
.bubble-role {
  font-size: 11px;
  opacity: 0.8;
  margin-bottom: 4px;
}
.bubble-time {
  font-size: 10px;
  opacity: 0.6;
  margin-top: 6px;
  text-align: right;
}
.inline-jump {
  margin-top: 8px;
  font-size: 13px;
  color: inherit;
}
.inline-jump-link {
  color: #2563eb;
  font-weight: 600;
  text-decoration: none;
  padding: 0 2px;
}
.inline-jump-link:hover {
  text-decoration: underline;
}

.quick-actions {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed #e2e8f0;
}
.quick-title {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 8px;
}
.quick-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.quick-list button {
  border: none;
  background: #f1f5f9;
  color: #1f2937;
  padding: 6px 12px;
  border-radius: 999px;
  cursor: pointer;
  font-size: 12px;
}
.quick-list button:hover {
  background: #e2e8f0;
}

.chat-input {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.input-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.support-tips {
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 16px;
  padding: 18px 20px;
}
.support-tips ol {
  margin: 0 0 12px 18px;
  padding: 0;
  line-height: 1.7;
}
.ticket-btn {
  width: 100%;
}

@media (max-width: 1100px) {
  .support-body {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .support-page {
    padding: 20px;
  }
  .chat-stream {
    max-height: 260px;
  }
  .chat-bubble {
    max-width: 100%;
  }
}

.ai-tag {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 6px;
  font-size: 11px;
  border-radius: 6px;
  background: linear-gradient(135deg, #6366f1, #22d3ee);
  color: #fff;
  vertical-align: middle;
}
.meta-desc {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bubble-text.typing {
  display: inline-flex;
  gap: 4px;
  padding: 4px 2px;
}
.bubble-text.typing .dot {
  width: 6px;
  height: 6px;
  background: #94a3b8;
  border-radius: 50%;
  animation: bubble-typing 1.1s infinite ease-in-out;
}
.bubble-text.typing .dot:nth-child(2) { animation-delay: 0.15s; }
.bubble-text.typing .dot:nth-child(3) { animation-delay: 0.3s; }
@keyframes bubble-typing {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}
</style>
