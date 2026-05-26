<template>
  <div class="login-container">
    <div class="logo-area">
      <div class="mall-title">
        <div class="mall-cn">微光校园二手商城</div>
        <div class="mall-en">Campus Trading Platform</div>
      </div>
    </div>

    <el-card class="login-card">
      <template #header>
        <div class="card-header">
          <span class="login-title">欢迎回来</span>
        </div>
      </template>

      <el-form :model="form" label-width="0" class="login-form">
        <el-form-item>
          <el-input 
            v-model="form.username" 
            placeholder="请输入用户名" 
            prefix-icon="User"
          />
        </el-form-item>
        <el-form-item>
          <el-input 
            v-model="form.password" 
            type="password" 
            placeholder="请输入密码" 
            show-password
            prefix-icon="Lock"
            @keyup.enter="login"
          />
        </el-form-item>
        
        <div class="action-links">
          <el-link type="primary" :underline="false">忘记密码？</el-link>
        </div>

        <el-form-item>
          <el-button type="primary" class="login-btn" @click="login">立即登录</el-button>
        </el-form-item>

        <div class="footer-group">
          <span>还没有账号？</span>
          <el-link type="primary" @click="router.push('/register')">立即注册</el-link>
          <el-divider direction="vertical" />
          <el-link type="info" @click="router.push('/')">随便逛逛</el-link>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { loginApi } from '@/api/user'
// 记得引入 Element Plus 的图标
import { User, Lock } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()

const form = reactive({
  username: '',
  password: ''
})

const login = async () => {
  if (!form.username || !form.password) {
    ElMessage.warning('用户名或密码不能为空')
    return
  }

  try {
    const res = await loginApi(form)
    if (res.code === 200) {
      // 清理旧状态并存储新状态
      userStore.$reset()
      userStore.setToken(res.accessToken || res.token)
      userStore.setRefreshToken(res.refreshToken || '')
      userStore.setUsername(res.username)
      userStore.setAdmin(res.isAdmin)
      userStore.setUserId(res.id)
      userStore.setAvatar(res.avatar)
      userStore.setSignature(res.signature)
      userStore.setGender(res.gender)
      userStore.setAge(res.age)
      localStorage.setItem('token', res.accessToken || res.token)

      ElMessage.success({
        message: '欢迎回来，' + res.username,
        type: 'success'
      })
      
      router.push('/')
    } else {
      ElMessage.error(res.message || '登录失败，请检查账号密码')
    }
  } catch (err) {
    ElMessage.error('网络请求异常，请稍后再试')
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  min-height: 100vh;
}

.logo-area {
  display: flex;
  align-items: center;
  margin-bottom: 30px;
}

.logo-img {
  width: 60px; /* 调整了Logo大小，显得更精致 */
  height: 60px;
  border-radius: 50%;
  margin-right: 15px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.mall-title {
  text-align: left;
}

.mall-cn {
  font-size: 28px;
  font-weight: 800;
  color: #303133;
  letter-spacing: 2px;
}

.mall-en {
  font-size: 14px;
  color: #909399;
  text-transform: uppercase;
}

.login-card {
  width: 100%;
  max-width: 400px;
  border-radius: 16px;
  border: none;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05);
}

.card-header {
  text-align: center;
}

.login-title {
  font-size: 22px;
  font-weight: bold;
  color: #409EFF;
}

.action-links {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 20px;
}

.login-btn {
  width: 100%;
  height: 45px;
  font-size: 16px;
  border-radius: 8px;
  letter-spacing: 2px;
}

.footer-group {
  margin-top: 20px;
  text-align: center;
  font-size: 14px;
  color: #606266;
}

/* 覆盖输入框圆角 */
:deep(.el-input__wrapper) {
  border-radius: 8px;
  height: 40px;
}
</style>