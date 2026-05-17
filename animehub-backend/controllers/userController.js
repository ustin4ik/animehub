const { Op } = require('sequelize')
const { User, Profile, Friend, ToplistItem, Card, Anime, Episode } = require('../database')
const { normalizeUploadPath, deleteFileByPublicPath } = require('../utils/fileStorage')
const { getAcceptedFriends } = require('./friendController')
const { formatCardResponse } = require('./cardController')
const { areFriends } = require('../utils/friendship')
const { getUserProfileStats } = require('../utils/userProfileStats')

async function getFriendshipStatus(viewerId, profileUserId) {
  const viewer = Number(viewerId)
  const profileUser = Number(profileUserId)

  if (!viewer) {
    return 'guest'
  }

  if (viewer === profileUser) {
    return 'self'
  }

  const [viewerUser, profileUserRow] = await Promise.all([
    User.findByPk(viewer, { attributes: ['role'] }),
    User.findByPk(profileUser, { attributes: ['role'] }),
  ])

  if (
    profileUserRow?.role === 'admin' ||
    viewerUser?.role === 'admin'
  ) {
    return 'unavailable'
  }

  if (await areFriends(viewer, profileUser)) {
    return 'friend'
  }

  const pendingRow = await Friend.findOne({
    where: {
      status: 'pending',
      [Op.or]: [
        { userId: viewer, friendId: profileUser },
        { userId: profileUser, friendId: viewer },
      ],
    },
  })

  if (!pendingRow) {
    return 'none'
  }

  if (pendingRow.userId === viewer) {
    return 'pending_sent'
  }

  return 'pending_received'
}

function formatPublicUser(user, options = {}) {
  const plain = user.get({ plain: true })

  const result = {
    id: plain.id,
    login: plain.login,
    profile: plain.Profile || null,
  }

  if (options.includeAdminFields) {
    result.email = plain.email
    result.role = plain.role
    result.createdAt = plain.createdAt
  }

  return result
}

async function getProfile(req, res) {
  try {
    const userId = Number(req.params.id)

    if (!userId) {
      return res.status(400).json({ message: 'Некорректный id пользователя' })
    }

    const user = await User.findByPk(userId, {
      attributes: { exclude: ['passwordHash'] },
      include: [{ model: Profile }],
    })

    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' })
    }

    const viewerId = req.user?.id || null
    const isOwner = viewerId === userId
    const viewerIsAdmin = req.user?.role === 'admin'

    const friendsPromise = getAcceptedFriends(userId)

    const [friends, toplist, mountedCards, friendshipStatus, stats] = await Promise.all([
      friendsPromise,
      ToplistItem.findAll({
        where: { userId },
        include: [{ model: Anime }],
        order: [['position', 'ASC']],
      }),
      Card.findAll({
        where: { userId, isMountedOnProfile: true },
        include: [{ model: Episode, include: [{ model: Anime }] }],
        order: [['profileZ', 'ASC'], ['receivedAt', 'DESC']],
      }),
      getFriendshipStatus(viewerId, userId),
      friendsPromise.then((friendsList) =>
        getUserProfileStats(userId, { friendsCount: friendsList.length }),
      ),
    ])

    return res.json({
      ...formatPublicUser(user, { includeAdminFields: viewerIsAdmin }),
      stats,
      friends: friends.map((friend) => formatPublicUser(friend)),
      toplist,
      mountedProfileCards: mountedCards.map((card) => formatCardResponse(card, req)),
      friendshipStatus,
      isOwnProfile: isOwner,
      viewerIsAdmin,
    })
  } catch (error) {
    console.error('getProfile error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function updateProfile(req, res) {
  try {
    const { avatarUrl, statusText, birthDate } = req.body

    const profile = await Profile.findOne({ where: { userId: req.user.id } })

    if (!profile) {
      return res.status(404).json({ message: 'Профиль не найден' })
    }

    if (avatarUrl !== undefined) {
      const previousAvatarUrl = profile.avatarUrl
      const nextAvatarUrl = normalizeUploadPath(avatarUrl)
      profile.avatarUrl = nextAvatarUrl

      if (previousAvatarUrl && previousAvatarUrl !== nextAvatarUrl) {
        deleteFileByPublicPath(previousAvatarUrl)
      }
    }
    if (statusText !== undefined) {
      profile.statusText = statusText
    }
    if (birthDate !== undefined) {
      profile.birthDate = birthDate || null
    }

    await profile.save()

    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['passwordHash'] },
      include: [{ model: Profile }],
    })

    const friends = await getAcceptedFriends(req.user.id)
    const stats = await getUserProfileStats(req.user.id, { friendsCount: friends.length })

    return res.json({
      ...formatPublicUser(user),
      stats,
    })
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Некорректные данные' })
    }

    console.error('updateProfile error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function searchUsers(req, res) {
  try {
    const login = String(req.query.query || req.query.login || '').trim()

    if (!login) {
      return res.status(400).json({ message: 'Укажите query для поиска' })
    }

    const users = await User.findAll({
      where: {
        login: {
          [Op.like]: `%${login}%`,
        },
        role: {
          [Op.ne]: 'admin',
        },
      },
      attributes: { exclude: ['passwordHash'] },
      include: [{ model: Profile }],
      limit: 20,
    })

    return res.json(users.map((item) => formatPublicUser(item)))
  } catch (error) {
    console.error('searchUsers error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  getProfile,
  updateProfile,
  searchUsers,
}
