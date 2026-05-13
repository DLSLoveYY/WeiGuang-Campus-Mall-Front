// src/utils/request.js
import axios from 'axios'
import { toApiUrl } from '@/utils/url'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim()

const request = axios.create({
  baseURL: BASE_URL,
  timeout: 5000
})

// 请求拦截器：自动携带最新 token
request.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}, error => Promise.reject(error))

// 并发刷新控制：防止多个 401 同时触发多次 refresh
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach(p => error ? p.reject(error) : p.resolve(token))
  failedQueue = []
}

// 响应拦截器：捕获 401，自动用 refreshToken 换取新 accessToken 并重试
request.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      const refreshToken = localStorage.getItem('refreshToken')

      // 没有 refreshToken，直接跳登录
      if (!refreshToken) {
        localStorage.removeItem('token')
        localStorage.removeItem('refreshToken')
        window.location.href = '/login'
        return Promise.reject(error)
      }

      // 已有刷新在进行中，将当前请求加入等待队列
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return request(originalRequest)
        }).catch(err => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const res = await axios.post(toApiUrl('/api/auth/refresh'), { refreshToken })

        if (res.data.code === 200) {
          const newToken = res.data.accessToken || res.data.token
          localStorage.setItem('token', newToken)

          // 通知所有等待中的请求使用新 token
          processQueue(null, newToken)

          originalRequest.headers.Authorization = `Bearer ${newToken}`
          return request(originalRequest)
        } else {
          processQueue(new Error('Refresh failed'), null)
          localStorage.removeItem('token')
          localStorage.removeItem('refreshToken')
          window.location.href = '/login'
          return Promise.reject(error)
        }
      } catch (refreshError) {
        processQueue(refreshError, null)
        localStorage.removeItem('token')
        localStorage.removeItem('refreshToken')
        window.location.href = '/login'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default request
