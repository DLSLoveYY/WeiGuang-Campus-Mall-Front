export const formatAddressText = (addr) => {
  if (!addr) return ''
  const receiverName = addr.receiverName || ''
  const receiverPhone = addr.receiverPhone || addr.contactPhone || ''
  const province = addr.province || ''
  const city = addr.city || ''
  const district = addr.district || ''
  const detail = addr.detail || addr.detailAddress || ''
  return [receiverName, receiverPhone, province, city, district, detail].filter(Boolean).join(' ')
}

export const toAddressPayload = (form) => ({
  receiverName: (form.receiverName || '').trim(),
  receiverPhone: (form.receiverPhone || form.contactPhone || '').trim(),
  province: form.province || '',
  city: form.city || '',
  district: form.district || '',
  detail: (form.detail || form.detailAddress || '').trim(),
  longitude: form.longitude ?? null,
  latitude: form.latitude ?? null,
  isDefault: form.isDefault ? 1 : 0
})

