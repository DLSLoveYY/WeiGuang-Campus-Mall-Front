<template>
  <div class="add-post-container">
    <el-card>
      <h2>编辑闲置商品</h2>
      <el-form :model="form" :rules="rules" ref="formRef" label-width="90px">
        
        <el-form-item label="商品标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入商品名称" maxlength="50" show-word-limit />
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="二手价(元)" prop="price">
              <el-input-number v-model="form.price" :min="0" :precision="2" :step="1" :disabled="form.variantEnabled" placeholder="你想卖多少钱" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="原价(元)" prop="originalPrice">
              <el-input-number v-model="form.originalPrice" :min="0" :precision="2" :step="1" :disabled="form.variantEnabled" placeholder="商品原本的价格" style="width: 100%;" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="商品分类" prop="category">
              <el-select v-model="form.category" placeholder="请选择商品类别" style="width: 100%;">
                <el-option label="数码电子" value="数码电子" />
                <el-option label="书籍教材" value="书籍教材" />
                <el-option label="生活用品" value="生活用品" />
                <el-option label="服饰美妆" value="服饰美妆" />
                <el-option label="其他闲置" value="其他闲置" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="商品新旧" prop="conditionLevel">
              <el-select v-model="form.conditionLevel" placeholder="请选择新旧度" style="width: 100%;">
                <el-option label="全新" value="全新" />
                <el-option label="99新" value="99新" />
                <el-option label="95新" value="95新" />
                <el-option label="9成新" value="9成新" />
                <el-option label="8成新" value="8成新" />
                <el-option label="有明显使用痕迹" value="有明显使用痕迹" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="24">
            <el-form-item label="交易方式" prop="deliveryMethods">
              <el-checkbox-group v-model="form.deliveryMethods">
                <el-checkbox label="校园面交">校园面交</el-checkbox>
                <el-checkbox label="邮寄">邮寄</el-checkbox>
              </el-checkbox-group>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item v-if="form.deliveryMethods.includes('校园面交')" label="交易地址">
          <el-radio-group v-model="tradeAddressMode" style="margin-bottom: 8px;">
            <el-radio-button label="saved">从地址簿选择</el-radio-button>
            <el-radio-button label="manual">现场填写</el-radio-button>
          </el-radio-group>
          <el-select v-if="tradeAddressMode === 'saved'" v-model="selectedAddressId" placeholder="请选择交易地址" style="width:100%;" @change="syncTradeAddressFromSaved">
            <el-option v-for="addr in addressList" :key="addr.id" :label="formatAddress(addr)" :value="addr.id" />
          </el-select>
          <el-input
            v-else
            v-model="form.tradeAddress"
            type="textarea"
            :rows="2"
            maxlength="120"
            show-word-limit
            placeholder="请输入面交地点"
          />
        </el-form-item>

        <el-divider content-position="left">商品规格</el-divider>
        <el-form-item label="启用规格">
          <div class="variant-switch-row">
            <el-switch v-model="form.variantEnabled" />
            <span class="variant-hint">适用于商品组合、尺码等场景。启用后，价格和库存由规格自动汇总。</span>
          </div>
        </el-form-item>
        <template v-if="form.variantEnabled">
          <el-form-item label="规格名称">
            <el-input v-model="form.variantName" maxlength="20" placeholder="例如：商品组合、尺码" />
          </el-form-item>
          <div v-for="(variant, index) in form.variants" :key="`variant-${index}`" class="variant-card">
            <div class="variant-card-header">
              <span>规格选项 {{ index + 1 }}</span>
              <el-button type="danger" link @click="removeVariant(index)">删除</el-button>
            </div>
            <el-row :gutter="12">
              <el-col :span="8">
                <el-input v-model="variant.optionName" maxlength="30" placeholder="选项名，如：仅A书 / M" />
              </el-col>
              <el-col :span="5">
                <el-input-number v-model="variant.price" :min="0" :precision="2" :step="1" placeholder="售价" style="width:100%;" />
              </el-col>
              <el-col :span="5">
                <el-input-number v-model="variant.originalPrice" :min="0" :precision="2" :step="1" placeholder="原价" style="width:100%;" />
              </el-col>
              <el-col :span="4">
                <el-input-number v-model="variant.stock" :min="0" :max="999" placeholder="库存" style="width:100%;" />
              </el-col>
              <el-col :span="2">
                <el-switch v-model="variant.enabled" />
              </el-col>
            </el-row>
            <el-input v-model="variant.description" type="textarea" :rows="2" maxlength="120" show-word-limit placeholder="填写该规格的说明，例如包含内容、尺码说明等" style="margin-top:10px;" />
          </div>
          <el-form-item>
            <el-button type="primary" plain @click="addVariant">新增规格选项</el-button>
          </el-form-item>
        </template>

        <el-form-item label="商品封面" prop="coverImg">
          <el-upload
            class="avatar-uploader"
            action="/api/upload"
            :show-file-list="false"
            :on-success="handleCoverSuccess"
            :before-upload="beforeCoverUpload"
          >
            <img v-if="form.coverImg" :src="form.coverImg" class="cover-preview" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>

        <el-form-item label="详细描述" prop="content">
          <div ref="editorRoot" class="editor-root" />
        </el-form-item>

        <el-form-item>
          <el-button @click.stop="toggleEmoji">😀 插入表情</el-button>
        </el-form-item>
        <div v-if="showEmoji" ref="emojiWrapper" class="emoji-popover">
          <emoji-picker @select="onEmojiSelect" />
        </div>

        <el-form-item>
          <div class="button-align-right">
            <el-space>
              <el-button @click="cancel">取消修改</el-button>
              <el-button type="primary" @click="submitEdit">保存修改</el-button>
            </el-space>
          </div>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import '@toast-ui/editor/dist/toastui-editor.css'
import Editor from '@toast-ui/editor'
import EmojiPicker from 'vue3-emoji-picker'
import 'vue3-emoji-picker/css'
import { listAddressApi, geocodeAddressApi } from '@/api/address'
import { formatAddressText } from '@/utils/address'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const goodsId = route.params.id
const isAdminMode = route.query.admin === '1' && userStore.isAdmin
const fromMenu = route.query.from || 'goods'

const formRef = ref(null)
const form = ref({
  title: '',
  price: undefined,
  originalPrice: undefined,
  category: '数码电子',
  conditionLevel: '9成新',
  deliveryMethods: ['校园面交'],
  coverImg: '',
  content: '',
  tradeAddress: '',
  stock: 1,
  variantEnabled: false,
  variantName: '商品规格',
  variants: []
})

const addressList = ref([])
const selectedAddressId = ref(null)
const tradeAddressMode = ref('saved')
const tradeLocation = ref({
  lng: null,
  lat: null,
  source: ''
})

const rules = {
  title: [{ required: true, message: '请输入商品标题', trigger: 'blur' }],
  price: [{ required: true, message: '请输入二手价', trigger: 'blur' }],
  coverImg: [{ required: true, message: '请上传商品封面', trigger: 'change' }],
  conditionLevel: [{ required: true, message: '请选择商品新旧度', trigger: 'change' }]
}

const editorRoot = ref(null)
let editorInstance = null

const showEmoji = ref(false)
const emojiWrapper = ref(null)

const createEmptyVariant = () => ({
  variantName: form.value.variantName || '商品规格',
  optionName: '',
  price: null,
  originalPrice: null,
  stock: 0,
  description: '',
  enabled: true,
  sortOrder: form.value.variants.length
})

const addVariant = () => {
  form.value.variants.push(createEmptyVariant())
}

const removeVariant = (index) => {
  form.value.variants.splice(index, 1)
  form.value.variants.forEach((item, idx) => { item.sortOrder = idx })
}

const toggleEmoji = () => { showEmoji.value = !showEmoji.value }
const onEmojiSelect = (emoji) => {
  editorInstance.insertText(emoji.i)
  showEmoji.value = false
}

const handleClickOutside = (event) => {
  if (showEmoji.value && emojiWrapper.value && !emojiWrapper.value.contains(event.target)) {
    showEmoji.value = false
  }
}

// 提取封面图逻辑 (和详情页保持一致)
const getFirstImage = (item) => {
  if (item.images) {
    try {
      const imgArray = JSON.parse(item.images);
      if (Array.isArray(imgArray) && imgArray.length > 0) return imgArray[0];
    } catch (e) {
      const parts = item.images.split(',');
      if (parts.length > 0) return parts[0];
    }
  }
  return '';
}

// 加载商品数据回显
const loadGoodsData = async () => {
  try {
    const res = await fetch(`/api/goods/detail/${goodsId}`, {
      headers: userStore.token ? { 'Authorization': `Bearer ${userStore.token}` } : {}
    })
    const json = await res.json()
    if (res.ok && (json.code === 200 || json.data)) {
      const data = json.data || json
      const goodsData = data.goods || data

      // 数据映射回显
      form.value.title = goodsData.title
      form.value.price = goodsData.price
      form.value.originalPrice = goodsData.originalPrice
      form.value.category = goodsData.category || '数码电子'
      form.value.conditionLevel = goodsData.conditionLevel || goodsData.condition_level || '9成新'
      const parsedMethods = goodsData.deliveryMethods
        ? String(goodsData.deliveryMethods).split(',').map(i => i.trim()).filter(Boolean)
        : [goodsData.deliveryMethod || '校园面交']
      form.value.deliveryMethods = parsedMethods.map(item => (item === '自提' || item === '买家自提') ? '校园面交' : item)
      form.value.tradeAddress = goodsData.tradeAddress || ''
      form.value.coverImg = getFirstImage(goodsData)
      form.value.content = goodsData.description || ''
      form.value.stock = goodsData.stock || 1
      form.value.variantEnabled = Array.isArray(goodsData.variants) && goodsData.variants.length > 0
      form.value.variantName = goodsData.variants?.[0]?.variantName || '商品规格'
      form.value.variants = Array.isArray(goodsData.variants)
        ? goodsData.variants.map((item, index) => ({
            id: item.id,
            variantName: item.variantName || '商品规格',
            optionName: item.optionName || '',
            price: item.price,
            originalPrice: item.originalPrice,
            stock: item.stock ?? 0,
            description: item.description || '',
            enabled: item.enabled !== false,
            sortOrder: item.sortOrder ?? index
          }))
        : []
      if (goodsData.tradeLng != null && goodsData.tradeLat != null) {
        tradeLocation.value.lng = Number(goodsData.tradeLng)
        tradeLocation.value.lat = Number(goodsData.tradeLat)
        tradeLocation.value.source = goodsData.tradeGeoSource || ''
      }

      // 初始化编辑器并填充内容
      editorInstance = new Editor({
        el: editorRoot.value,
        height: '400px',
        initialEditType: 'markdown',
        previewStyle: 'vertical',
        hideModeSwitch: true,
        initialValue: form.value.content,
        hooks: {
          addImageBlobHook: async (blob, callback) => {
            const formData = new FormData()
            formData.append('file', blob)
            const uploadRes = await fetch('/api/upload', {
              method: 'POST',
              body: formData
            })
            const uploadJson = await uploadRes.json()
            if (uploadRes.ok && uploadJson.url) {
              callback(uploadJson.url, blob.name)
            } else {
              ElMessage.error(uploadJson.error || '上传失败')
            }
          }
        }
      })
    } else {
      ElMessage.error(json.message || '加载商品失败')
    }
  } catch (err) {
    ElMessage.error('加载出错')
    console.error(err)
  }
}

const formatAddress = (addr) => formatAddressText(addr)

const syncTradeAddressFromSaved = (addressId) => {
  const matched = addressList.value.find(item => Number(item.id) === Number(addressId))
  form.value.tradeAddress = matched ? formatAddress(matched) : ''
  if (matched && matched.longitude != null && matched.latitude != null) {
    tradeLocation.value.lng = Number(matched.longitude)
    tradeLocation.value.lat = Number(matched.latitude)
    tradeLocation.value.source = 'address_book'
  } else {
    tradeLocation.value.lng = null
    tradeLocation.value.lat = null
    tradeLocation.value.source = ''
  }
}

const geocodeManualTradeAddress = async (addressText) => {
  const targetAddress = String(addressText || '').trim()
  if (!targetAddress) return false
  try {
    const res = await geocodeAddressApi(targetAddress)
    if (res.code === 200 && res.data?.longitude != null && res.data?.latitude != null) {
      tradeLocation.value.lng = Number(res.data.longitude)
      tradeLocation.value.lat = Number(res.data.latitude)
      tradeLocation.value.source = 'manual_geocode'
      return true
    }
    tradeLocation.value.lng = null
    tradeLocation.value.lat = null
    tradeLocation.value.source = ''
    ElMessage.warning(res.message || '未能解析该交易地址，保存后将无法参与就近排序')
    return false
  } catch (e) {
    tradeLocation.value.lng = null
    tradeLocation.value.lat = null
    tradeLocation.value.source = ''
    ElMessage.warning(e?.response?.data?.message || '交易地址解析失败，保存后将无法参与就近排序')
    return false
  }
}

watch(tradeAddressMode, (mode) => {
  if (mode === 'saved') {
    syncTradeAddressFromSaved(selectedAddressId.value)
  } else {
    tradeLocation.value.lng = null
    tradeLocation.value.lat = null
    tradeLocation.value.source = ''
  }
})

watch(
  () => form.value.variantName,
  (name) => {
    form.value.variants.forEach(item => {
      item.variantName = name || '商品规格'
    })
  }
)

watch(
  () => form.value.variantEnabled,
  (enabled) => {
    if (enabled && form.value.variants.length === 0) {
      addVariant()
    }
  },
  { immediate: true }
)
// 封面图上传逻辑
const handleCoverSuccess = (res) => {
  if (res.url) {
    form.value.coverImg = res.url
    formRef.value.clearValidate('coverImg') 
    ElMessage.success('封面上传成功')
  } else {
    ElMessage.error(res.error || '上传失败')
  }
}

const beforeCoverUpload = (file) => {
  const isImage = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp'
  const isLt2M = file.size / 1024 / 1024 < 5
  if (!isImage) ElMessage.error('封面图片只能是 JPG/PNG/WEBP 格式!')
  if (!isLt2M) ElMessage.error('封面图片大小不能超过 5MB!')
  return isImage && isLt2M
}

const submitEdit = async () => {
  form.value.content = editorInstance.getMarkdown()
  
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) {
      ElMessage.warning('请完善必填信息')
      return
    }
    if (!form.value.content.trim()) {
      ElMessage.warning('商品详情不能为空')
      return
    }
    if (form.value.variantEnabled) {
      if (!form.value.variantName.trim()) {
        ElMessage.warning('请填写规格名称')
        return
      }
      const validVariants = form.value.variants.filter(item => item.optionName && item.optionName.trim())
      if (!validVariants.length) {
        ElMessage.warning('请至少添加一个规格选项')
        return
      }
      const invalidVariant = validVariants.find(item => item.price == null || Number(item.price) <= 0 || item.stock == null || Number(item.stock) < 0)
      if (invalidVariant) {
        ElMessage.warning('请完善规格选项的价格与库存')
        return
      }
    }
    if (!form.value.deliveryMethods.length) {
      ElMessage.warning('请至少选择一种交易方式')
      return
    }
    if (form.value.deliveryMethods.includes('校园面交') && !form.value.tradeAddress.trim()) {
      ElMessage.warning('请填写或选择交易地址')
      return
    }

    try {
      const normalizedMethods = form.value.deliveryMethods.map(item => (item === '自提' || item === '买家自提') ? '校园面交' : item)
      if (normalizedMethods.includes('校园面交') && tradeAddressMode.value === 'manual') {
        await geocodeManualTradeAddress(form.value.tradeAddress)
      }
      const updatePayload = {
        id: goodsId,
        title: form.value.title,
        price: form.value.price,
        originalPrice: form.value.originalPrice,
        stock: form.value.stock,
        category: form.value.category,
        conditionLevel: form.value.conditionLevel,
        deliveryMethod: normalizedMethods[0],
        deliveryMethods: normalizedMethods.join(','),
        tradeAddress: normalizedMethods.includes('校园面交') ? form.value.tradeAddress : '',
        tradeLng: normalizedMethods.includes('校园面交') ? tradeLocation.value.lng : null,
        tradeLat: normalizedMethods.includes('校园面交') ? tradeLocation.value.lat : null,
        tradeGeoSource: normalizedMethods.includes('校园面交') ? tradeLocation.value.source : '',
        images: form.value.coverImg,
        description: form.value.content,
        variants: form.value.variantEnabled
          ? form.value.variants
              .filter(item => item.optionName && item.optionName.trim())
              .map((item, index) => ({
                id: item.id,
                variantName: form.value.variantName || '商品规格',
                optionName: item.optionName,
                price: item.price,
                originalPrice: item.originalPrice,
                stock: item.stock,
                description: item.description,
                enabled: item.enabled !== false,
                sortOrder: index
              }))
          : []
      }

      const endpoint = isAdminMode ? '/api/admin/goods/update' : '/api/goods/update'
      const method = isAdminMode ? 'PUT' : 'PUT'
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userStore.token}`
        },
        body: JSON.stringify(updatePayload)
      })
      const json = await res.json()
      if (res.ok && json.code === 200) {
        ElMessage.success('商品信息修改成功')
        if (isAdminMode) {
          router.push('/admin')
        } else {
          router.push(`/goods/${goodsId}`)
        }
      } else {
        ElMessage.error(json.message || '修改失败')
      }
    } catch (err) {
      ElMessage.error('网络错误')
      console.error(err)
    }
  })
}

const cancel = () => {
  if (isAdminMode) {
    localStorage.setItem('adminActiveMenu', fromMenu)
    router.push('/admin')
  } else {
    router.push(`/goods/${goodsId}`)
  }
}

onMounted(() => {
  loadGoodsData()
  document.addEventListener('click', handleClickOutside)
  listAddressApi().then((res) => {
    addressList.value = res.code === 200 && Array.isArray(res.data) ? res.data : []
    const defaultAddress = addressList.value.find(item => item.isDefault === 1)
    if (defaultAddress && !form.value.tradeAddress) {
      selectedAddressId.value = defaultAddress.id
      syncTradeAddressFromSaved(defaultAddress.id)
    }
  }).catch(() => {
    addressList.value = []
  })
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.add-post-container {
  width: 90vw;
  max-width: 1100px;
  margin: 40px auto;
  padding: 20px;
}
.emoji-popover {
  position: absolute;
  z-index: 999;
  background: white;
  border: 1px solid #ddd;
  padding: 10px;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  max-height: min(420px, 60vh);
  overflow-y: auto;
}
.button-align-right {
  display: flex;
  justify-content: flex-end;
  width: 100%;
}
.toastui-editor-contents img {
  max-width: 100%;
  height: auto;
  display: block;
  margin: 10px 0;
}
.editor-root {
  width: 100%;
}
.toastui-editor {
  width: 100% !important;
  box-sizing: border-box;
}

/* 封面上传组件样式 */
.avatar-uploader :deep(.el-upload) {
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: var(--el-transition-duration-fast);
}
.avatar-uploader :deep(.el-upload:hover) {
  border-color: var(--el-color-primary);
}
.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 178px;
  height: 178px;
  text-align: center;
  line-height: 178px;
}
.cover-preview {
  width: 178px;
  height: 178px;
  display: block;
  object-fit: cover;
  border-radius: 8px;
}
</style>