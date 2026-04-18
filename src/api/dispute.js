import request from '@/utils/request'

export const escalateAfterRejectApi = (payload) => {
  return request.post('/api/dispute/escalate-after-reject', payload).then(res => res.data)
}

export const listMyDisputesApi = (asSeller = false) => {
  return request.get('/api/dispute/my', { params: { asSeller } }).then(res => res.data)
}

export const getDisputeDetailApi = (id) => {
  return request.get(`/api/dispute/detail/${id}`).then(res => res.data)
}

export const appendBuyerEvidenceApi = (payload) => {
  return request.put('/api/dispute/buyer/evidence', payload).then(res => res.data)
}

export const appendSellerEvidenceApi = (payload) => {
  return request.put('/api/dispute/seller/evidence', payload).then(res => res.data)
}
