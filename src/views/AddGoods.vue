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
              <el-input-number v-model="form.price" :min="0" :precision="2" :step="1" placeholder="你想卖多少钱" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="原价(元)" prop="originalPrice">
              <el-input-number v-model="form.originalPrice" :min="0" :precision="2" :step="1" placeholder="商品原本的价格" style="width: 100%;" />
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
              <el-input-number v-model="form.stock" :min="1" :max="999" placeholder="库存数量" style="width: 100%;" />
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
            <el-form-item label="交易方式" prop="deliveryType">
              <el-radio-group v-model="form.deliveryType">
                <el-radio value="自提">自提</el-radio>
                <el-radio value="校园面交">校园面交</el-radio>
                <el-radio value="邮寄">邮寄</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>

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
              <el-button @click="saveDraft">保存草稿</el-button>
              <el-button @click="cancel">取消</el-button>
              <el-button type="primary" @click="submitGoods">立即发布</el-button>
            </el-space>
          </div>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import '@toast-ui/editor/dist/toastui-editor.css'
import Editor from '@toast-ui/editor'
import EmojiPicker from 'vue3-emoji-picker'
import 'vue3-emoji-picker/css'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'

const router = useRouter()
const userStore = useUserStore()

const formRef = ref(null)
const form = ref({
  title: '',
  price: undefined,
  originalPrice: undefined,
  category: '数码电子', 
  deliveryType: '校园面交', 
  coverImg: '',
  content: '',
  stock: 1, // ✅ 初始化库存为 1
  conditionLevel: '9成新'
})

const rules = {
  title: [{ required: true, message: '请输入商品标题', trigger: 'blur' }],
  price: [{ required: true, message: '请输入二手价', trigger: 'blur' }],
  coverImg: [{ required: true, message: '请上传商品封面', trigger: 'change' }],
  stock: [{ required: true, message: '请输入库存数量', trigger: 'blur' }], // ✅ 增加校验
  conditionLevel: [{ required: true, message: '请选择商品新旧度', trigger: 'change' }]
}

const editorRoot = ref(null)
let editorInstance = null

onMounted(async () => {
  editorInstance = new Editor({
    el: editorRoot.value,
    height: '400px',
    initialEditType: 'markdown',
    previewStyle: 'vertical',
    hideModeSwitch: true,
    hooks: {
      addImageBlobHook: async (blob, callback) => {
        const formData = new FormData();
        formData.append('file', blob);
        try {
          const response = await fetch('/api/upload', { method: 'POST', body: formData });
          const res = await response.json();
          if (response.ok && res.url) {
            const fullUrl = `http://localhost:8080${res.url}`;
            callback(fullUrl, blob.name);
          } else {
            ElMessage.error(res.error || '图片上传失败');
          }
        } catch (err) {
          ElMessage.error('图片上传出错');
        }
      }
    }
  });

  await nextTick();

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
        if(res.data.category) form.value.category = res.data.category
        if(res.data.deliveryType) form.value.deliveryType = res.data.deliveryType
        form.value.coverImg = res.data.coverImg || ''
        editorInstance.setMarkdown(res.data.content || '')
        ElMessage.success('草稿已加载')
      }).catch(() => {});
    }
  } catch (err) {}

  document.addEventListener('click', handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
})

const handleCoverSuccess = (res) => {
  if (res.url) {
    form.value.coverImg = `http://localhost:8080${res.url}`
    formRef.value.clearValidate('coverImg') 
    ElMessage.success('封面上传成功')
  } else {
    ElMessage.error(res.error || '上传失败')
  }
}

const beforeCoverUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt5M = file.size / 1024 / 1024 < 5
  if (!isImage) ElMessage.error('只能上传图片格式!')
  if (!isLt5M) ElMessage.error('图片大小不能超过 5MB!')
  return isImage && isLt5M
}

const showEmoji = ref(false)
const emojiWrapper = ref(null)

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

// 🚀 发布商品
const submitGoods = async () => {
  form.value.content = editorInstance.getMarkdown()
  
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return ElMessage.warning('请完善商品信息')
    if (!form.value.content.trim()) return ElMessage.warning('商品详情不能为空')

    try {
      const publishPayload = {
        title: form.value.title,
        price: form.value.price,
        originalPrice: form.value.originalPrice,
        category: form.value.category,
        deliveryMethod: form.value.deliveryType, 
        images: form.value.coverImg, 
        description: form.value.content,
        stock: form.value.stock, // ✅ 传给后端的 stock 字段
        conditionLevel: form.value.conditionLevel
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
  form.value.content = editorInstance.getMarkdown()
  if (!form.value.title || !form.value.content.trim()) {
    return ElMessage.warning('标题和详情内容不能为空')
  }
  try {
    const response = await fetch('/api/draft/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userStore.token}`
      },
      body: JSON.stringify(form.value) 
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
.editor-root { width: 100%; }
.avatar-uploader :deep(.el-upload) {
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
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
}
</style>