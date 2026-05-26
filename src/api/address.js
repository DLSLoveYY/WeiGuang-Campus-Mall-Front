import request from '@/utils/request'

export const listAddressApi = () => request.get('/api/address/list').then(res => res.data)
export const addAddressApi = (payload) => request.post('/api/address', payload).then(res => res.data)
export const updateAddressApi = (id, payload) => request.put(`/api/address/${id}`, payload).then(res => res.data)
export const removeAddressApi = (id) => request.delete(`/api/address/${id}`).then(res => res.data)
export const setDefaultAddressApi = (id) => request.put(`/api/address/${id}/default`).then(res => res.data)
export const reverseGeocodeApi = (lng, lat) => request.get('/api/address/reverse-geocode', { params: { lng, lat } }).then(res => res.data)
export const geocodeAddressApi = (address) => request.get('/api/address/geocode', { params: { address } }).then(res => res.data)
