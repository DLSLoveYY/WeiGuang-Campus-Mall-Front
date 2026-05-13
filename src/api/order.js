import request from '@/utils/request'

export const createOrderApi = (payload) => request.post('/api/order/create', payload).then(res => res.data)
export const payOrderApi = (orderId, method) => request.put(`/api/order/pay/${orderId}`, null, { params: { method } }).then(res => res.data)
export const shipOrderApi = (orderId, payload) => request.put(`/api/order/ship/${orderId}`, payload).then(res => res.data)
export const receiveOrderApi = (orderId) => request.put(`/api/order/receive/${orderId}`).then(res => res.data)
export const applyRefundApi = (orderId, payload) => request.put(`/api/order/refund/apply/${orderId}`, payload).then(res => res.data)
export const approveRefundApi = (orderId, payload) => request.put(`/api/order/refund/approve/${orderId}`, payload).then(res => res.data)
export const rejectRefundApi = (orderId) => request.put(`/api/order/refund/reject/${orderId}`).then(res => res.data)
export const submitReturnTrackingApi = (orderId, payload) => request.put(`/api/order/refund/return-tracking/${orderId}`, payload).then(res => res.data)
export const confirmReturnApi = (orderId, payload) => request.put(`/api/order/refund/confirm-return/${orderId}`, payload).then(res => res.data)
export const cancelOrderApi = (orderId, payload) => request.put(`/api/order/cancel/${orderId}`, payload).then(res => res.data)
export const getOrderLogisticsApi = (orderId) => request.get(`/api/order/logistics/${orderId}`).then(res => res.data)
export const getCarrierDictApi = () => request.get('/api/order/carriers').then(res => res.data)
