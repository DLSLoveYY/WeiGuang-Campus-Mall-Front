<template>
  <div class="register-container">
    <div class="brand-area">
      <div class="mall-cn">微光校园二手商城</div>
      <div class="mall-en">Campus Trading Platform</div>
    </div>

    <el-card class="register-card">
      <template #header>
        <div class="card-header">
          <span class="register-title">创建新账号</span>
        </div>
      </template>

      <el-form :model="form" :rules="rules" ref="formRef" class="register-form">
        
        <div class="avatar-upload-wrapper">
          <div class="avatar-preview" @click="triggerFileInput">
            <img v-if="avatarPreview" :src="avatarPreview" alt="头像预览" class="avatar-img" />
            <el-icon v-else class="avatar-placeholder"><Plus /></el-icon>
          </div>
          <div class="avatar-hint">点击上传头像 (选填)</div>
          <input 
            type="file" 
            ref="fileInputRef" 
            @change="handleAvatarChange" 
            accept="image/*" 
            style="display: none" 
          />
        </div>

        <el-form-item prop="username">
          <el-input 
            v-model="form.username" 
            placeholder="请输入用户名 (3~16个字符)" 
            prefix-icon="User"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input 
            type="password" 
            v-model="form.password" 
            placeholder="请输入密码 (至少3位)" 
            show-password
            prefix-icon="Lock"
          />
        </el-form-item>
        
        <el-form-item prop="email">
          <el-input 
            v-model="form.email" 
            placeholder="请输入您的邮箱" 
            prefix-icon="Message"
          />
        </el-form-item>

        <el-form-item>
          <el-button 
            type="primary" 
            class="register-btn" 
            @click="register"
            :loading="isRegistering"
          >
            立即注册
          </el-button>
        </el-form-item>

        <div class="footer-group">
          <span>已有账号？</span>
          <el-link type="primary" @click="router.push('/login')">返回登录</el-link>
        </div>
      </el-form>
    </el-card>

    <el-dialog v-model="cropDialogVisible" title="裁剪头像" width="520px">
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
import { reactive, ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import axios from 'axios'
// 引入 Element Plus 图标
import { User, Lock, Message, Plus } from '@element-plus/icons-vue'

const router = useRouter()
const formRef = ref(null)
const fileInputRef = ref(null)
const isRegistering = ref(false) // 按钮防抖加载状态

const form = reactive({
  username: '',
  password: '',
  email: '',
  avatar: ''
})

// 表单验证规则保持不变
const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 16, message: '长度应在3~16字符之间', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 3, message: '密码长度至少为3位', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效的邮箱地址', trigger: ['blur', 'change'] }
  ]
}

const avatarFile = ref(null)
const avatarPreview = ref(null)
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

// 触发隐藏的文件上传框
const triggerFileInput = () => {
  fileInputRef.value.click()
}

const handleAvatarChange = async (e) => {
  const file = e.target.files[0]
  if (!file) return

  avatarFile.value = file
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
    const previewUrl = URL.createObjectURL(blob)
    avatarPreview.value = previewUrl

    const formData = new FormData()
    formData.append('file', blob, 'avatar.jpg')
    const res = await axios.post('/api/upload/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    form.avatar = typeof res.data?.data === 'string' ? res.data.data : ''
    ElMessage.success('头像上传成功')
    cropDialogVisible.value = false
  } catch (error) {
    ElMessage.error('头像上传失败，请稍后重试')
    avatarPreview.value = null
    form.avatar = ''
  } finally {
    avatarUploading.value = false
  }
}

const register = async () => {
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    isRegistering.value = true
    try {
      const res = await axios.post('/api/user/register', form)
      if (res.data.code === 200) {
        ElMessage.success(res.data.message || '注册成功，快去登录吧！')
        router.push('/login')
      } else {
        ElMessage.error(res.data.message || '注册失败')
      }
    } catch (error) {
      ElMessage.error('请求失败：' + (error.response?.data?.message || error.message))
    } finally {
      isRegistering.value = false
    }
  })
}
</script>

<style scoped>
.register-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%); /* 与登录页稍微区分的渐变色 */
  min-height: 100vh;
  padding: 20px;
}

.brand-area {
  text-align: center;
  margin-bottom: 25px;
}

.mall-cn {
  font-size: 32px;
  font-weight: 800;
  color: #2c3e50;
  letter-spacing: 2px;
  text-shadow: 0 2px 4px rgba(255,255,255,0.5);
}

.mall-en {
  font-size: 14px;
  color: #5a6a7a;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.register-card {
  width: 100%;
  max-width: 420px;
  border-radius: 16px;
  border: none;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.card-header {
  text-align: center;
}

.register-title {
  font-size: 22px;
  font-weight: bold;
  color: #409EFF;
}

/* 头像上传区域样式 */
.avatar-upload-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 25px;
}

.avatar-preview {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  border: 2px dashed #dcdfe6;
  background-color: #f8f9fa;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.3s;
}

.avatar-preview:hover {
  border-color: #409EFF;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  font-size: 24px;
  color: #8c939d;
}

.avatar-hint {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
}

.register-btn {
  width: 100%;
  height: 45px;
  font-size: 16px;
  border-radius: 8px;
  letter-spacing: 2px;
  margin-top: 10px;
}

.footer-group {
  margin-top: 15px;
  text-align: center;
  font-size: 14px;
  color: #606266;
}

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

/* 覆盖输入框圆角 */
:deep(.el-input__wrapper) {
  border-radius: 8px;
  height: 40px;
}
</style>