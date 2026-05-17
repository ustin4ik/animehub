const { Op, col } = require('sequelize')
const { User, Profile, Friend } = require('../database')
const { canUseFriendship } = require('../utils/adminFriendship')
const { sendUserNotification } = require('../utils/pushNotification')

const publicUserAttributes = ['id', 'login', 'email', 'role']

async function getAcceptedFriends(userId) {
  const friendships = await Friend.findAll({
    where: {
      status: 'accepted',
      [Op.or]: [{ userId }, { friendId: userId }],
    },
    attributes: ['id', 'userId', 'friendId'],
  })

  if (friendships.length === 0) {
    return []
  }

  const otherUserIds = friendships.map((item) =>
    item.userId === userId ? item.friendId : item.userId,
  )

  return User.findAll({
    where: {
      id: { [Op.in]: otherUserIds },
      role: { [Op.ne]: 'admin' },
    },
    attributes: publicUserAttributes,
    include: [{ model: Profile }],
  })
}

async function sendRequest(req, res) {
  try {
    const friendId = Number(req.body.friendId)

    if (!friendId) {
      return res.status(400).json({ message: 'Укажите friendId' })
    }

    if (friendId === req.user.id) {
      return res.status(400).json({ message: 'Нельзя добавить себя в друзья' })
    }

    const targetUser = await User.findByPk(friendId)

    if (!targetUser) {
      return res.status(404).json({ message: 'Пользователь не найден' })
    }

    const sender = await User.findByPk(req.user.id, { attributes: ['id', 'role'] })

    if (!canUseFriendship(sender?.role, targetUser.role)) {
      return res.status(400).json({
        message: 'Администратор не может участвовать в системе друзей',
      })
    }

    const existing = await Friend.findOne({
      where: {
        [Op.or]: [
          { userId: req.user.id, friendId },
          { userId: friendId, friendId: req.user.id },
        ],
      },
    })

    if (existing) {
      if (existing.status === 'accepted') {
        return res.status(400).json({ message: 'Пользователь уже в друзьях' })
      }

      if (existing.status === 'pending') {
        if (existing.userId === req.user.id) {
          return res.status(400).json({ message: 'Заявка уже отправлена' })
        }
        return res.status(400).json({ message: 'У вас уже есть входящая заявка от этого пользователя' })
      }

      if (existing.status === 'declined') {
        await existing.update({
          userId: req.user.id,
          friendId,
          status: 'pending',
        })
        return res.status(201).json(existing)
      }
    }

    const request = await Friend.create({
      userId: req.user.id,
      friendId,
      status: 'pending',
    })

    return res.status(201).json(request)
  } catch (error) {
    console.error('sendRequest error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function handleRequest(req, res) {
  try {
    const requestId = Number(req.params.id)
    const { status } = req.body

    if (!requestId) {
      return res.status(400).json({ message: 'Некорректный id заявки' })
    }

    if (!['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ message: 'status должен быть accepted или declined' })
    }

    const request = await Friend.findByPk(requestId)

    if (!request) {
      return res.status(404).json({ message: 'Заявка не найдена' })
    }

    if (request.friendId !== req.user.id) {
      return res.status(403).json({ message: 'Нет прав обработать эту заявку' })
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Заявка уже обработана' })
    }

    const requester = await User.findByPk(request.userId, { attributes: ['id', 'role'] })
    const responder = await User.findByPk(req.user.id, { attributes: ['id', 'role'] })

    if (!canUseFriendship(requester?.role, responder?.role)) {
      return res.status(400).json({
        message: 'Заявки с участием администратора недоступны',
      })
    }

    request.status = status
    await request.save()

    if (status === 'accepted') {
      await Friend.destroy({
        where: {
          id: { [Op.ne]: request.id },
          [Op.or]: [
            { userId: request.userId, friendId: request.friendId },
            { userId: request.friendId, friendId: request.userId },
          ],
        },
      })
    }

    const responderProfile = await User.findByPk(req.user.id, { attributes: ['login'] })
    const responderLogin = responderProfile?.login || 'Пользователь'

    if (status === 'declined') {
      await sendUserNotification({
        userId: request.userId,
        type: 'friend_declined',
        message: `${responderLogin} отклонил вашу заявку в друзья`,
        actionUrl: '/friends',
      })
    }

    if (status === 'accepted') {
      await sendUserNotification({
        userId: request.userId,
        type: 'friend_accepted',
        message: `${responderLogin} добавил вас в друзья`,
        actionUrl: '/friends',
      })
    }

    return res.json(request)
  } catch (error) {
    console.error('handleRequest error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getFriends(req, res) {
  try {
    const friends = await getAcceptedFriends(req.user.id)
    return res.json(friends)
  } catch (error) {
    console.error('getFriends error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getPendingRequests(req, res) {
  try {
    const requests = await Friend.findAll({
      where: {
        friendId: req.user.id,
        status: 'pending',
      },
      attributes: ['id', 'userId', 'friendId', 'status', 'createdAt'],
      include: [
        {
          model: User,
          as: 'user',
          attributes: publicUserAttributes,
          where: { role: { [Op.ne]: 'admin' } },
        },
      ],
      order: [[col('Friend.createdAt'), 'DESC']],
    })

    return res.json(requests.filter((item) => item.user))
  } catch (error) {
    console.error('getPendingRequests error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getSentRequests(req, res) {
  try {
    const requests = await Friend.findAll({
      where: {
        userId: req.user.id,
        status: 'pending',
      },
      attributes: ['id', 'userId', 'friendId', 'status', 'createdAt'],
      include: [
        {
          model: User,
          as: 'friend',
          attributes: publicUserAttributes,
          where: { role: { [Op.ne]: 'admin' } },
        },
      ],
      order: [[col('Friend.createdAt'), 'DESC']],
    })

    return res.json(requests.filter((item) => item.friend))
  } catch (error) {
    console.error('getSentRequests error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function removeFriend(req, res) {
  try {
    const friendId = Number(req.params.friendId)

    if (!friendId) {
      return res.status(400).json({ message: 'Укажите friendId' })
    }

    const friendship = await Friend.findOne({
      where: {
        status: 'accepted',
        [Op.or]: [
          { userId: req.user.id, friendId },
          { userId: friendId, friendId: req.user.id },
        ],
      },
    })

    if (!friendship) {
      return res.status(404).json({ message: 'Дружба не найдена' })
    }

    await friendship.destroy()

    return res.json({ message: 'Друг удалён' })
  } catch (error) {
    console.error('removeFriend error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  getAcceptedFriends,
  sendRequest,
  handleRequest,
  getFriends,
  getPendingRequests,
  getSentRequests,
  removeFriend,
}
