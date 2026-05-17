const { WatchRoom } = require('../database')
const { getSocketIo } = require('./socketIo')
const { getRoomKey } = require('./watchRoomAccess')

async function getRegularParticipantCount(io, watchRoomId) {
  if (!io) {
    return 0
  }

  const roomKey = getRoomKey(watchRoomId)
  const sockets = await io.in(roomKey).fetchSockets()

  return sockets.filter((item) => !item.data.isAdminObserver).length
}

async function notifyRoomClosed(io, watchRoomId, message) {
  if (!io) {
    return
  }

  const roomKey = getRoomKey(watchRoomId)
  io.to(roomKey).emit('roomClosed', {
    watchRoomId,
    message: message || 'Комната закрыта',
  })
}

async function destroyWatchRoomIfEmpty(io, watchRoomId) {
  const socketIo = io || getSocketIo()

  if (!watchRoomId) {
    return false
  }

  const participantCount = await getRegularParticipantCount(socketIo, watchRoomId)

  if (participantCount > 0) {
    return false
  }

  const room = await WatchRoom.findByPk(watchRoomId)

  if (!room) {
    return false
  }

  await notifyRoomClosed(socketIo, watchRoomId, 'Комната закрыта — участники вышли')

  await WatchRoom.destroy({ where: { id: watchRoomId } })
  console.log(`Комната watch-${watchRoomId} удалена (нет участников онлайн)`)

  return true
}

async function purgeStaleWatchRooms(io) {
  const socketIo = io || getSocketIo()
  const rooms = await WatchRoom.findAll({ attributes: ['id'] })
  let removed = 0

  for (const room of rooms) {
    const destroyed = await destroyWatchRoomIfEmpty(socketIo, room.id)
    if (destroyed) {
      removed += 1
    }
  }

  return removed
}

module.exports = {
  getRegularParticipantCount,
  notifyRoomClosed,
  destroyWatchRoomIfEmpty,
  purgeStaleWatchRooms,
}
