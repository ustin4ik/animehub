import { io } from 'socket.io-client'
import { SOCKET_URL } from '../config/env'
import { getToken } from './tokenStorage'

let socket = null

function buildSocketAuthPayload() {
  return {
    token: getToken() || '',
  }
}

export function getSocket() {
  if (!socket) {
    const url = SOCKET_URL || undefined

    socket = io(url, {
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 12,
      reconnectionDelay: 1000,
      transports: ['polling', 'websocket'],
      withCredentials: true,
      auth: (callback) => {
        callback(buildSocketAuthPayload())
      },
    })

    socket.on('connect_error', () => {
      // connectSocketAndWait покажет текст ошибки
    })
  }
  return socket
}

export function resetSocket() {
  if (socket) {
    socket.removeAllListeners()
    socket.disconnect()
    socket = null
  }
}

export function waitForSocketConnect(activeSocket, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    if (!activeSocket) {
      reject(new Error('Сокет не инициализирован'))
      return
    }

    if (activeSocket.connected) {
      resolve(activeSocket)
      return
    }

    const timer = window.setTimeout(() => {
      cleanup()
      reject(new Error('Не удалось подключиться к серверу. Проверьте, что бэкенд запущен.'))
    }, timeoutMs)

    function cleanup() {
      window.clearTimeout(timer)
      activeSocket.off('connect', onConnect)
      activeSocket.off('connect_error', onError)
    }

    function onConnect() {
      cleanup()
      resolve(activeSocket)
    }

    function onError(error) {
      cleanup()
      const message = error?.message || 'Ошибка соединения с сервером'
      reject(new Error(message))
    }

    activeSocket.on('connect', onConnect)
    activeSocket.on('connect_error', onError)
  })
}

export function connectSocket() {
  const activeSocket = getSocket()
  const token = getToken()

  if (!token) {
    if (activeSocket.connected) {
      activeSocket.disconnect()
    }
    return activeSocket
  }

  if (!activeSocket.connected) {
    activeSocket.connect()
  }

  return activeSocket
}

export async function connectSocketAndWait() {
  const token = getToken()

  if (!token) {
    throw new Error('Войдите в аккаунт')
  }

  const activeSocket = connectSocket()
  return waitForSocketConnect(activeSocket)
}

export function disconnectSocket() {
  if (socket?.connected) {
    socket.disconnect()
  }
}
