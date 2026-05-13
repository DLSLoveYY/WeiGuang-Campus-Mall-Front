import request from '@/utils/request'

export const getMyNotificationsApi = (params) => request.get('/api/notifications/my', { params }).then(res => res.data)
export const getUnreadNotificationsCountApi = () => request.get('/api/notifications/unread-count').then(res => res.data)
export const markNotificationReadApi = (id) => request.put(`/api/notifications/${id}/read`).then(res => res.data)
export const markAllNotificationsReadApi = () => request.put('/api/notifications/read-all').then(res => res.data)
