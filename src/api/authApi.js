import { request } from './http'
import { disconnectChatSocket } from './chatSocket'
import { resetSocket } from './socketClient'
import { stopNotificationCenter } from '../services/notificationCenter'
import { saveToken, removeToken } from './tokenStorage'

export async function register({ login, email, password }) {
  const data = await request('/auth/register', {
    method: 'POST',
    body: { login, email, password },
  })

  if (data.token) {
    saveToken(data.token)
    resetSocket()
  }

  return data
}

export async function login({ login, email, password }) {
  const body = email ? { email, password } : { login, password }

  const data = await request('/auth/login', {
    method: 'POST',
    body,
  })

  if (data.token) {
    saveToken(data.token)
    resetSocket()
  }

  return data
}

export function logout() {
  removeToken()
  stopNotificationCenter()
  disconnectChatSocket()
  resetSocket()
  window.location.href = '/login'
}
