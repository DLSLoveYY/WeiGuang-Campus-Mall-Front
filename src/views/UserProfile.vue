<template>
  <div class="profile-layout">
    <el-menu
      class="profile-menu"
      :default-active="activeTab"
      @select="handleSelect"
    >
      <div class="menu-header">个人中心</div>
      <el-menu-item index="info">
        <el-icon><User /></el-icon>
        <span>我的档案</span>
      </el-menu-item>
      <el-menu-item index="edit">
        <el-icon><EditPen /></el-icon>
        <span>资料设置</span>
      </el-menu-item>
      <el-menu-item index="follow">
        <el-icon><Star /></el-icon>
        <span>关注卖家</span>
      </el-menu-item>
      <el-menu-item index="myposts">
        <el-icon><Goods /></el-icon>
        <span>我的闲置</span>
      </el-menu-item>
      <el-menu-item index="favorites">
        <el-icon><CollectionTag /></el-icon>
        <span>我的收藏</span>
      </el-menu-item>
      <el-menu-item index="messages">
        <el-icon><ChatDotRound /></el-icon>
        <span>私信</span>
        <span v-if="chatUnreadTotal > 0" class="menu-notify-badge">{{ chatUnreadTotal > 99 ? '99+' : chatUnreadTotal }}</span>
      </el-menu-item>
      <el-menu-item index="addresses">
        <el-icon><CollectionTag /></el-icon>
        <span>地址簿</span>
      </el-menu-item>
      <el-menu-item index="ledger">
        <el-icon><CollectionTag /></el-icon>
        <span>资金流水</span>
      </el-menu-item>
    </el-menu>

    <div class="profile-content">
      <div class="content-header" v-if="activeTab !== 'messages'">
        <h2 class="content-title">{{ getTabTitle(activeTab) }}</h2>
        <el-button type="primary" plain @click="goBack">
          <el-icon><ArrowLeft /></el-icon> 返回商城首页
        </el-button>
      </div>

      <div v-if="activeTab === 'info'" class="info-section">
        <div class="user-card">
          <img :src="getFullAvatarUrl(form.avatar) || '/uploads/default-avatar.png'" alt="头像" class="main-avatar" />
          <div class="user-brief">
            <h3>{{ form.username }}</h3>
            <p class="signature">{{ form.signature || '这个人很懒，还没写个性签名~' }}</p>
          </div>
          <div class="asset-brief">
            <div class="asset-item" style="align-items: flex-start;">
              <span class="asset-label">账户余额</span>
              <div style="display: flex; align-items: center; gap: 10px;">
                <span class="asset-value money">￥{{ accountBalance.availableBalance }}</span>
                <el-button type="primary" link size="small" @click="loadUserInfo" title="刷新余额">
                  <el-icon><Refresh /></el-icon>
                </el-button>
              </div>
              <div style="font-size: 12px; color: #909399; margin-top: 4px;">冻结金额：￥{{ accountBalance.frozenBalance }}</div>
              <div style="margin-top: 8px; display: flex; gap: 8px;">
                <el-button type="success" size="small" plain @click="showRechargeDialog = true">充值</el-button>
                <el-button type="warning" size="small" plain @click="showWithdrawDialog = true">提现</el-button>
              </div>
            </div>
            <div class="asset-item">
              <span class="asset-label">信用分</span>
              <span class="asset-value credit">{{ form.creditScore || 100 }}</span>
            </div>
          </div>
        </div>

        <el-descriptions class="detail-desc" title="基本信息" border :column="2">
          <el-descriptions-item label="邮箱地址">{{ form.email }}</el-descriptions-item>
          <el-descriptions-item label="性别">
            <el-tag :type="form.gender === '女' ? 'danger' : (form.gender === '男' ? '' : 'info')" size="small">
              {{ form.gender || '保密' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="年龄">{{ form.age != null ? form.age + ' 岁' : '保密' }}</el-descriptions-item>
          <el-descriptions-item label="社区积分">
            {{ form.points || 0 }} 
            <el-button type="primary" link size="small" @click="refreshPoints" :loading="isRefreshing">刷新</el-button>
          </el-descriptions-item>
        </el-descriptions>

        <el-descriptions class="detail-desc" title="交易联系方式 (仅交易对象可见)" border :column="2" style="margin-top: 20px;">
          <el-descriptions-item label="手机号码">{{ form.contactPhone || '未填写' }}</el-descriptions-item>
          <el-descriptions-item label="微信号">{{ form.wechatId || '未填写' }}</el-descriptions-item>
          <el-descriptions-item label="宿舍/住址" :span="2">{{ form.dormBuilding || '未填写 (建议填写以方便面交)' }}</el-descriptions-item>
        </el-descriptions>
      </div>

      <div v-if="activeTab === 'edit'" class="edit-section">
        <el-form :model="form" :rules="rules" ref="formRef" label-width="100px" class="edit-form">
          <el-form-item label="修改头像">
            <div class="avatar-upload-wrapper">
              <div class="avatar-preview" @click="triggerFileInput">
                <img v-if="form.avatar" :src="getFullAvatarUrl(form.avatar)" alt="头像预览" class="avatar-img" />
                <el-icon v-else class="avatar-placeholder"><Plus /></el-icon>
              </div>
              <div class="avatar-hint">点击更换头像</div>
              <input type="file" ref="fileInputRef" @change="handleAvatarChange" accept="image/*" style="display: none" />
            </div>
          </el-form-item>

          <el-divider content-position="left">基础信息</el-divider>
          
          <el-form-item label="用户名">
            <el-input v-model="form.username" placeholder="请输入新用户名" />
          </el-form-item>
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="form.email" placeholder="请输入邮箱" />
          </el-form-item>
          <el-form-item label="签名">
            <el-input v-model="form.signature" placeholder="写一句吸引买家的签名吧" />
          </el-form-item>
          
          <el-row>
            <el-col :span="12">
              <el-form-item label="性别">
                <el-select v-model="form.gender" placeholder="选择性别" style="width: 100%;">
                  <el-option label="男" value="男" />
                  <el-option label="女" value="女" />
                  <el-option label="其他" value="其他" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="年龄">
                <el-input-number v-model="form.age" :min="0" :max="120" style="width: 100%;" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-divider content-position="left">交易联系方式 (提高卖出概率)</el-divider>

          <el-form-item label="手机号码">
            <el-input v-model="form.contactPhone" placeholder="请输入手机号" />
          </el-form-item>
          <el-form-item label="微信号">
            <el-input v-model="form.wechatId" placeholder="请输入微信号" />
          </el-form-item>
          <el-form-item label="宿舍/住址">
            <div class="address-bind">
              <div class="profile-address-manual">
                <el-cascader
                  v-model="profileAddress.region"
                  :options="regionOptions"
                  :props="{ expandTrigger: 'hover', checkStrictly: false, emitPath: true, value: 'label', label: 'label' }"
                  clearable
                  filterable
                  style="width:100%;"
                  placeholder="请选择省/市/区"
                />
                <el-input v-model="profileAddress.detail" placeholder="例如：梅园1栋301 (方便买家面交)" />
              </div>
              <el-select
                v-model="selectedAddressId"
                clearable
                filterable
                :loading="addressLoading"
                placeholder="从地址簿选择"
                @change="applyAddressFromBook"
              >
                <el-option
                  v-for="addr in addressOptions"
                  :key="addr.id"
                  :label="formatAddressText(addr)"
                  :value="addr.id"
                />
              </el-select>
              <div class="address-actions">
                <el-button plain size="default" @click="applyDefaultAddress" :disabled="addressOptions.length === 0">使用默认地址</el-button>
                <el-button plain size="default" :loading="locatingDormAddress" @click="fillDormByCurrentLocation">定位填写当前地址</el-button>
              </div>
            </div>
          </el-form-item>

          <el-divider content-position="left">安全设置</el-divider>

          <el-form-item label="新密码" prop="password">
            <el-input v-model="form.password" type="password" placeholder="不修改请留空" show-password />
          </el-form-item>

          <el-form-item style="margin-top: 30px;">
            <el-button type="primary" size="large" @click="submit" style="width: 150px;">保存修改</el-button>
          </el-form-item>
        </el-form>
      </div>

      <div v-if="activeTab === 'follow'">
        <el-empty v-if="followingUsers.length === 0" description="您还没有关注任何卖家哦~" />
        <el-row :gutter="20" v-else>
          <el-col :span="8" v-for="user in followingUsers" :key="user.id">
            <el-card shadow="hover" @click="goToUser(user.id)" class="follow-card">
              <el-avatar :src="getFullAvatarUrl(user.avatar)" size="large" class="follow-avatar" />
              <div class="follow-info">
                <strong class="follow-name">{{ user.username }}</strong>
                <div class="follow-sig">{{ user.signature || '暂无签名' }}</div>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <div v-if="activeTab === 'myposts'">
        <el-empty v-if="myPosts.length === 0" description="你还没有发布闲置物品哦" />
        <div v-else class="product-grid">
          <div v-for="goods in myPosts" :key="goods.id" class="product-card" @click="goToPost(goods.id)">
            <div class="product-image-wrapper">
              <img :src="getFirstImage(goods)" alt="商品图片" class="product-image" />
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
                <span>发布时间 {{ formatTime(goods.createTime || goods.create_time) }}</span>
                <span>👀 {{ goods.viewCount || 0 }} | ❤️ {{ goods.favoritesCount || 0 }}</span>
              </div>

              <div class="product-actions" @click.stop>
                <el-button size="small" @click="goToPost(goods.id)">查看</el-button>
                <el-button size="small" type="primary" plain :disabled="goods.status !== 1" @click="editPost(goods.id)">编辑</el-button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activeTab === 'favorites'">
        <el-empty v-if="favoriteList.length === 0" description="还没有收藏任何宝贝哦，快去逛逛吧~">
          <el-button type="primary" @click="router.push('/shopping')">去商城逛逛</el-button>
        </el-empty>
        <div v-else class="product-grid">
          <div v-for="goods in favoriteList" :key="goods.id" class="product-card" @click="goToPost(goods.id)">
            <div class="product-image-wrapper">
              <img :src="getFirstImage(goods)" alt="商品图片" class="product-image" />
              <div v-if="goods.status === 3" class="sold-stamp">卖掉了</div>
            </div>

            <div class="product-info">
              <h3 class="product-title">{{ goods.title }}</h3>

              <div class="product-badges">
                <span v-if="isExcellentSeller(goods)" class="badge-credit">卖家信用优秀</span>
                <span v-for="(method, idx) in getDeliveryMethods(goods)" :key="`${goods.id}-fav-dm-${idx}`" class="badge-delivery">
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
                <el-button size="small" type="primary" plain @click="goToPost(goods.id)">查看详情</el-button>
                <el-button size="small" type="danger" plain @click="cancelFavorite(goods.id)">取消收藏</el-button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activeTab === 'ledger'" class="ledger-section">
        <el-table :data="ledgerList" border style="width: 100%;" empty-text="暂无流水记录">
          <el-table-column prop="bizType" label="业务类型" width="140" />
          <el-table-column prop="actionType" label="动作" width="120" />
          <el-table-column label="变动金额" width="140">
            <template #default="scope">
              <span :style="{ color: Number(scope.row.amount || 0) >= 0 ? '#67c23a' : '#f56c6c' }">
                {{ Number(scope.row.amount || 0) >= 0 ? '+' : '' }}{{ Number(scope.row.amount || 0).toFixed(2) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="变动后余额" width="160">
            <template #default="scope">{{ Number(scope.row.afterBalance || 0).toFixed(2) }}</template>
          </el-table-column>
          <el-table-column prop="bizNo" label="业务单号" min-width="180" show-overflow-tooltip />
          <el-table-column label="时间" width="180">
            <template #default="scope">{{ formatTime(scope.row.createTime) }}</template>
          </el-table-column>
        </el-table>
      </div>

      <div v-if="activeTab === 'addresses'" class="ledger-section">
        <AddressBookPanel @changed="handleAddressBookChanged" />
      </div>

      <div class="messages-header" v-if="activeTab === 'messages'">
        <h2 class="content-title">私信</h2>
        <div class="messages-header-actions">
          <el-button
            v-if="returnGoodsId"
            type="warning"
            plain
            @click="goBackToGoods"
          >
            <el-icon><ArrowLeft /></el-icon> 返回商品页
          </el-button>
          <el-button type="primary" plain @click="goBack"><el-icon><ArrowLeft /></el-icon> 返回商城首页</el-button>
        </div>
      </div>

      <div v-if="activeTab === 'messages'" class="messages-section">
        <div class="messages-layout">
          <div class="contacts-panel">
            <div class="contacts-title">消息</div>
            <div v-if="contactsList.length === 0" class="no-contacts">暂无消息</div>
            <div
              v-for="contact in contactsList"
              :key="contact.userId"
              class="contact-item"
              :class="{ active: chatTargetId === contact.userId }"
              @click="openChatWith(contact)"
            >
              <div style="position: relative; flex-shrink: 0;">
                <el-avatar :src="getFullAvatarUrl(contact.avatar)" size="small" />
                <span v-if="contact.unreadCount > 0" class="contact-unread-badge">{{ contact.unreadCount > 99 ? '99+' : contact.unreadCount }}</span>
              </div>
              <div class="contact-info">
                <span class="contact-name">{{ contact.username }}</span>
                <span v-if="contact.lastMessage" class="contact-last-msg">{{ contact.lastMessage }}</span>
              </div>
            </div>
          </div>
          <div class="chat-panel">
            <div v-if="!chatTargetId" class="chat-placeholder">
              <el-empty description="选择左侧联系人开始聊天" />
            </div>
            <template v-else>
              <div class="chat-header">
                <span>与 {{ chatTargetUser?.username }} 的对话</span>
                <el-button
                  v-if="canSendGoodsCard"
                  type="warning"
                  size="small"
                  plain
                  @click="sendGoodsCardMessage"
                >发送商品信息</el-button>
              </div>
              <div v-if="goodsPromptText" class="goods-chat-prompt">{{ goodsPromptText }}</div>
              <div class="msg-list" ref="msgListRef">
                <div v-if="chatLoading" class="loading-tip">加载中...</div>
                <div
                  v-for="msg in chatMessages"
                  :key="msg.id || msg._localId"
                  class="msg-row"
                  :class="msg.senderId === userStore.userId ? 'msg-right' : 'msg-left'"
                >
                  <el-avatar v-if="msg.senderId !== userStore.userId" :src="getFullAvatarUrl(chatTargetUser?.avatar)" size="small" class="msg-avatar" />
                  <div class="msg-bubble" :class="{ 'msg-bubble-card': isGoodsCardMessage(msg) }" v-html="msg.content"></div>
                  <el-avatar v-if="msg.senderId === userStore.userId" :src="getFullAvatarUrl(form.avatar)" size="small" class="msg-avatar" />
                </div>
                <div v-if="chatMessages.length === 0 && !chatLoading" class="empty-tip">发送第一条消息吧～</div>
              </div>
              <div class="chat-input-area">
                <div class="quill-wrapper">
                  <QuillEditor
                    v-model:content="chatInput"
                    content-type="html"
                    :options="quillOptions"
                  />
                </div>
                <el-button type="primary" @click="sendChatMsg" :disabled="!chatConnected">发送</el-button>
              </div>
              <div v-if="!chatConnected" class="connect-tip">正在连接...</div>
            </template>
          </div>
        </div>
      </div>

    </div>
    <el-dialog title="账户充值" v-model="showRechargeDialog" width="400px" append-to-body>
      <div style="margin-bottom: 20px; color: #666; font-size: 13px;">测试环境下，充值金额将直接模拟到账。</div>
      <el-input-number 
        v-model="moneyAmount" 
        :min="0.01" 
        :precision="2" 
        :step="10" 
        style="width: 100%;" 
        placeholder="请输入充值金额"
      />
      <template #footer>
        <el-button @click="showRechargeDialog = false">取消</el-button>
        <el-button type="success" :loading="isProcessingMoney" @click="handleRecharge">确认充值</el-button>
      </template>
    </el-dialog>

    <el-dialog title="账户提现" v-model="showWithdrawDialog" width="400px" append-to-body>
      <div style="margin-bottom: 20px; color: #666; font-size: 13px;">当前可提现余额：<span style="color: #ff5000;">￥{{ accountBalance.availableBalance }}</span></div>
      <el-input-number
        v-model="moneyAmount"
        :min="0.01"
        :max="Number(accountBalance.availableBalance || 0)"
        :precision="2"
        :step="10" 
        style="width: 100%;" 
        placeholder="请输入提现金额"
      />
      <template #footer>
        <el-button @click="showWithdrawDialog = false">取消</el-button>
        <el-button type="warning" :loading="isProcessingMoney" @click="handleWithdraw">确认提现</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="cropDialogVisible" title="裁剪头像" width="520px" append-to-body>
      <div class="crop-area">
        <img
          v-if="cropImageUrl"
          ref="cropImageRef"
          :src="cropImageUrl"
          :style="cropImageStyle"
          class="crop-image"
          @load="handleCropImageLoad"
        />
      </div>
      <div class="crop-controls">
        <div class="crop-control">
          <span>缩放</span>
          <el-slider v-model="cropScale" :min="1" :max="3" :step="0.01" />
        </div>
        <div class="crop-control">
          <span>水平移动</span>
          <el-slider v-model="cropOffsetX" :min="-150" :max="150" :step="1" />
        </div>
        <div class="crop-control">
          <span>垂直移动</span>
          <el-slider v-model="cropOffsetY" :min="-150" :max="150" :step="1" />
        </div>
      </div>
      <template #footer>
        <el-button @click="cancelCrop">取消</el-button>
        <el-button type="primary" :loading="avatarUploading" @click="confirmCrop">确认裁剪</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { regionData } from 'element-china-area-data'
import axios from 'axios'
import { useUserStore } from '@/store/user'
import { useRouter, useRoute } from 'vue-router'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { QuillEditor, Quill } from '@vueup/vue-quill'
import '@vueup/vue-quill/dist/vue-quill.snow.css'
import 'quill-emoji/dist/quill-emoji.css'
import * as Emoji from 'quill-emoji'
Quill.register('modules/emoji', Emoji)
import { User, EditPen, Star, Goods, ArrowLeft, Plus, Refresh, CollectionTag, ChatDotRound } from '@element-plus/icons-vue'
import { getAccountBalanceApi, getAccountLedgerApi } from '@/api/account'
import { listAddressApi, reverseGeocodeApi } from '@/api/address'
import { toSockJsUrl, toStaticUrl } from '@/utils/url'
import { formatAddressText } from '@/utils/address'
import AddressBookPanel from '@/components/AddressBookPanel.vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const activeTab = ref('info')
const isRefreshing = ref(false) 
const formRef = ref()
const fileInputRef = ref()
const cropDialogVisible = ref(false)
const cropImageUrl = ref('')
const cropImageRef = ref(null)
const cropScale = ref(1)
const cropOffsetX = ref(0)
const cropOffsetY = ref(0)
const cropBaseScale = ref(1)
const avatarUploading = ref(false)
const cropSize = 260

const cropImageStyle = computed(() => {
  const scale = cropBaseScale.value * cropScale.value
  return {
    transform: `translate(-50%, -50%) translate(${cropOffsetX.value}px, ${cropOffsetY.value}px) scale(${scale})`
  }
})

const form = reactive({
  username: '',
  password: '',
  email: '',
  avatar: '',
  signature: '',
  gender: '',
  age: null,
  points: 0,
  contactPhone: '',
  wechatId: '',
  dormBuilding: '',
  creditScore: 100,
  balance: 0.0,
  profileLng: null,
  profileLat: null
})

const myPosts = ref([])
const favoriteList = ref([])
const followingUsers = ref([])
const ledgerList = ref([])
const accountBalance = reactive({
  availableBalance: '0.00',
  frozenBalance: '0.00'
})
const addressOptions = ref([])
const addressLoading = ref(false)
const selectedAddressId = ref(null)
const locatingDormAddress = ref(false)
const regionOptions = regionData
const profileAddress = reactive({
  region: [],
  detail: ''
})

const rules = {
  password: [
    { min: 3, message: '密码至少3位', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效的邮箱地址', trigger: ['blur', 'change'] }
  ]
}

const getTabTitle = (tab) => {
  const titles = { info: '我的档案', edit: '资料设置', follow: '关注卖家', myposts: '我的闲置', favorites: '我的收藏', messages: '私信', addresses: '地址簿', ledger: '资金流水' }
  return titles[tab] || ''
}

const goBack = () => {
  router.push('/')
}

const triggerFileInput = () => {
  fileInputRef.value.click()
}

const loadAccountSummary = async () => {
  try {
    const res = await getAccountBalanceApi()
    if (res.code === 200) {
      accountBalance.availableBalance = Number(res.data?.availableBalance || 0).toFixed(2)
      accountBalance.frozenBalance = Number(res.data?.frozenBalance || 0).toFixed(2)
    }
  } catch (e) {
    accountBalance.availableBalance = Number(form.balance || 0).toFixed(2)
    accountBalance.frozenBalance = '0.00'
  }
}

const normalizeLedgerItem = (item) => {
  const changeType = String(item.changeType || '').toUpperCase()
  const amountValue = Number(item.amount || 0)
  const signedAmount = ['OUT', 'FREEZE'].includes(changeType) ? -Math.abs(amountValue) : Math.abs(amountValue)
  const actionType = changeType === 'IN'
    ? '收入'
    : changeType === 'OUT'
      ? '支出'
      : changeType === 'FREEZE'
        ? '冻结'
        : changeType === 'UNFREEZE'
          ? '解冻'
          : ''
  const afterBalance = item.balanceAfter ?? item.afterBalance ?? item.balance_after ?? 0
  const bizNoValue = item.bizNo || (item.id ? String(item.id) : '') || item.idempotencyKey || ''
  return {
    ...item,
    actionType,
    amount: signedAmount,
    afterBalance,
    bizNo: bizNoValue
  }
}

const loadLedgerList = async () => {
  try {
    const res = await getAccountLedgerApi()
    if (res.code === 200) {
      const rawList = Array.isArray(res.data) ? res.data : []
      ledgerList.value = rawList.map(normalizeLedgerItem)
    } else {
      ledgerList.value = []
    }
  } catch (e) {
    ledgerList.value = []
  }
}

// 🚀 核心优化：将获取用户信息的逻辑独立出来，方便多次调用
const loadUserInfo = async () => {
  try {
    const res = await axios.get('/api/user/info', {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    Object.assign(form, res.data)
    syncProfileAddressFromDormBuilding(form.dormBuilding)

    if (userStore.balance !== undefined) {
       userStore.balance = res.data.balance
    }
    await loadAccountSummary()
  } catch (e) {
    ElMessage.error('加载用户信息失败')
  }
}
// ==================== 资金管理弹窗与逻辑 ====================
const showRechargeDialog = ref(false)
const showWithdrawDialog = ref(false)
const moneyAmount = ref(10.00) // 默认显示的金额
const isProcessingMoney = ref(false)

// 充值逻辑
const handleRecharge = async () => {
  if (!moneyAmount.value || moneyAmount.value <= 0) return ElMessage.warning('请输入有效的金额')
  isProcessingMoney.value = true
  try {
    const res = await axios.post('/api/user/recharge', { amount: moneyAmount.value }, {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    if (res.data.code === 200) {
      ElMessage.success('充值成功！')
      showRechargeDialog.value = false
      await loadUserInfo() // 刷新余额
    } else {
      ElMessage.error(res.data.message || '充值失败')
    }
  } catch (e) {
    ElMessage.error(e.response?.data?.message || '充值网络异常')
  } finally {
    isProcessingMoney.value = false
  }
}

// 提现逻辑
const handleWithdraw = async () => {
  if (!moneyAmount.value || moneyAmount.value <= 0) return ElMessage.warning('请输入有效的金额')
  if (moneyAmount.value > Number(accountBalance.availableBalance || 0)) return ElMessage.warning('提现金额超过可用余额')
  isProcessingMoney.value = true
  try {
    const res = await axios.post('/api/user/withdraw', { amount: moneyAmount.value }, {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    if (res.data.code === 200) {
      ElMessage.success(res.data.message)
      showWithdrawDialog.value = false
      await loadUserInfo() // 刷新余额
    } else {
      ElMessage.error(res.data.message || '提现失败')
    }
  } catch (e) {
    ElMessage.error(e.response?.data?.message || '提现网络异常')
  } finally {
    isProcessingMoney.value = false
  }
}
// 加载用户信息
onMounted(async () => {
  await loadUserInfo()
  await loadFollowingUsers()
  await loadChatSessions()
  connectChatWs()
  await initMessageContextFromRoute()
})

// 标签页切换逻辑
const handleSelect = (key) => {
  activeTab.value = key
  if (key === 'myposts') loadMyPosts()
  if (key === 'ledger') loadLedgerList()
  if (key === 'edit') loadAddressOptions()
  if (key === 'messages') {
    loadFollowingUsers()
    loadChatSessions()
  }
  if (key === 'favorites') loadMyFavorites()
  if (key !== 'messages') {
    returnGoodsId.value = ''
    pendingGoodsCard.value = null
  }
}

const loadAddressOptions = async () => {
  addressLoading.value = true
  try {
    const res = await listAddressApi()
    addressOptions.value = res.code === 200 && Array.isArray(res.data) ? res.data : []
  } catch (e) {
    addressOptions.value = []
  } finally {
    addressLoading.value = false
  }
}

const buildProfileAddressText = () => {
  const [province, city, district] = profileAddress.region || []
  const detail = (profileAddress.detail || '').trim()
  return [province, city, district, detail].filter(Boolean).join(' ')
}

const syncProfileAddressFromDormBuilding = (text) => {
  const value = String(text || '').trim()
  profileAddress.detail = value
  profileAddress.region = []
}

const applyAddressFromBook = (id) => {
  if (!id) return
  const selected = addressOptions.value.find(item => item.id === id)
  if (!selected) return
  profileAddress.region = [selected.province, selected.city, selected.district].filter(Boolean)
  profileAddress.detail = selected.detail || selected.detailAddress || ''
  form.dormBuilding = formatAddressText(selected)
  form.profileLng = selected.longitude != null ? Number(selected.longitude) : null
  form.profileLat = selected.latitude != null ? Number(selected.latitude) : null
}

const applyDefaultAddress = () => {
  if (!addressOptions.value.length) return
  const preferred = addressOptions.value.find(item => item.isDefault === 1) || addressOptions.value[0]
  selectedAddressId.value = preferred?.id || null
  if (preferred) {
    profileAddress.region = [preferred.province, preferred.city, preferred.district].filter(Boolean)
    profileAddress.detail = preferred.detail || preferred.detailAddress || ''
    form.dormBuilding = formatAddressText(preferred)
    form.profileLng = preferred.longitude != null ? Number(preferred.longitude) : null
    form.profileLat = preferred.latitude != null ? Number(preferred.latitude) : null
  }
}

const handleAddressBookChanged = (list) => {
  addressOptions.value = Array.isArray(list) ? list : []
}

// 修改后的 loadMyPosts 方法
const fillDormByCurrentLocation = async () => {
  if (!navigator.geolocation) {
    ElMessage.error('当前浏览器不支持定位功能')
    return
  }

  locatingDormAddress.value = true
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const lng = Number(position.coords.longitude)
        const lat = Number(position.coords.latitude)
        const res = await reverseGeocodeApi(lng, lat)
        if (res.code === 200 && res.data) {
          const { province, city, district, detail } = res.data
          profileAddress.region = [province, city, district].filter(Boolean)
          profileAddress.detail = detail || profileAddress.detail
          form.dormBuilding = buildProfileAddressText()
          form.profileLng = lng
          form.profileLat = lat
          ElMessage.success('已填充当前定位地址')
        } else {
          ElMessage.error(res.message || '定位解析失败')
        }
      } catch (e) {
        ElMessage.error('定位解析失败')
      } finally {
        locatingDormAddress.value = false
      }
    },
    () => {
      locatingDormAddress.value = false
      ElMessage.error('定位失败，请检查浏览器定位权限')
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  )
}

const loadMyPosts = async () => {
  try {
    // 🚀 调用我们刚刚在后端写好的专属接口
    const res = await axios.get('/api/user/my-goods', {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    
    // axios 返回的数据结构中，真实的后端数据在 res.data 里
    myPosts.value = res.data || []
    
  } catch (e) {
    ElMessage.error('加载我的闲置失败，请检查网络')
  }
}

// 2. 在任意位置（比如 goToPost 下面）补上这个时间格式化函数，防止表格报错
const formatTime = (time) => {
  return time ? time.replace('T', ' ').slice(0, 16) : ''
}

const loadMyFavorites = async () => {
  try {
    const res = await axios.get('/api/goods/favorites/my', {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    const json = res.data
    favoriteList.value = json.code === 200 && Array.isArray(json.data) ? json.data : []
  } catch (e) {
    favoriteList.value = []
    ElMessage.error('加载收藏失败')
  }
}

const cancelFavorite = async (goodsId) => {
  try {
    await ElMessageBox.confirm('确认取消收藏该商品吗？', '取消收藏', { type: 'warning' })
    const res = await axios.post(`/api/goods/${goodsId}/favorite`, {}, {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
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

const loadFollowingUsers = async () => {
  try {
    const res = await axios.get('/api/follow/my-following', {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    followingUsers.value = res.data
  } catch (e) {
    ElMessage.error('加载关注列表失败')
  }
}

const refreshPoints = async () => {
  isRefreshing.value = true
  try {
    const res = await axios.post('/api/user/update-points', {}, {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    await loadUserInfo() // 刷新积分也复用全局的拉取方法
    ElMessage.success(res.data)
  } catch (e) {
    ElMessage.error('刷新失败')
  } finally {
    isRefreshing.value = false
  }
}

const handleAvatarChange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  if (cropImageUrl.value) URL.revokeObjectURL(cropImageUrl.value)
  cropImageUrl.value = URL.createObjectURL(file)
  cropScale.value = 1
  cropOffsetX.value = 0
  cropOffsetY.value = 0
  cropBaseScale.value = 1
  cropDialogVisible.value = true
  e.target.value = ''
}

const handleCropImageLoad = () => {
  const img = cropImageRef.value
  if (!img) return
  const { naturalWidth, naturalHeight } = img
  if (!naturalWidth || !naturalHeight) return
  cropBaseScale.value = Math.max(cropSize / naturalWidth, cropSize / naturalHeight)
}

const cancelCrop = () => {
  cropDialogVisible.value = false
}

const confirmCrop = async () => {
  const img = cropImageRef.value
  if (!img) return
  avatarUploading.value = true
  try {
    const canvas = document.createElement('canvas')
    canvas.width = cropSize
    canvas.height = cropSize
    const ctx = canvas.getContext('2d')
    const scale = cropBaseScale.value * cropScale.value
    ctx.translate(cropSize / 2 + cropOffsetX.value, cropSize / 2 + cropOffsetY.value)
    ctx.scale(scale, scale)
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
    if (!blob) {
      ElMessage.error('裁剪失败，请重试')
      return
    }

    const formData = new FormData()
    formData.append('file', blob, 'avatar.jpg')
    const res = await axios.post('/api/upload/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    form.avatar = typeof res.data?.data === 'string' ? res.data.data : ''
    ElMessage.success('头像上传成功')
    cropDialogVisible.value = false
  } catch (err) {
    ElMessage.error('头像上传失败')
  } finally {
    avatarUploading.value = false
  }
}

const submit = async () => {
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    form.dormBuilding = buildProfileAddressText() || form.dormBuilding
    try {
      const res = await axios.put('/api/user/update', form, {
        headers: { Authorization: `Bearer ${userStore.token}` }
      })
      if (res.data === '更新成功') {
        ElMessage.success('资料已保存')
        activeTab.value = 'info'
      } else {
        ElMessage.error(res.data || '更新失败')
      }
    } catch (e) {
      ElMessage.error('请求失败')
    }
  })
}

// 💡 顺便提醒：你之前把路由名称改为了 '/goods/:id'，如果你在我的闲置列表点查看商品报错，记得把这里的 /post 改为 /goods
const goToPost = (id) => router.push(`/goods/${id}`)
const editPost = (id) => router.push(`/goods/edit/${id}`)
const goToUser = (id) => router.push(`/user/${id}`)

const getFullAvatarUrl = (path) => {
  if (typeof path !== 'string' || !path) return ''
  return toStaticUrl(path)
}

const getFirstImage = (goods) => {
  if (!goods) return '/uploads/default-placeholder.png'
  const imgs = goods.images || goods.coverImg || goods.cover_img
  let resultImg = null

  if (imgs) {
    if (typeof imgs === 'string' && imgs.includes('http')) {
      resultImg = imgs.split(',')[0]
    } else {
      try {
        const imgArray = JSON.parse(imgs)
        if (Array.isArray(imgArray) && imgArray.length > 0) resultImg = imgArray[0]
      } catch (e) {
        resultImg = String(imgs).split(',')[0]
      }
    }
  } else {
    const desc = goods.description || goods.content
    if (desc) {
      const regex = /!\[.*?\]\((.*?)\)/
      const match = String(desc).match(regex)
      if (match) resultImg = match[1]
    }
  }

  if (!resultImg) return '/uploads/default-placeholder.png'
  return toStaticUrl(resultImg)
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

const getDeliveryMethods = (goods) => {
  const raw = goods?.deliveryMethods || goods?.deliveryMethod || ''
  if (Array.isArray(raw)) return raw.filter(Boolean)
  if (!raw) return []
  return String(raw).split(',').map(item => item.trim()).filter(Boolean)
}

const isExcellentSeller = (goods) => {
  const score = Number(goods?.sellerCreditScore ?? form.creditScore)
  return Number.isFinite(score) && score >= 90
}

// ==================== 私信模块 ====================
const chatTargetId = ref(null)
const chatTargetUser = ref(null)
const chatMessages = ref([])
const chatInput = ref('<p><br></p>')
const chatLoading = ref(false)
const chatConnected = ref(false)
const msgListRef = ref(null)
const chatSessions = ref([])
const chatUnreadTotal = ref(0)
const returnGoodsId = ref('')
const pendingGoodsCard = ref(null)
let stompClient = null
let localIdCounter = 0

const normalizeGoodsContext = () => {
  const goodsId = route.query.fromGoodsId ? String(route.query.fromGoodsId) : ''
  if (!goodsId) return null
  const title = route.query.fromGoodsTitle ? String(route.query.fromGoodsTitle) : '商品'
  const priceRaw = route.query.fromGoodsPrice
  const image = route.query.fromGoodsImage ? String(route.query.fromGoodsImage) : ''
  const price = priceRaw !== undefined && priceRaw !== null && String(priceRaw) !== '' ? String(priceRaw) : '面议'
  return { goodsId, title, price, image }
}

const buildGoodsCardHtml = (goodsCtx) => {
  const goodsUrl = `${window.location.origin}/goods/${goodsCtx.goodsId}`
  const safeTitle = goodsCtx.title.replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const imagePart = goodsCtx.image ? `<img src="${goodsCtx.image}" style="width:52px;height:52px;border-radius:8px;object-fit:cover;" />` : '<div style="width:52px;height:52px;border-radius:8px;background:#f2f3f5;display:flex;align-items:center;justify-content:center;color:#909399;font-size:12px;">商品</div>'
  return `<div class="goods-chat-card" data-goods-id="${goodsCtx.goodsId}"><a href="${goodsUrl}" target="_blank" rel="noopener noreferrer" style="display:flex;gap:10px;text-decoration:none;color:inherit;">${imagePart}<div style="min-width:0;flex:1;"><div style="font-size:13px;color:#909399;">咨询商品</div><div style="font-size:14px;font-weight:600;color:#303133;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${safeTitle}</div><div style="margin-top:2px;font-size:13px;color:#ff5000;">¥${goodsCtx.price}</div></div></a></div>`
}

const goBackToGoods = () => {
  if (!returnGoodsId.value) return
  router.push(`/goods/${returnGoodsId.value}`)
}

const quillOptions = {
  theme: 'snow',
  placeholder: '输入消息，支持 emoji 和图片...',
  modules: {
    'emoji-toolbar': true,
    'emoji-shortname': true,
    toolbar: {
      container: [
        ['bold', 'italic'],
        [{ 'color': [] }],
        ['emoji'],
        ['image'],
        ['clean']
      ],
      handlers: { 'emoji': function() {} }
    }
  }
}

// 合并会话列表 + 关注但未聊过的用户
const contactsList = computed(() => {
  const sessionIds = new Set(chatSessions.value.map(s => s.userId))
  const followOnly = followingUsers.value
    .filter(u => !sessionIds.has(u.id))
    .map(u => ({ userId: u.id, username: u.username, avatar: u.avatar, lastMessage: '', unreadCount: 0 }))
  return [...chatSessions.value, ...followOnly]
})

const isGoodsCardMessage = (msg) => {
  const content = String(msg?.content || '')
  return content.includes('class="goods-chat-card"') || content.includes("class='goods-chat-card'")
}

const canSendGoodsCard = computed(() => {
  return !!(pendingGoodsCard.value && chatTargetId.value && chatConnected.value)
})

const goodsPromptText = computed(() => {
  if (!pendingGoodsCard.value) return ''
  return `当前浏览商品：${pendingGoodsCard.value.title}，点击"发送商品信息"即可发给卖家。`
})

const sendGoodsCardMessage = () => {
  if (!pendingGoodsCard.value || !chatConnected.value || !chatTargetId.value) return
  const content = buildGoodsCardHtml(pendingGoodsCard.value)
  const localMsg = {
    _localId: ++localIdCounter,
    senderId: userStore.userId,
    receiverId: chatTargetId.value,
    content,
    createTime: new Date().toISOString()
  }
  chatMessages.value.push(localMsg)
  scrollToBottom()
  stompClient.publish({ destination: '/app/chat.send', body: JSON.stringify({ receiverId: chatTargetId.value, content }) })
  ElMessage.success('商品信息已发送')
}

const initMessageContextFromRoute = async () => {
  const tab = route.query.tab ? String(route.query.tab) : ''
  const chatUserId = route.query.chatUserId ? Number(route.query.chatUserId) : null
  const goodsCtx = normalizeGoodsContext()

  if (tab === 'messages') activeTab.value = 'messages'
  if (goodsCtx) {
    returnGoodsId.value = goodsCtx.goodsId
    pendingGoodsCard.value = goodsCtx
  }

  if (!chatUserId) return

  let targetContact = contactsList.value.find(c => Number(c.userId) === chatUserId)
  if (!targetContact) {
    await loadFollowingUsers()
    await loadChatSessions()
    targetContact = contactsList.value.find(c => Number(c.userId) === chatUserId)
  }

  if (targetContact) {
    await openChatWith(targetContact)
  } else {
    chatTargetId.value = chatUserId
    chatTargetUser.value = { id: chatUserId, username: `用户${chatUserId}`, avatar: '' }
    await loadChatHistory()
  }
}
const loadChatSessions = async () => {
  try {
    const res = await axios.get('/api/chat/sessions', {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    if (res.data.code === 200) {
      chatSessions.value = res.data.data || []
      chatUnreadTotal.value = chatSessions.value.reduce((sum, s) => sum + (s.unreadCount || 0), 0)
    }
  } catch (e) {}
}

const scrollToBottom = async () => {
  await nextTick()
  if (msgListRef.value) msgListRef.value.scrollTop = msgListRef.value.scrollHeight
}

const loadChatHistory = async () => {
  if (!chatTargetId.value) return
  chatLoading.value = true
  try {
    const res = await axios.get(`/api/chat/history/${chatTargetId.value}`, {
      headers: { Authorization: `Bearer ${userStore.token}` }
    })
    if (res.data.code === 200) {
      chatMessages.value = res.data.data
      await scrollToBottom()
    }
  } catch (e) {} finally { chatLoading.value = false }
}

const connectChatWs = () => {
  if (stompClient) return
  const token = localStorage.getItem('token')
  stompClient = new Client({
    webSocketFactory: () => new SockJS(toSockJsUrl('/ws')),
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 5000,
    onConnect: () => {
      chatConnected.value = true
      stompClient.subscribe(`/user/${userStore.userId}/queue/messages`, (frame) => {
        const msg = JSON.parse(frame.body)
        const otherId = msg.senderId === userStore.userId ? msg.receiverId : msg.senderId
        if (otherId === chatTargetId.value) {
          // 当前正在查看这个会话，直接追加消息
          const exists = chatMessages.value.some(m => m.id && m.id === msg.id)
          if (!exists) { chatMessages.value.push(msg); scrollToBottom() }
        } else if (msg.senderId !== userStore.userId) {
          // 来自其他人的新消息，更新未读数
          chatUnreadTotal.value++
          const session = chatSessions.value.find(s => s.userId === msg.senderId)
          if (session) {
            session.unreadCount = (session.unreadCount || 0) + 1
            session.lastMessage = msg.content
          } else {
            // 全新会话，重新拉取会话列表
            loadChatSessions()
          }
        }
      })
    },
    onDisconnect: () => { chatConnected.value = false },
    onStompError: () => { chatConnected.value = false }
  })
  stompClient.activate()
}

const disconnectChatWs = () => {
  if (stompClient) { stompClient.deactivate(); stompClient = null; chatConnected.value = false }
}

const openChatWith = async (contact) => {
  const targetId = contact.userId || contact.id
  chatTargetId.value = targetId
  chatTargetUser.value = { id: targetId, username: contact.username, avatar: contact.avatar }
  chatMessages.value = []
  // 清除该会话的本地未读数
  const session = chatSessions.value.find(s => s.userId === targetId)
  if (session && session.unreadCount > 0) {
    chatUnreadTotal.value = Math.max(0, chatUnreadTotal.value - session.unreadCount)
    session.unreadCount = 0
  }
  await loadChatHistory()
  connectChatWs()
}

const sendChatMsg = () => {
  const stripped = chatInput.value.replace(/<[^>]+>/g, '').trim()
  const hasImage = /<img\b/i.test(chatInput.value)
  if ((!stripped && !hasImage) || !chatConnected.value) return
  const content = chatInput.value
  const localMsg = { _localId: ++localIdCounter, senderId: userStore.userId, receiverId: chatTargetId.value, content, createTime: new Date().toISOString() }
  chatMessages.value.push(localMsg)
  scrollToBottom()
  chatInput.value = '<p><br></p>'
  stompClient.publish({ destination: '/app/chat.send', body: JSON.stringify({ receiverId: chatTargetId.value, content }) })
}

onUnmounted(() => { disconnectChatWs() })
</script>

<style scoped>
/* 保持你的完美样式不变 */
.profile-layout { display: flex; min-height: calc(100vh - 60px); padding: 30px; background: #f4f6f9; }
.profile-menu { width: 220px; margin-right: 20px; background: #fff; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border-right: none; overflow: hidden; }
:deep(.el-menu-item) { display: flex; align-items: center; }
.menu-header { padding: 20px; font-size: 18px; font-weight: bold; color: #303133; border-bottom: 1px solid #ebeef5; margin-bottom: 10px; }
.profile-content { flex: 1; background: #fff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); overflow: hidden; }
.content-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; border-bottom: 2px solid #f0f2f5; padding-bottom: 15px; }
.content-title { margin: 0; font-size: 22px; color: #303133; }
.user-card { display: flex; align-items: center; background: linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%); padding: 30px; border-radius: 12px; margin-bottom: 30px; }
.main-avatar { width: 90px; height: 90px; border-radius: 50%; border: 4px solid #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.1); margin-right: 25px; }
.user-brief { flex: 1; }
.user-brief h3 { margin: 0 0 10px 0; font-size: 24px; }
.signature { color: #909399; font-size: 14px; margin: 0; }
.asset-brief { display: flex; gap: 30px; border-left: 1px solid #dcdfe6; padding-left: 30px; }
.asset-item { display: flex; flex-direction: column; align-items: center; }
.asset-label { font-size: 13px; color: #606266; margin-bottom: 8px; }
.asset-value { font-size: 22px; font-weight: bold; }
.asset-value.money { color: #ff6a00; }
.asset-value.credit { color: #67c23a; }
.edit-form { max-width: 600px; }
.address-bind {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.address-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.avatar-upload-wrapper { display: flex; flex-direction: column; align-items: flex-start; }
.avatar-preview { width: 80px; height: 80px; border-radius: 50%; border: 1px dashed #dcdfe6; cursor: pointer; display: flex; justify-content: center; align-items: center; overflow: hidden; background: #f8f9fa; transition: all 0.3s; }
.avatar-preview:hover { border-color: #409EFF; }
.avatar-img { width: 100%; height: 100%; object-fit: cover; }
.avatar-hint { font-size: 12px; color: #909399; margin-top: 8px; }
.crop-area {
  width: 260px;
  height: 260px;
  margin: 0 auto 16px;
  border-radius: 12px;
  background: #f5f7fa;
  border: 1px solid #e2e8f0;
  position: relative;
  overflow: hidden;
}
.crop-image {
  position: absolute;
  top: 50%;
  left: 50%;
  transform-origin: center;
  max-width: none;
}
.crop-controls {
  display: grid;
  gap: 12px;
}
.crop-control {
  display: grid;
  gap: 6px;
  font-size: 13px;
  color: #606266;
}
.follow-card { display: flex; align-items: center; cursor: pointer; margin-bottom: 20px; transition: transform 0.2s; }
.follow-card:hover { transform: translateY(-3px); }
.follow-avatar { margin-right: 15px; }
.follow-name { font-size: 16px; margin-bottom: 5px; display: block;}
.follow-sig { color: #909399; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
:deep(.el-descriptions__title) { font-size: 18px; font-weight: 600; color: #303133; }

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

.messages-section { height: calc(100vh - 260px); min-height: 500px; }
.messages-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  border-bottom: 2px solid #f0f2f5;
  padding-bottom: 15px;
}
.messages-header-actions { display: flex; gap: 8px; }
.messages-layout { display: flex; height: 100%; border: 1px solid #ebeef5; border-radius: 8px; overflow: visible; }
.contacts-panel { width: 200px; flex-shrink: 0; border-right: 1px solid #ebeef5; overflow-y: auto; background: #fafafa; }
.contacts-title { padding: 14px 16px; font-weight: bold; font-size: 14px; color: #303133; border-bottom: 1px solid #ebeef5; }
.no-contacts { padding: 20px; font-size: 13px; color: #909399; text-align: center; }
.contact-item { display: flex; align-items: center; gap: 10px; padding: 12px 16px; cursor: pointer; transition: background 0.2s; }
.contact-item:hover { background: #f0f2f5; }
.contact-item.active { background: #e6f0ff; }
.contact-name { font-size: 14px; color: #303133; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chat-panel { flex: 1; display: flex; flex-direction: column; overflow: visible; }
.chat-placeholder { display: flex; align-items: center; justify-content: center; height: 100%; }
.chat-header {
  padding: 12px 16px;
  font-weight: bold;
  font-size: 14px;
  border-bottom: 1px solid #ebeef5;
  background: #fff;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.goods-chat-prompt {
  margin: 8px 16px 0;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 12px;
  color: #8a5b1f;
  background: #fff7e6;
  border: 1px solid #ffe0a3;
}
.msg-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #f5f7fa;
}
.msg-row {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.msg-left { justify-content: flex-start; }
.msg-right { justify-content: flex-end; }
.msg-bubble {
  max-width: min(72%, 560px);
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.msg-left .msg-bubble { background: #fff; color: #303133; border-top-left-radius: 4px; }
.msg-right .msg-bubble { background: #409eff; color: #fff; border-top-right-radius: 4px; }
.msg-avatar { flex-shrink: 0; }
.msg-bubble :deep(p) { margin: 0; }
.chat-input-area { display: flex; gap: 8px; padding: 12px 16px; border-top: 1px solid #ebeef5; background: #fff; align-items: stretch; }
.quill-wrapper { flex: 1; }
.quill-wrapper :deep(.ql-container) { border-bottom-left-radius: 6px; border-bottom-right-radius: 6px; max-height: min(260px, 36vh); overflow-y: auto; font-size: 14px; }
.quill-wrapper :deep(.ql-toolbar) { border-top-left-radius: 6px; border-top-right-radius: 6px; padding: 4px 8px; }
.quill-wrapper :deep(.ql-editor) { min-height: 60px; max-height: min(220px, 30vh); overflow-y: auto; padding: 8px 12px; }
.quill-wrapper :deep(.ql-editor p) { margin: 0; }
.msg-bubble :deep(.goods-chat-card) {
  width: min(320px, 100%);
  max-width: 100%;
  padding: 2px;
  background: #fff8f2;
  border: 1px solid #ffd8bf;
  border-radius: 10px;
}
.msg-left .msg-bubble :deep(.goods-chat-card) {
  background: #fff8f2;
  border-color: #ffd8bf;
}
.msg-right .msg-bubble :deep(.goods-chat-card) {
  background: #fff8f2;
  border-color: #ffd8bf;
}
.msg-right .msg-bubble.msg-bubble-card {
  color: #303133;
  background: transparent;
}
.connect-tip { text-align: center; font-size: 12px; color: #909399; padding: 4px; background: #fff; }
.menu-notify-badge {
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
.contact-info { display: flex; flex-direction: column; flex: 1; overflow: hidden; }
.contact-last-msg { font-size: 11px; color: #909399; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
.contact-unread-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  background: #f56c6c;
  color: #fff;
  border-radius: 10px;
  padding: 0 4px;
  font-size: 10px;
  min-width: 16px;
  height: 16px;
  line-height: 16px;
  text-align: center;
}
.loading-tip, .empty-tip { text-align: center; color: #909399; font-size: 13px; padding: 20px; }
</style>