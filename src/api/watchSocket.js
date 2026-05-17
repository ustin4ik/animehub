import { connectSocket, connectSocketAndWait, getSocket } from './socketClient'

let activeWatchRoomId = null
let reconnectHandlerBound = false

function ensureReconnectHandler() {
  if (reconnectHandlerBound) {
    return
  }

  const activeSocket = getSocket()

  activeSocket.on('connect', () => {
    if (!activeWatchRoomId) {
      return
    }

    joinWatchRoomSocket(activeWatchRoomId).catch(() => {
      // WatchPartyPanel покажет подсказку при необходимости
    })
  })

  reconnectHandlerBound = true
}

export function setActiveWatchRoomId(watchRoomId) {
  if (!watchRoomId) {
    activeWatchRoomId = null
    return
  }

  const nextId = Number(watchRoomId)
  activeWatchRoomId = Number.isFinite(nextId) && nextId > 0 ? nextId : null
}

export function getWatchSocket() {
  return getSocket()
}

export function connectWatchSocket() {
  ensureReconnectHandler()
  return connectSocket()
}

export function disconnectWatchSocket() {
  setActiveWatchRoomId(null)
}

export async function joinWatchRoomSocket(watchRoomId) {
  ensureReconnectHandler()
  setActiveWatchRoomId(watchRoomId)

  const activeSocket = await connectSocketAndWait()

  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('Сервер не ответил при входе в комнату'))
    }, 15000)

    activeSocket.emit('joinRoom', { watchRoomId }, (response) => {
      window.clearTimeout(timer)

      if (response?.ok) {
        resolve(response)
        return
      }

      reject(new Error(response?.message || 'Не удалось войти в комнату'))
    })
  })
}

export async function leaveWatchRoomSocket() {
  setActiveWatchRoomId(null)

  const activeSocket = getSocket()

  if (!activeSocket.connected) {
    return { ok: true }
  }

  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      resolve({ ok: true })
    }, 8000)

    activeSocket.emit('leaveRoom', {}, (response) => {
      window.clearTimeout(timer)

      if (response?.ok) {
        resolve(response)
        return
      }

      reject(new Error(response?.message || 'Не удалось выйти из комнаты'))
    })
  })
}

export function emitWatchPlay(payload = {}) {
  getWatchSocket().emit('play', payload)
}

export function emitWatchPause(payload = {}) {
  getWatchSocket().emit('pause', payload)
}

export function emitWatchSeek(payload) {
  const data = typeof payload === 'number' ? { currentTime: payload } : payload
  getWatchSocket().emit('seek', data)
}

export function emitVoiceSignal(type, data) {
  getWatchSocket().emit('voiceSignal', { type, data })
}
