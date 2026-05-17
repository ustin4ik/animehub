const { Notification } = require('../database')
const { getSocketIo } = require('./socketIo')

function formatNotification(item) {
  const plain = item.get ? item.get({ plain: true }) : item

  return {
    id: plain.id,
    userId: plain.userId,
    type: plain.type,
    message: plain.message,
    actionUrl: plain.actionUrl || null,
    isRead: plain.isRead,
    createdAt: plain.createdAt,
  }
}

async function sendUserNotification({ userId, type, message, actionUrl = null }) {
  const notification = await Notification.create({
    userId,
    type,
    message,
    actionUrl,
  })

  const payload = formatNotification(notification)
  const io = getSocketIo()

  if (io) {
    const room = `user:${Number(userId)}`
    io.to(room).emit('notification:new', payload)
  }

  return payload
}

module.exports = {
  formatNotification,
  sendUserNotification,
}
