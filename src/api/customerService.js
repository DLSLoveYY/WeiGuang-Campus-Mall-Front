import request from '@/utils/request'

export const listMyCasesApi = (asSeller = false) => {
  return request.get('/api/cs/case/my', { params: { asSeller } }).then(res => res.data)
}

export const getCaseDetailApi = (id) => {
  return request.get(`/api/cs/case/${id}`).then(res => res.data)
}

export const getCaseFullDetailApi = (id) => {
  return request.get(`/api/cs/case/${id}/full-detail`).then(res => res.data)
}

export const listCaseActionsApi = (id) => {
  return request.get(`/api/cs/case/${id}/actions`).then(res => res.data)
}

export const appendCaseActionApi = (id, payload) => {
  return request.post(`/api/cs/case/${id}/action`, payload).then(res => res.data)
}

export const createUserRequestApi = (payload) => {
  return request.post('/api/cs/case/request', payload).then(res => res.data)
}

export const listAdminCasesApi = (params) => {
  return request.get('/api/cs/case/admin/list', { params }).then(res => res.data)
}

export const assignCaseApi = (id, adminId) => {
  return request.put(`/api/cs/case/admin/${id}/assign`, { adminId }).then(res => res.data)
}

export const resolveCaseApi = (id, payload) => {
  return request.put(`/api/cs/case/admin/${id}/resolve`, payload).then(res => res.data)
}

export const closeCaseApi = (id, payload) => {
  return request.put(`/api/cs/case/admin/${id}/close`, payload).then(res => res.data)
}
