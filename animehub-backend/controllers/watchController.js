const { WatchRoom, Anime, Episode, User } = require('../database')
const { areFriends } = require('../utils/friendship')
const { sendUserNotification } = require('../utils/pushNotification')
const { isAdminRole } = require('../utils/adminFriendship')
const { userCanAccessRoom, userIsRoomMember } = require('../utils/watchRoomAccess')
const { getSocketIo } = require('../utils/socketIo')
const { notifyRoomClosed, destroyWatchRoomIfEmpty } = require('../utils/watchRoomCleanup')

const MAX_ROOM_USERS = 2

function buildRoomLink(animeId, roomId) {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'
  return `${clientUrl}/catalog/${animeId}?room=${roomId}`
}

function formatRoomUser(user) {
  if (!user) {
    return null
  }

  return {
    id: user.id,
    login: user.login,
  }
}

function formatRoomResponse(room) {
  const plain = room.get({ plain: true })

  return {
    id: plain.id,
    animeId: plain.animeId,
    episodeId: plain.episodeId,
    currentTime: plain.currentTime,
    isPlaying: Boolean(plain.isPlaying),
    startedAt: plain.startedAt,
    creator: formatRoomUser(plain.creator),
    guest: formatRoomUser(plain.guest),
    link: buildRoomLink(plain.animeId, plain.id),
  }
}

async function getRoomWithUsers(roomId) {
  return WatchRoom.findByPk(roomId, {
    include: [
      { model: User, as: 'creator', attributes: ['id', 'login'] },
      { model: User, as: 'guest', attributes: ['id', 'login'] },
    ],
  })
}

async function createRoom(req, res) {
  try {
    if (isAdminRole(req.user.role)) {
      return res.status(403).json({ message: 'Администратор не может создавать комнаты' })
    }

    const animeId = Number(req.body.animeId)
    const episodeId = Number(req.body.episodeId)

    if (!animeId || !episodeId) {
      return res.status(400).json({ message: 'Укажите animeId и episodeId' })
    }

    const episode = await Episode.findOne({
      where: { id: episodeId, animeId },
    })

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена для этого аниме' })
    }

    const anime = await Anime.findByPk(animeId)

    if (!anime) {
      return res.status(404).json({ message: 'Аниме не найдено' })
    }

    const room = await WatchRoom.create({
      animeId,
      episodeId,
      creatorId: req.user.id,
      currentTime: 0,
    })

    const fullRoom = await getRoomWithUsers(room.id)

    return res.status(201).json(formatRoomResponse(fullRoom))
  } catch (error) {
    console.error('createRoom error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getRoom(req, res) {
  try {
    const roomId = Number(req.params.id)

    if (!roomId) {
      return res.status(400).json({ message: 'Некорректный id комнаты' })
    }

    const room = await getRoomWithUsers(roomId)

    if (!room) {
      return res.status(404).json({ message: 'Комната не найдена' })
    }

    if (req.user && !userCanAccessRoom(room, req.user.id, req.user.role)) {
      return res.status(403).json({ message: 'Нет доступа к этой комнате' })
    }

    const response = formatRoomResponse(room)
    if (req.user && isAdminRole(req.user.role)) {
      response.observeMode = true
    }
    return res.json(response)
  } catch (error) {
    console.error('getRoom error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function inviteGuest(req, res) {
  try {
    if (isAdminRole(req.user.role)) {
      return res.status(403).json({ message: 'Администратор не может приглашать в комнаты' })
    }

    const roomId = Number(req.params.id)
    const friendId = Number(req.body.friendId)

    if (!roomId || !friendId) {
      return res.status(400).json({ message: 'Укажите комнату и друга' })
    }

    if (friendId === req.user.id) {
      return res.status(400).json({ message: 'Нельзя пригласить самого себя' })
    }

    const room = await WatchRoom.findByPk(roomId)

    if (!room) {
      return res.status(404).json({ message: 'Комната не найдена' })
    }

    if (room.creatorId !== req.user.id) {
      return res.status(403).json({ message: 'Приглашать может только создатель комнаты' })
    }

    const isFriend = await areFriends(req.user.id, friendId)

    if (!isFriend) {
      return res.status(403).json({ message: 'Можно пригласить только друга' })
    }

    if (room.guestId && room.guestId !== friendId) {
      return res.status(400).json({ message: 'В комнате уже есть приглашённый друг' })
    }

    room.guestId = friendId
    await room.save()

    const creator = await User.findByPk(req.user.id, { attributes: ['login'] })
    const creatorLogin = creator?.login || 'Друг'
    const actionUrl = buildRoomLink(room.animeId, room.id)

    await sendUserNotification({
      userId: friendId,
      type: 'watch_party_invite',
      message: `${creatorLogin} приглашает вас в комнату совместного просмотра`,
      actionUrl,
    })

    const fullRoom = await getRoomWithUsers(room.id)

    return res.json(formatRoomResponse(fullRoom))
  } catch (error) {
    console.error('inviteGuest error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function joinRoom(req, res) {
  try {
    const roomId = Number(req.params.id)
    const room = await WatchRoom.findByPk(roomId)

    if (!room) {
      return res.status(404).json({ message: 'Комната не найдена' })
    }

    if (!userCanAccessRoom(room, req.user.id, req.user.role)) {
      return res.status(403).json({ message: 'Вы не приглашены в эту комнату' })
    }

    const fullRoom = await getRoomWithUsers(room.id)
    const response = formatRoomResponse(fullRoom)

    if (isAdminRole(req.user.role)) {
      response.observeMode = true
    }

    return res.json(response)
  } catch (error) {
    console.error('joinRoom error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function leaveRoom(req, res) {
  try {
    const roomId = Number(req.params.id)
    const room = await WatchRoom.findByPk(roomId)

    if (!room) {
      return res.status(404).json({ message: 'Комната не найдена' })
    }

    if (!userCanAccessRoom(room, req.user.id, req.user.role)) {
      return res.status(403).json({ message: 'Нет доступа к этой комнате' })
    }

    if (isAdminRole(req.user.role)) {
      return res.json({ message: 'Наблюдение завершено', closed: false })
    }

    const io = getSocketIo()

    if (room.creatorId === req.user.id) {
      await notifyRoomClosed(io, roomId, 'Создатель закрыл комнату')
      await WatchRoom.destroy({ where: { id: roomId } })
      return res.json({ message: 'Комната закрыта', closed: true })
    }

    if (room.guestId === req.user.id) {
      room.guestId = null
      room.isPlaying = false
      await room.save()
      await destroyWatchRoomIfEmpty(io, roomId)
    }

    return res.json({ message: 'Вы вышли из комнаты', closed: false })
  } catch (error) {
    console.error('leaveRoom error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  createRoom,
  getRoom,
  inviteGuest,
  joinRoom,
  leaveRoom,
  buildRoomLink,
  userCanAccessRoom,
  userIsRoomMember,
  getRoomWithUsers,
  MAX_ROOM_USERS,
}
