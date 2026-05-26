<template>
  <div class="add-post-container">
    <el-card>
      <h2>发布闲置商品</h2>
      <el-form :model="form" :rules="rules" ref="formRef" label-width="90px">
        <el-form-item label="商品标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入商品名称，例如：九成新 罗技G502鼠标" maxlength="50" show-word-limit />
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
            <el-form-item label="商品数量" prop="stock">
              <el-input-number v-model="form.stock" :min="1" :max="999" :disabled="form.variantEnabled" placeholder="库存数量" style="width: 100%;" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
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
          <el-col :span="12">
            <el-form-item label="交易方式" prop="deliveryMethods">
              <el-checkbox-group v-model="form.deliveryMethods">
                <el-checkbox label="校园面交">校园面交</el-checkbox>
                <el-checkbox label="邮寄">邮寄</el-checkbox>
              </el-checkbox-group>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item v-if="form.deliveryMethods.includes('校园面交')" label="交易地址" prop="tradeAddress">
          <el-radio-group v-model="tradeAddressMode" style="margin-bottom: 10px;">
            <el-radio-button label="saved">从地址簿选择</el-radio-button>
            <el-radio-button label="manual">现场填写</el-radio-button>
          </el-radio-group>

          <el-select
            v-if="tradeAddressMode === 'saved'"
            v-model="selectedAddressId"
            placeholder="请选择交易地址"
            style="width:100%;"
            @change="syncTradeAddressFromSaved"
          >
            <el-option v-for="addr in addressList" :key="addr.id" :label="formatAddress(addr)" :value="addr.id" />
          </el-select>

          <div v-else class="trade-address-manual-panel">
            <div class="region-actions">
              <el-cascader
                v-model="manualAddress.region"
                :options="regionOptions"
                :props="{ expandTrigger: 'hover', checkStrictly: false, emitPath: true, value: 'label', label: 'label' }"
                clearable
                filterable
                style="width:100%;"
                placeholder="请选择省/市/区"
              />
              <el-button :loading="locatingTradeAddress" @click="fillTradeAddressByLocation">定位填写当前地址</el-button>
            </div>
            <el-input
              v-model="manualAddress.detail"
              type="textarea"
              :rows="3"
              maxlength="120"
              show-word-limit
              placeholder="请输入详细地址，如：xx楼xx层xx教室"
              class="trade-detail-input"
            />
          </div>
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

        <el-form-item label="商品图片" prop="images">
          <el-upload
            class="goods-uploader"
            action="/api/upload"
            list-type="picture-card"
            :file-list="imageFileList"
            :on-success="handleImagesSuccess"
            :on-remove="handleImageRemove"
            :before-upload="beforeImageUpload"
            :on-exceed="handleImageExceed"
            :limit="8"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
          <div class="upload-tip">可上传多张图片，第一张将作为商品封面</div>
        </el-form-item>

        <el-form-item label="详细描述" prop="content" class="editor-item">
          <div class="editor-toolbar-extra">
            <el-button
              type="primary"
              plain
              size="small"
              :loading="aiGenerating"
              :disabled="aiGenerating"
              @click="generateDescriptionByAi"
            >
              ✨ 一键生成商品描述
            </el-button>
            <span class="ai-hint">将根据标题、分类、成色、价格等自动撰写并填入下方</span>
          </div>
          <QuillEditor
            ref="quillRef"
            v-model:content="form.content"
            content-type="html"
            :options="quillOptions"
            class="rich-editor"
            @ready="onEditorReady"
          />
          <input ref="editorImageInput" type="file" accept="image/*" style="display:none" @change="handleEditorImage" />
        </el-form-item>

      </el-form>

      <div class="submit-actions">
        <div class="button-align-right">
          <el-space>
            <el-button @click="saveDraft">保存草稿</el-button>
            <el-button @click="cancel">返回商城</el-button>
            <el-button type="primary" @click="submitGoods">立即发布</el-button>
          </el-space>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { regionData } from 'element-china-area-data'
import { QuillEditor } from '@vueup/vue-quill'
import '@vueup/vue-quill/dist/vue-quill.snow.css'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { listAddressApi, reverseGeocodeApi, geocodeAddressApi } from '@/api/address'
import { formatAddressText } from '@/utils/address'
import { aiGoodsDescribeApi } from '@/api/ai'

const router = useRouter()
const userStore = useUserStore()

const formRef = ref(null)
const form = ref({
  title: '',
  price: undefined,
  originalPrice: undefined,
  category: '数码电子',
  deliveryMethods: ['校园面交'],
  images: [],
  content: '',
  stock: 1, // ✅ 初始化库存为 1
  conditionLevel: '9成新',
  tradeAddress: '',
  variantEnabled: false,
  variantName: '商品规格',
  variants: []
})

const imageFileList = ref([])

const addressList = ref([])
const selectedAddressId = ref(null)
const tradeAddressMode = ref('saved')
const locatingTradeAddress = ref(false)
const loadedDraftId = ref(null)
const tradeLocation = ref({
  lng: null,
  lat: null,
  source: ''
})
const manualAddress = ref({
  region: [],
  detail: ''
})
const regionOptions = regionData

const rules = {
  title: [{ required: true, message: '请输入商品标题', trigger: 'blur' }],
  price: [{ required: true, message: '请输入二手价', trigger: 'blur' }],
  images: [{ required: true, message: '请上传商品图片', trigger: 'change' }],
  stock: [{ required: true, message: '请输入库存数量', trigger: 'blur' }], // ✅ 增加校验
  conditionLevel: [{ required: true, message: '请选择商品新旧度', trigger: 'change' }],
  tradeAddress: [{ required: false, message: '请输入交易地址', trigger: 'blur' }]
}

const quillRef = ref(null)
const editorImageInput = ref(null)
let quillInstance = null
const quillOptions = {
  theme: 'snow',
  placeholder: '请详细描述商品情况、成色、使用情况等',
  modules: {
    toolbar: {
      container: [
        ['bold', 'italic', 'underline', 'strike'],
        [{ header: [1, 2, false] }],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ color: [] }, { background: [] }],
        ['link', 'image'],
        ['clean']
      ]
    }
  }
}

const onEditorReady = (quill) => {
  quillInstance = quill
  const toolbar = quillInstance.getModule('toolbar')
  if (toolbar) {
    toolbar.addHandler('image', () => {
      if (editorImageInput.value) editorImageInput.value.click()
    })
  }
}

const aiGenerating = ref(false)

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

const escapeHtml = (s) => String(s || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')

const aiTextToHtml = (text) => {
  const paragraphs = String(text || '').split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
  return paragraphs.map(p => {
    const lines = p.split(/\n/).map(l => escapeHtml(l.trim())).filter(Boolean)
    return `<p>${lines.join('<br/>')}</p>`
  }).join('')
}

const generateDescriptionByAi = async () => {
  if (aiGenerating.value) return
  if (!form.value.title || !form.value.title.trim()) {
    return ElMessage.warning('请先填写商品标题，AI 才能生成描述')
  }
  const hasExisting = getPlainText(form.value.content).length > 0
  if (hasExisting) {
    try {
      await ElMessageBox.confirm('当前详情区已有内容，AI 会覆盖原有描述。是否继续？', '确认覆盖', {
        confirmButtonText: '继续生成',
        cancelButtonText: '取消',
        type: 'warning'
      })
    } catch (e) {
      return
    }
  }
  aiGenerating.value = true
  try {
    const payload = {
      title: form.value.title,
      category: form.value.category,
      conditionLevel: form.value.conditionLevel,
      price: form.value.price != null ? String(form.value.price) : '',
      originalPrice: form.value.originalPrice != null ? String(form.value.originalPrice) : '',
      deliveryMethods: (form.value.deliveryMethods || []).join('、')
    }
    const res = await aiGoodsDescribeApi(payload)
    if (res?.code === 200 && res.data?.description) {
      const html = aiTextToHtml(res.data.description)
      form.value.content = html
      if (quillInstance && typeof quillInstance.clipboard?.dangerouslyPasteHTML === 'function') {
        quillInstance.clipboard.dangerouslyPasteHTML(html)
      }
      if (formRef.value) formRef.value.clearValidate('content')
      ElMessage.success('AI 已为你生成商品描述，可继续编辑')
    } else {
      ElMessage.error(res?.message || 'AI 生成失败，请稍后再试')
    }
  } catch (err) {
    const msg = err?.response?.data?.message || '网络异常，AI 生成失败'
    ElMessage.error(msg)
  } finally {
    aiGenerating.value = false
  }
}

const handleEditorImage = async (event) => {
  const file = event.target.files?.[0]
  if (!file) return
  const formData = new FormData()
  formData.append('file', file)
  try {
    const response = await fetch('/api/upload', { method: 'POST', body: formData })
    const res = await response.json()
    if (response.ok && res.url && quillInstance) {
      const range = quillInstance.getSelection(true)
      const index = range ? range.index : quillInstance.getLength()
      quillInstance.insertEmbed(index, 'image', res.url)
      quillInstance.setSelection(index + 1)
    } else {
      ElMessage.error(res.error || '图片上传失败')
    }
  } catch (err) {
    ElMessage.error('图片上传出错')
  } finally {
    event.target.value = ''
  }
}

const getPlainText = (html) => {
  return String(html || '').replace(/<[^>]+>/g, '').trim()
}

onMounted(async () => {
  await nextTick()

  // 检查并加载草稿
  try {
      const response = await fetch('/api/draft/latest', {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${userStore.token}` }
    });
    const res = await response.json();
    if (response.ok && res.code === 0 && res.data) {
      ElMessageBox.confirm('检测到你有未提交的商品草稿，是否加载？', '提示', {
          confirmButtonText: '确定加载',
          cancelButtonText: '取消',
          type: 'info'
      }).then(() => {
        form.value.title = res.data.title || ''
        form.value.price = res.data.price
        form.value.originalPrice = res.data.originalPrice
        form.value.stock = res.data.stock || 1 // ✅ 加载草稿库存
        form.value.conditionLevel = res.data.conditionLevel || '9成新'
        loadedDraftId.value = res.data.id || null
        if(res.data.category) form.value.category = res.data.category
        if(res.data.deliveryType) form.value.deliveryMethods = [res.data.deliveryType]
        if (res.data.deliveryMethods) {
          form.value.deliveryMethods = Array.isArray(res.data.deliveryMethods)
            ? res.data.deliveryMethods
            : String(res.data.deliveryMethods).split(',').map(i => i.trim()).filter(Boolean)
        }
        form.value.deliveryMethods = [...new Set(
          (form.value.deliveryMethods || [])
            .map(item => (item === '自提' || item === '买家自提') ? '校园面交' : item)
            .filter(item => item === '校园面交' || item === '邮寄')
        )]
        if (!form.value.deliveryMethods.length) {
          form.value.deliveryMethods = ['校园面交']
        }
        const imageRaw = res.data.images || res.data.coverImg || ''
        const imageList = String(imageRaw)
          .split(',')
          .map(item => item.trim())
          .filter(Boolean)
        form.value.images = imageList
        imageFileList.value = imageList.map((url, idx) => ({ name: `image-${idx + 1}`, url }))
        form.value.content = res.data.content || ''
        form.value.variantEnabled = Array.isArray(res.data.variants) && res.data.variants.length > 0
        form.value.variantName = res.data.variants?.[0]?.variantName || '商品规格'
        form.value.variants = Array.isArray(res.data.variants)
          ? res.data.variants.map((item, index) => ({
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
        if (res.data.tradeAddress) {
          tradeAddressMode.value = 'manual'
          manualAddress.value.detail = res.data.tradeAddress
          form.value.tradeAddress = res.data.tradeAddress
        }
        ElMessage.success('草稿已加载')
      }).catch(() => {});
    }
  } catch (err) {}

  

  try {
    const res = await listAddressApi()
    addressList.value = res.code === 200 && Array.isArray(res.data) ? res.data : []
    const defaultAddress = addressList.value.find(item => item.isDefault === 1)
    if (defaultAddress) {
      selectedAddressId.value = defaultAddress.id
      syncTradeAddressFromSaved(defaultAddress.id)
    }
  } catch (e) {
    addressList.value = []
  }
});

onBeforeUnmount(() => {})

const syncImagesFromFileList = (list) => {
  form.value.images = list
    .map(item => item.url || item.response?.url)
    .filter(Boolean)
}

const handleImagesSuccess = (res, file, fileList) => {
  if (res.url) {
    file.url = res.url
    syncImagesFromFileList(fileList)
    if (formRef.value) formRef.value.clearValidate('images')
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error(res.error || '上传失败')
  }
}

const handleImageRemove = (file, fileList) => {
  syncImagesFromFileList(fileList)
}

const handleImageExceed = () => {
  ElMessage.warning('最多上传 8 张图片')
}

const beforeImageUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt5M = file.size / 1024 / 1024 < 5
  if (!isImage) ElMessage.error('只能上传图片格式!')
  if (!isLt5M) ElMessage.error('图片大小不能超过 5MB!')
  return isImage && isLt5M
}


const formatAddress = (addr) => formatAddressText(addr)

const buildManualTradeAddress = () => {
  const [province, city, district] = manualAddress.value.region || []
  const detail = (manualAddress.value.detail || '').trim()
  return [province, city, district, detail].filter(Boolean).join(' ')
}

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
    ElMessage.warning(res.message || '未能解析该交易地址，发布后将无法参与就近排序')
    return false
  } catch (e) {
    tradeLocation.value.lng = null
    tradeLocation.value.lat = null
    tradeLocation.value.source = ''
    ElMessage.warning(e?.response?.data?.message || '交易地址解析失败，发布后将无法参与就近排序')
    return false
  }
}

const findRegionPath = (province, city, district) => {
  const provinceNode = regionOptions.find(item => item.label === province)
  if (!provinceNode) return []

  const cityList = Array.isArray(provinceNode.children) ? provinceNode.children : []
  let cityNode = cityList.find(item => item.label === city)
  if (!cityNode && city === '市辖区') {
    cityNode = cityList.find(item => item.label === '市辖区') || cityList[0]
  }
  if (!cityNode && cityList.length > 0) {
    cityNode = cityList[0]
  }
  if (!cityNode) return [province]

  const districtList = Array.isArray(cityNode.children) ? cityNode.children : []
  let districtNode = districtList.find(item => item.label === district)
  if (!districtNode && districtList.length > 0) {
    districtNode = districtList[0]
  }

  return districtNode ? [provinceNode.label, cityNode.label, districtNode.label] : [provinceNode.label, cityNode.label]
}

const fillTradeAddressByLocation = () => {
  if (!navigator.geolocation) {
    ElMessage.error('当前浏览器不支持定位功能')
    return
  }
  locatingTradeAddress.value = true
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const lng = Number(position.coords.longitude)
        const lat = Number(position.coords.latitude)
        const res = await reverseGeocodeApi(lng, lat)
        if (res.code === 200 && res.data) {
          const { province, city, district, detail } = res.data
          const regionPath = findRegionPath(province, city, district)
          if (regionPath.length >= 2) {
            manualAddress.value.region = regionPath
          }
          manualAddress.value.detail = detail || manualAddress.value.detail
          tradeLocation.value = { lng, lat, source: 'device_location' }
          form.value.tradeAddress = buildManualTradeAddress()
          ElMessage.success('已填充当前位置')
        } else {
          ElMessage.error(res.message || '定位解析失败')
        }
      } catch (e) {
        ElMessage.error('定位解析失败')
      } finally {
        locatingTradeAddress.value = false
      }
    },
    () => {
      locatingTradeAddress.value = false
      ElMessage.error('定位失败，请检查浏览器定位权限')
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  )
}

watch(tradeAddressMode, (mode) => {
  if (mode === 'saved') {
    syncTradeAddressFromSaved(selectedAddressId.value)
  } else {
    form.value.tradeAddress = buildManualTradeAddress()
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

watch(
  () => [manualAddress.value.region, manualAddress.value.detail],
  () => {
    if (tradeAddressMode.value === 'manual') {
      form.value.tradeAddress = buildManualTradeAddress()
    }
  },
  { deep: true }
)

// 🚀 发布商品
const submitGoods = async () => {
  form.value.content = form.value.content || ''
  
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return ElMessage.warning('请完善商品信息')
    if (!form.value.images.length) return ElMessage.warning('请至少上传一张商品图片')
    if (!getPlainText(form.value.content)) return ElMessage.warning('商品详情不能为空')
    if (form.value.variantEnabled) {
      if (!form.value.variantName.trim()) return ElMessage.warning('请填写规格名称')
      const validVariants = form.value.variants.filter(item => item.optionName && item.optionName.trim())
      if (!validVariants.length) return ElMessage.warning('请至少添加一个规格选项')
      const invalidVariant = validVariants.find(item => item.price == null || Number(item.price) <= 0 || item.stock == null || Number(item.stock) < 0)
      if (invalidVariant) return ElMessage.warning('请完善规格选项的价格与库存')
    }
    if (!form.value.deliveryMethods.length) {
      return ElMessage.warning('请至少选择一种交易方式')
    }
    if (form.value.deliveryMethods.includes('校园面交') && !form.value.tradeAddress.trim()) {
      return ElMessage.warning('请填写或选择交易地址')
    }

    try {
      const normalizedMethods = form.value.deliveryMethods.map(item => (item === '自提' || item === '买家自提') ? '校园面交' : item)
      const tradeAddressText = tradeAddressMode.value === 'manual' ? buildManualTradeAddress() : form.value.tradeAddress
      if (normalizedMethods.includes('校园面交') && tradeAddressMode.value === 'manual') {
        form.value.tradeAddress = tradeAddressText
        await geocodeManualTradeAddress(tradeAddressText)
      }
      const publishPayload = {
        draftId: loadedDraftId.value,
        title: form.value.title,
        price: form.value.price,
        originalPrice: form.value.originalPrice,
        category: form.value.category,
        deliveryMethod: normalizedMethods[0],
        deliveryMethods: normalizedMethods.join(','),
        images: form.value.images.join(','),
        description: form.value.content,
        stock: form.value.stock,
        conditionLevel: form.value.conditionLevel,
        tradeAddress: normalizedMethods.includes('校园面交') ? tradeAddressText : '',
        tradeLng: normalizedMethods.includes('校园面交') ? tradeLocation.value.lng : null,
        tradeLat: normalizedMethods.includes('校园面交') ? tradeLocation.value.lat : null,
        tradeGeoSource: normalizedMethods.includes('校园面交') ? tradeLocation.value.source : '',
        variants: form.value.variantEnabled
          ? form.value.variants
              .filter(item => item.optionName && item.optionName.trim())
              .map((item, index) => ({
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

      const response = await fetch('/api/goods/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userStore.token}`
        },
        body: JSON.stringify(publishPayload)
      })

      const res = await response.json()
      if (response.ok && res.code === 200) {
        ElMessage.success('发布成功')
        loadedDraftId.value = null
        router.push('/')
      } else {
        ElMessage.error(res.message || '提交失败')
      }
    } catch (error) {
      ElMessage.error('网络异常，提交失败')
    }
  })
}

// 🚀 保存草稿
const saveDraft = async () => {
  form.value.content = form.value.content || ''
  if (!form.value.title || !getPlainText(form.value.content)) {
    return ElMessage.warning('标题和详情内容不能为空')
  }
  try {
    const draftPayload = {
      ...form.value,
      deliveryType: form.value.deliveryMethods?.[0] || '',
      deliveryMethods: (form.value.deliveryMethods || []).join(','),
      coverImg: form.value.images?.[0] || '',
      images: (form.value.images || []).join(','),
      variants: form.value.variantEnabled
        ? form.value.variants
            .filter(item => item.optionName && item.optionName.trim())
            .map((item, index) => ({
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
    const response = await fetch('/api/draft/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userStore.token}`
      },
      body: JSON.stringify(draftPayload)
    })
    const res = await response.json()
    if (response.ok && res.code === 0) {
      ElMessage.success('草稿保存成功')
    }
  } catch (error) {
    ElMessage.error('草稿保存失败')
  }
}

const cancel = () => { router.push('/') }
</script>

<style scoped>
.add-post-container {
  width: min(94vw, 1120px);
  margin: 30px auto 48px;
  padding: 0;
}
.add-post-container :deep(.el-card) {
  border-radius: 16px;
  border: 1px solid #e6edf8;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
}
.add-post-container :deep(.el-card__body) {
  padding: 24px 28px 28px;
}
.add-post-container h2 {
  margin: 0 0 18px;
  font-size: 24px;
  line-height: 1.25;
  color: #0f172a;
}
.add-post-container :deep(.el-form-item) {
  margin-bottom: 20px;
}
.add-post-container :deep(.el-form-item__label) {
  color: #334155;
  font-weight: 600;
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
.rich-editor {
  width: 100%;
  display: block;
  margin-bottom: 36px;
}
.editor-item {
  margin-bottom: 28px;
}
.editor-item :deep(.el-form-item__content) {
  display: block;
  width: 100%;
}
.rich-editor :deep(.ql-toolbar),
.rich-editor :deep(.ql-container) {
  width: 100%;
  box-sizing: border-box;
}
.rich-editor :deep(.ql-editor) {
  min-height: 820px;
}
.rich-editor :deep(.ql-container) {
  min-height: 860px;
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
}
.rich-editor :deep(.ql-toolbar) {
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
}
.goods-uploader :deep(.el-upload) {
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
}
.goods-uploader :deep(.el-upload--picture-card) {
  width: 120px;
  height: 120px;
}
.goods-uploader :deep(.el-upload-list__item) {
  width: 120px;
  height: 120px;
}
.trade-address-manual-panel {
  width: 100%;
  padding: 14px;
  border: 1px solid #dbe5f4;
  border-radius: 12px;
  background: #f8fbff;
}
.region-actions {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
}
.region-actions :deep(.el-cascader) {
  flex: 1;
}
.trade-detail-input {
  margin-top: 10px;
}
.submit-actions {
  margin-top: 56px;
  padding-top: 20px;
  border-top: 1px solid var(--el-border-color-lighter);
  position: relative;
  z-index: 10;
  clear: both;
}
.editor-toolbar-extra {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}
.ai-hint {
  font-size: 12px;
  color: #94a3b8;
}
</style>