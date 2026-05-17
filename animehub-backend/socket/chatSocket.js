const { Op } = require('sequelize')
const { ChatMessage, WatchRoom } = require('../database')
const { formatMessage } = require('../controllers/chatController')
const { areFriends, getChatRoomKey } = require('../utils/friendship')
const { getRoomKey } = require('../utils/watchRoomAccess')

async function notifyAdminWatchObservers(io, senderId, receiverId, message) {
  const room = await WatchRoom.findOne({
    where: {
      [Op.or]: [
        { creatorId: senderId, guestId: receiverId },
        { creatorId: receiverId, guestId: senderId },
      ],
    },
  })

  if (!room) {
    return
  }

  const roomKey = getRoomKey(room.id)
  const sockets = await io.in(roomKey).fetchSockets()

  sockets.forEach((item) => {
    if (item.data.isAdminObserver) {
      item.emit('watchPartyChat', {
        watchRoomId: room.id,
        message,
      })
    }
  })
}

function initChatSocket(io) {
  io.on('connection', (socket) => {
    const userId = socket.data.userId

    if (!userId) {
      return
    }

    socket.on('joinChat', async (payload, callback) => {
      try {
        const friendId = Number(payload?.friendId)

        if (!friendId) {
          if (typeof callback === 'function') {
            callback({ message: 'Укажите friendId' })
          }
          return
        }

        const isFriend = await areFriends(userId, friendId)

        if (!isFriend) {
          if (typeof callback === 'function') {
            callback({ message: 'Можно открыть чат только с другом' })
          }
          return
        }

        if (socket.data.activeChatFriendId) {
          const oldRoom = getChatRoomKey(userId, socket.data.activeChatFriendId)
          socket.leave(oldRoom)
        }

        const roomKey = getChatRoomKey(userId, friendId)
        socket.data.activeChatFriendId = friendId
        await socket.join(roomKey)

        if (typeof callback === 'function') {
          callback({ ok: true })
        }
      } catch (error) {
        console.error('joinChat error:', error)
        if (typeof callback === 'function') {
          callback({ message: 'Ошибка входа в чат' })
        }
      }
    })

    socket.on('sendChatMessage', async (payload, callback) => {
      try {
        const friendId = Number(payload?.friendId)
        const text = String(payload?.text || '').trim()

        if (!friendId || !text) {
          if (typeof callback === 'function') {
            callback({ message: 'Некорректное сообщение' })
          }
          return
        }

        if (text.length > 2000) {
          if (typeof callback === 'function') {
            callback({ message: 'Сообщение слишком длинное' })
          }
          return
        }

        const isFriend = await areFriends(userId, friendId)

        if (!isFriend) {
          if (typeof callback === 'function') {
            callback({ message: 'Можно писать только друзьям' })
          }
          return
        }

        const saved = await ChatMessage.create({
          senderId: userId,
          receiverId: friendId,
          text,
        })

        const message = formatMessage(saved)

        io.to(`user:${friendId}`).emit('chat:newMessage', message)
        io.to(`user:${userId}`).emit('chat:newMessage', message)

        await notifyAdminWatchObservers(io, userId, friendId, message)

        if (typeof callback === 'function') {
          callback({ ok: true, message })
        }
      } catch (error) {
        console.error('sendChatMessage error:', error)
        if (typeof callback === 'function') {
          callback({ message: 'Ошибка отправки' })
        }
      }
    })

    socket.on('disconnect', () => {
      if (socket.data.activeChatFriendId) {
        const roomKey = getChatRoomKey(userId, socket.data.activeChatFriendId)
        socket.leave(roomKey)
      }
    })
  })
}

module.exports = initChatSocket
