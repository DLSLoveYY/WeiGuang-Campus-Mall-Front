// src/utils/request.js
import axios from 'axios'

const request = axios.create({
  baseURL: 'http://localhost:8080', // baseURL 统一设置
  timeout: 5000
})

// 请求拦截器，自动带上 token
request.interceptors.request.use(config => {
  const token = localStorage.getItem('token') // 永远读取最新的 token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}, error => {
  return Promise.reject(error)
})

export default request
