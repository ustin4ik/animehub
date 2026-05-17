const { Op } = require('sequelize')
const { Notification } = require('../database')
const { formatNotification } = require('../utils/pushNotification')

const FRIEND_RESPONSE_TYPES = ['friend_accepted', 'friend_declined']
const STALE_FRIEND_RESPONSE_MS = 2 * 60 * 1000

const unreadCondition = {
  [Op.or]: [{ isRead: false }, { isRead: 0 }],
}

async function purgeStaleFriendResponses(userId) {
  const staleBefore = new Date(Date.now() - STALE_FRIEND_RESPONSE_MS)

  await Notification.update(
    { isRead: true },
    {
      where: {
        userId,
        type: { [Op.in]: FRIEND_RESPONSE_TYPES },
        createdAt: { [Op.lt]: staleBefore },
        ...unreadCondition,
      },
    },
  )
}

async function getNotifications(req, res) {
  try {
    await purgeStaleFriendResponses(req.user.id)

    const items = await Notification.findAll({
      where: {
        userId: req.user.id,
        ...unreadCondition,
      },
      order: [['createdAt', 'DESC']],
      limit: 20,
    })

    return res.json(items.map(formatNotification))
  } catch (error) {
    console.error('getNotifications error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function markAllRead(req, res) {
  try {
    await Notification.update(
      { isRead: true },
      {
        where: {
          userId: req.user.id,
          ...unreadCondition,
        },
      },
    )

    return res.json({ message: 'Уведомления прочитаны' })
  } catch (error) {
    console.error('markAllRead error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function markOneRead(req, res) {
  try {
    const notificationId = Number(req.params.id)

    if (!notificationId) {
      return res.status(400).json({ message: 'Некорректный id уведомления' })
    }

    const [updatedCount] = await Notification.update(
      { isRead: true },
      {
        where: {
          id: notificationId,
          userId: req.user.id,
          ...unreadCondition,
        },
      },
    )

    if (!updatedCount) {
      const existing = await Notification.findOne({
        where: { id: notificationId, userId: req.user.id },
      })

      if (!existing) {
        return res.status(404).json({ message: 'Уведомление не найдено' })
      }

      return res.json(formatNotification(existing))
    }

    const notification = await Notification.findOne({
      where: { id: notificationId, userId: req.user.id },
    })

    return res.json(formatNotification(notification))
  } catch (error) {
    console.error('markOneRead error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function markFriendResponsesRead(req, res) {
  try {
    await Notification.update(
      { isRead: true },
      {
        where: {
          userId: req.user.id,
          type: { [Op.in]: FRIEND_RESPONSE_TYPES },
          ...unreadCondition,
        },
      },
    )

    return res.json({ message: 'Уведомления о друзьях скрыты' })
  } catch (error) {
    console.error('markFriendResponsesRead error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  getNotifications,
  markAllRead,
  markOneRead,
  markFriendResponsesRead,
}
