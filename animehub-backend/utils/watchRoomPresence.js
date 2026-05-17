const { WatchRoom, User, Anime } = require('../database')
const { getSocketIo } = require('./socketIo')
const { getRoomKey } = require('./watchRoomAccess')
const { purgeStaleWatchRooms } = require('./watchRoomCleanup')

async function getOnlineUserIdsInWatchRoom(watchRoomId) {
  const io = getSocketIo()
  if (!io) {
    return new Set()
  }

  const roomKey = getRoomKey(watchRoomId)
  const sockets = await io.in(roomKey).fetchSockets()
  const userIds = new Set()

  sockets.forEach((item) => {
    if (item.data.userId && !item.data.isAdminObserver) {
      userIds.add(item.data.userId)
    }
  })

  return userIds
}

async function buildWatchPresenceByUserId() {
  const io = getSocketIo()
  await purgeStaleWatchRooms(io)

  const rooms = await WatchRoom.findAll({
    include: [
      { model: User, as: 'creator', attributes: ['id', 'login'] },
      { model: User, as: 'guest', attributes: ['id', 'login'] },
    ],
  })

  const presenceByUserId = {}

  for (const room of rooms) {
    const plain = room.get({ plain: true })
    const onlineIds = await getOnlineUserIdsInWatchRoom(plain.id)

    const members = [
      { userId: plain.creatorId, role: 'creator', login: plain.creator?.login },
      { userId: plain.guestId, role: 'guest', login: plain.guest?.login },
    ].filter((item) => item.userId)

    for (const member of members) {
      const isOnline = onlineIds.has(member.userId)

      if (!isOnline) {
        continue
      }

      presenceByUserId[member.userId] = {
        roomId: plain.id,
        animeId: plain.animeId,
        episodeId: plain.episodeId,
        role: member.role,
        online: true,
        roomActive: true,
      }
    }
  }

  return presenceByUserId
}

async function listWatchRoomsForAdmin() {
  const io = getSocketIo()
  await purgeStaleWatchRooms(io)

  const rooms = await WatchRoom.findAll({
    include: [
      { model: User, as: 'creator', attributes: ['id', 'login'] },
      { model: User, as: 'guest', attributes: ['id', 'login'] },
      { model: Anime, attributes: ['id', 'title'] },
    ],
    order: [['startedAt', 'DESC']],
  })

  const result = []

  for (const room of rooms) {
    const plain = room.get({ plain: true })
    const onlineIds = await getOnlineUserIdsInWatchRoom(plain.id)

    if (onlineIds.size === 0) {
      continue
    }

    result.push({
      id: plain.id,
      animeId: plain.animeId,
      animeTitle: plain.Anime?.title || `Аниме #${plain.animeId}`,
      episodeId: plain.episodeId,
      creator: plain.creator,
      guest: plain.guest,
      onlineCount: onlineIds.size,
      isLive: true,
    })
  }

  return result
}

module.exports = {
  getOnlineUserIdsInWatchRoom,
  buildWatchPresenceByUserId,
  listWatchRoomsForAdmin,
}
