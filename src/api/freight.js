import request from '@/utils/request'

export const listMyFreightTemplatesApi = () => request.get('/api/freight-template/my').then(res => res.data)
export const saveFreightTemplateApi = (payload) => request.post('/api/freight-template/save', payload).then(res => res.data)
export const setFreightTemplateEnabledApi = (id, enabled) => request.put(`/api/freight-template/${id}/enabled`, { enabled }).then(res => res.data)
