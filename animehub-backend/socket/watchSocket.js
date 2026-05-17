const { WatchRoom, User } = require('../database')
const { MAX_ROOM_USERS } = require('../controllers/watchController')
const { isAdminRole } = require('../utils/adminFriendship')
const { userCanAccessRoom, getRoomKey } = require('../utils/watchRoomAccess')
const { destroyWatchRoomIfEmpty } = require('../utils/watchRoomCleanup')

async function getRoomParticipantIds(io, roomKey, includeObservers) {
  const sockets = await io.in(roomKey).fetchSockets()
  const userIds = new Set()

  sockets.forEach((item) => {
    if (!item.data.userId) {
      return
    }
    if (!includeObservers && item.data.isAdminObserver) {
      return
    }
    userIds.add(item.data.userId)
  })

  return userIds
}

async function emitRoomParticipants(io, roomKey, watchRoomId) {
  const sockets = await io.in(roomKey).fetchSockets()
  const users = []
  const seen = new Set()

  sockets.forEach((item) => {
    if (item.data.isAdminObserver) {
      return
    }
    if (!item.data.userId || seen.has(item.data.userId)) {
      return
    }
    seen.add(item.data.userId)
    users.push({
      id: item.data.userId,
      login: item.data.userName || 'Пользователь',
    })
  })

  io.to(roomKey).emit('roomParticipants', {
    watchRoomId,
    users,
    maxUsers: MAX_ROOM_USERS,
  })
}

function buildRoomState(room) {
  return {
    watchRoomId: room.id,
    creatorId: room.creatorId,
    currentTime: room.currentTime,
    isPlaying: Boolean(room.isPlaying),
    animeId: room.animeId,
    episodeId: room.episodeId,
  }
}

async function isRoomCreator(watchRoomId, userId) {
  const room = await WatchRoom.findByPk(watchRoomId, { attributes: ['creatorId'] })
  return Boolean(room && room.creatorId === userId)
}

function initWatchSocket(io) {
  io.on('connection', (socket) => {
    socket.on('joinRoom', async (payload, callback) => {
      try {
        const userId = socket.data.userId

        if (!userId) {
          if (typeof callback === 'function') {
            callback({ message: 'Войдите в аккаунт для совместного просмотра' })
          }
          return
        }

        const watchRoomId = Number(payload?.watchRoomId)

        if (!watchRoomId) {
          if (typeof callback === 'function') {
            callback({ message: 'Укажите watchRoomId' })
          }
          return
        }

        const room = await WatchRoom.findByPk(watchRoomId)

        if (!room) {
          if (typeof callback === 'function') {
            callback({ message: 'Комната не найдена' })
          }
          return
        }

        const user = await User.findByPk(userId, { attributes: ['id', 'login', 'role'] })
        const isObserver = isAdminRole(user?.role)

        if (!userCanAccessRoom(room, userId, user?.role)) {
          if (typeof callback === 'function') {
            callback({ message: 'Нет доступа к комнате' })
          }
          return
        }

        const roomKey = getRoomKey(watchRoomId)
        const participantIds = await getRoomParticipantIds(io, roomKey, false)

        if (!isObserver && participantIds.size >= MAX_ROOM_USERS && !participantIds.has(userId)) {
          if (typeof callback === 'function') {
            callback({ message: 'В комнате уже максимум участников (2)' })
          }
          return
        }

        socket.data.watchRoomId = watchRoomId
        socket.data.userName = user?.login || 'Пользователь'
        socket.data.isAdminObserver = isObserver

        await socket.join(roomKey)

        const roomState = buildRoomState(room)

        socket.emit('roomState', roomState)
        await emitRoomParticipants(io, roomKey, watchRoomId)

        if (!isObserver) {
          socket.to(roomKey).emit('userJoined', {
            userId,
            userName: socket.data.userName,
          })
        }

        if (typeof callback === 'function') {
          callback({
            ok: true,
            ...roomState,
            observeMode: isObserver,
          })
        }
      } catch (error) {
        console.error('joinRoom error:', error)
        if (typeof callback === 'function') {
          callback({ message: 'Ошибка при входе в комнату' })
        }
      }
    })

    socket.on('play', async (payload) => {
      try {
        const watchRoomId = socket.data.watchRoomId
        const userId = socket.data.userId

        if (!watchRoomId || !userId || socket.data.isAdminObserver) {
          return
        }

        const creator = await isRoomCreator(watchRoomId, userId)
        if (!creator) {
          return
        }

        const currentTime = Number(payload?.currentTime)
        const updateData = { isPlaying: true }

        if (!Number.isNaN(currentTime) && currentTime >= 0) {
          updateData.currentTime = currentTime
        }

        await WatchRoom.update(updateData, { where: { id: watchRoomId } })

        const roomKey = getRoomKey(watchRoomId)
        socket.to(roomKey).emit('play', {
          currentTime: updateData.currentTime,
          fromUserId: userId,
          from: socket.data.userName,
        })
      } catch (error) {
        console.error('play error:', error)
      }
    })

    socket.on('pause', async (payload) => {
      try {
        const watchRoomId = socket.data.watchRoomId
        const userId = socket.data.userId

        if (!watchRoomId || !userId || socket.data.isAdminObserver) {
          return
        }

        const creator = await isRoomCreator(watchRoomId, userId)
        if (!creator) {
          return
        }

        const currentTime = Number(payload?.currentTime)
        const updateData = { isPlaying: false }

        if (!Number.isNaN(currentTime) && currentTime >= 0) {
          updateData.currentTime = currentTime
        }

        await WatchRoom.update(updateData, { where: { id: watchRoomId } })

        const roomKey = getRoomKey(watchRoomId)
        socket.to(roomKey).emit('pause', {
          currentTime: updateData.currentTime,
          fromUserId: userId,
          from: socket.data.userName,
        })
      } catch (error) {
        console.error('pause error:', error)
      }
    })

    socket.on('seek', async (payload) => {
      try {
        const watchRoomId = socket.data.watchRoomId
        const userId = socket.data.userId

        if (!watchRoomId || !userId || socket.data.isAdminObserver) {
          return
        }

        const creator = await isRoomCreator(watchRoomId, userId)
        if (!creator) {
          return
        }

        const currentTime = Number(payload?.currentTime)
        if (Number.isNaN(currentTime) || currentTime < 0) {
          return
        }

        const isPlaying = payload?.isPlaying === true

        await WatchRoom.update(
          { currentTime, isPlaying },
          { where: { id: watchRoomId } },
        )

        const roomKey = getRoomKey(watchRoomId)
        socket.to(roomKey).emit('seek', {
          currentTime,
          isPlaying,
          fromUserId: userId,
          from: socket.data.userName,
        })
      } catch (error) {
        console.error('seek error:', error)
      }
    })

    socket.on('leaveRoom', async (payload, callback) => {
      try {
        const watchRoomId = socket.data.watchRoomId
        const userId = socket.data.userId
        const userName = socket.data.userName
        const isObserver = socket.data.isAdminObserver

        if (!watchRoomId) {
          if (typeof callback === 'function') {
            callback({ ok: true })
          }
          return
        }

        const roomKey = getRoomKey(watchRoomId)

        await socket.leave(roomKey)
        socket.data.watchRoomId = null
        socket.data.isAdminObserver = false

        if (!isObserver) {
          socket.to(roomKey).emit('userLeft', {
            userId,
            userName,
          })

          await emitRoomParticipants(io, roomKey, watchRoomId)
          setTimeout(() => {
            destroyWatchRoomIfEmpty(io, watchRoomId).catch((error) => {
              console.error('destroyWatchRoomIfEmpty error:', error)
            })
          }, 100)
        }

        if (typeof callback === 'function') {
          callback({ ok: true })
        }
      } catch (error) {
        console.error('leaveRoom error:', error)
        if (typeof callback === 'function') {
          callback({ message: 'Не удалось выйти из комнаты' })
        }
      }
    })

    socket.on('voiceSignal', (payload) => {
      const watchRoomId = socket.data.watchRoomId
      const userId = socket.data.userId

      if (!watchRoomId || !userId || socket.data.isAdminObserver) {
        return
      }

      const roomKey = getRoomKey(watchRoomId)

      socket.to(roomKey).emit('voiceSignal', {
        fromUserId: userId,
        type: payload?.type,
        data: payload?.data,
      })
    })

    socket.on('disconnect', async () => {
      const watchRoomId = socket.data.watchRoomId
      const userId = socket.data.userId
      const userName = socket.data.userName
      const isObserver = socket.data.isAdminObserver

      if (!watchRoomId || isObserver) {
        return
      }

      const roomKey = getRoomKey(watchRoomId)

      socket.to(roomKey).emit('userLeft', {
        userId,
        userName,
      })

      setTimeout(async () => {
        await emitRoomParticipants(io, roomKey, watchRoomId)
        await destroyWatchRoomIfEmpty(io, watchRoomId)
      }, 100)
    })
  })
}

module.exports = initWatchSocket
