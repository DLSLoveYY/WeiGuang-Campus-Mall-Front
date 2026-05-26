import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './style.css'
import axios from 'axios'
import { useUserStore } from '@/store/user'
import { toApiUrl } from '@/utils/url'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)        // ✅ 先挂载 pinia
app.use(router)
app.use(ElementPlus)

// ✅ 现在再使用 userStore
const token = localStorage.getItem('token')
if (token) {
  fetch(toApiUrl('/api/user/me'), {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
    .then(res => {
      if (!res.ok) {
        throw new Error('Token 无效')
      }
      return res.json()
    })
    .then(user => {
      const userStore = useUserStore()
      userStore.setToken(token)
      userStore.setUserId(user.id)
      userStore.setUsername(user.username)
      userStore.setAdmin(!!user.isAdmin)
      userStore.setAvatar(user.avatar)
      userStore.setSignature(user.signature)
      userStore.setGender(user.gender)
      userStore.setAge(user.age)
    })
    .catch(err => {
      console.warn('恢复登录状态失败:', err)
      localStorage.removeItem('token')
    })
}

// ✅ 配置 axios 请求头
axios.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token && token !== 'null') {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
}, error => {
  return Promise.reject(error)
})

app.mount('#app')
