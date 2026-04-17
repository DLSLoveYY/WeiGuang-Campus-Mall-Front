import { defineStore } from 'pinia'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    refreshToken: localStorage.getItem('refreshToken') || '',
    username: localStorage.getItem('username') || '',
    isAdmin: JSON.parse(localStorage.getItem('isAdmin') || 'false'),
    userId: parseInt(localStorage.getItem('userId')) || null,
    avatar: localStorage.getItem('avatar') || '',
    signature: localStorage.getItem('signature') || '',
    gender: localStorage.getItem('gender') || '',
    age: parseInt(localStorage.getItem('age')) || null
  }),

  actions: {
    setToken(token) {
      this.token = token
      localStorage.setItem('token', token)
    },
    setRefreshToken(refreshToken) {
      this.refreshToken = refreshToken
      localStorage.setItem('refreshToken', refreshToken)
    },
    setUsername(username) {
      this.username = username
      localStorage.setItem('username', username)
    },
    setAdmin(isAdmin) {
      this.isAdmin = isAdmin
      localStorage.setItem('isAdmin', isAdmin)
    },
    setUserId(id) {
      this.userId = id
      localStorage.setItem('userId', id)
    },
    setAvatar(avatar) {
      this.avatar = avatar
      localStorage.setItem('avatar', avatar || '')
    },
    setSignature(signature) {
      this.signature = signature
      localStorage.setItem('signature', signature || '')
    },
    setGender(gender) {
      this.gender = gender
      localStorage.setItem('gender', gender || '')
    },
    setAge(age) {
      this.age = age
      localStorage.setItem('age', age != null ? age : '')
    },
    logout() {
      this.token = ''
      this.refreshToken = ''
      this.username = ''
      this.userId = null
      this.isAdmin = false
      this.avatar = ''
      this.signature = ''
      this.gender = ''
      this.age = null

      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('username')
      localStorage.removeItem('isAdmin')
      localStorage.removeItem('userId')
      localStorage.removeItem('avatar')
      localStorage.removeItem('signature')
      localStorage.removeItem('gender')
      localStorage.removeItem('age')
    },
    async checkAdminStatus() {
      try {
        const res = await checkAdminApi(this.token)
        this.setAdmin(res.isAdmin)
        return res.isAdmin
      } catch (error) {
        console.error('检查管理员状态失败:', error)
        this.setAdmin(false)
        return false
      }
    }
  }
})
