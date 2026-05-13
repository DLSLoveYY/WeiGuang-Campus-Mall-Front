import request from '@/utils/request'

export const getGoodsList = (params) => {
  return request.get('/api/goods/list', { params }).then(res => res.data)
}

export const getHotGoods = (params) => {
  return request.get('/api/goods/hot', { params }).then(res => res.data)
}

export const getGoodsDetail = (id) => {
  return request.get(`/api/goods/detail/${id}`).then(res => res.data)
}

export default {
  getGoodsList,
  getHotGoods,
  getGoodsDetail
}
