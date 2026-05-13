const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim()
const SOCKJS_BASE_URL = (import.meta.env.VITE_SOCKJS_BASE_URL || '').trim()

const stripTrailingSlash = (value) => value.replace(/\/+$/, '')

const normalizePath = (value) => {
  if (!value) return ''
  if (/^https?:\/\//i.test(value)) return value
  return value.startsWith('/') ? value : `/${value}`
}

const normalizeLegacyStaticPath = (value) => {
  if (value === '/default-avatar.png') return '/uploads/default-avatar.png'
  if (value === '/default-placeholder.png') return '/uploads/default-placeholder.png'
  return value
}

export const toApiUrl = (path) => {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  const normalized = normalizePath(path)
  if (!API_BASE_URL) return normalized
  return `${stripTrailingSlash(API_BASE_URL)}${normalized}`
}

export const toStaticUrl = (path) => {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  const normalized = normalizeLegacyStaticPath(normalizePath(path))
  if (!API_BASE_URL) return normalized
  return `${stripTrailingSlash(API_BASE_URL)}${normalized}`
}

export const toSockJsUrl = (path = '/ws') => {
  if (/^https?:\/\//i.test(path)) return path
  const normalized = normalizePath(path)
  if (!SOCKJS_BASE_URL) return normalized
  return `${stripTrailingSlash(SOCKJS_BASE_URL)}${normalized}`
}