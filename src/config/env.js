export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '')

// В dev без VITE_SOCKET_URL — тот же origin, socket.io идёт через proxy Vite
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || ''

export function normalizeMediaInput(url) {
  if (!url) {
    return ''
  }

  const trimmed = String(url).trim()
  if (!trimmed) {
    return ''
  }

  if (trimmed.startsWith('/uploads/')) {
    return trimmed
  }

  const uploadsIndex = trimmed.indexOf('/uploads/')
  if (uploadsIndex >= 0) {
    return trimmed.slice(uploadsIndex)
  }

  if (trimmed.startsWith('uploads/')) {
    return `/${trimmed}`
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }

  return trimmed
}

export function resolveMediaUrl(url) {
  const normalized = normalizeMediaInput(url)
  if (!normalized) {
    return null
  }

  if (
    normalized.startsWith('http://') ||
    normalized.startsWith('https://') ||
    normalized.startsWith('data:') ||
    normalized.startsWith('blob:')
  ) {
    return normalized
  }

  const path = normalized.startsWith('/') ? normalized : `/${normalized}`

  if (import.meta.env.DEV) {
    return path
  }

  return `${API_ORIGIN}${path}`
}
