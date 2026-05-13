import request from '@/utils/request'

export const checkAdminApi = () => {
  return request.get('/api/user/check-admin').then(res => res.data)
}

export const loginApi = (data) => {
  return request.post('/api/user/login', data).then(res => res.data)
}

export const registerApi = (data) => {
  return request.post('/api/user/register', data).then(res => res.data)
}

export const getUserInfoApi = () => {
  return request.get('/api/user/info').then(res => res.data)
}
