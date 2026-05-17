import { API_BASE_URL } from '../config/env'
import { getToken } from './tokenStorage'

async function uploadFile(path, file) {
  const formData = new FormData()
  formData.append('file', file)

  const headers = {}
  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: formData,
  })

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const message = payload?.message || `Request failed with status ${response.status}`
    throw new Error(message)
  }

  return payload
}

export function uploadPoster(file) {
  return uploadFile('/upload/poster', file)
}

export function uploadAvatar(file) {
  return uploadFile('/upload/avatar', file)
}

export function uploadVideo(file) {
  return uploadFile('/upload/video', file)
}
