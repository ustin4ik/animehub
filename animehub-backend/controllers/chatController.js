const { Op } = require('sequelize')
const { ChatMessage } = require('../database')
const { areFriends } = require('../utils/friendship')

function formatMessage(message) {
  const plain = message.get({ plain: true })

  return {
    id: plain.id,
    senderId: plain.senderId,
    receiverId: plain.receiverId,
    text: plain.text,
    createdAt: plain.createdAt,
  }
}

async function getMessages(req, res) {
  try {
    const friendId = Number(req.params.friendId)

    if (!friendId) {
      return res.status(400).json({ message: 'Укажите id друга' })
    }

    const isFriend = await areFriends(req.user.id, friendId)

    if (!isFriend) {
      return res.status(403).json({ message: 'Можно читать переписку только с друзьями' })
    }

    const messages = await ChatMessage.findAll({
      where: {
        [Op.or]: [
          { senderId: req.user.id, receiverId: friendId },
          { senderId: friendId, receiverId: req.user.id },
        ],
      },
      order: [['createdAt', 'ASC']],
      limit: 200,
    })

    return res.json(messages.map(formatMessage))
  } catch (error) {
    console.error('getMessages error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  formatMessage,
  getMessages,
}
