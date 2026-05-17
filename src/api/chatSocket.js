import { connectSocket, connectSocketAndWait, disconnectSocket, getSocket } from './socketClient'

export function getChatSocket() {
  return getSocket()
}

export function connectChatSocket() {
  return connectSocket()
}

export function disconnectChatSocket() {
  disconnectSocket()
}

export async function joinFriendChat(friendId) {
  const activeSocket = await connectSocketAndWait()

  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('Таймаут при открытии чата'))
    }, 15000)

    activeSocket.emit('joinChat', { friendId }, (response) => {
      window.clearTimeout(timer)

      if (response?.ok) {
        resolve()
        return
      }
      reject(new Error(response?.message || 'Не удалось открыть чат'))
    })
  })
}

export function sendChatMessage(friendId, text) {
  const activeSocket = connectChatSocket()

  return new Promise((resolve, reject) => {
    activeSocket.emit('sendChatMessage', { friendId, text }, (response) => {
      if (response?.ok) {
        resolve(response.message)
        return
      }
      reject(new Error(response?.message || 'Не удалось отправить сообщение'))
    })
  })
}
