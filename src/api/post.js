import request from '@/utils/request'

export const fetchPostPage = (page = 1, size = 10) => {
  return request.get(`/api/post/page?page=${page}&size=${size}`).then(res => res.data)
}

export const addPostApi = (data) => {
  return request.post('/api/post/add', data).then(res => res.data)
}

export const getPostById = (id) => {
  return request.get(`/api/post/${id}`)
    .then(res => {
      console.log('请求成功，数据:', res.data)
      return res.data
    })
    .catch(error => {
      console.error('请求失败:', error)
      throw error
    })
}
