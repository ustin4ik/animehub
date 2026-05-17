const { SupportMessage, User } = require('../database')

async function createMessage(req, res) {
  try {
    const { subject, message } = req.body

    if (!subject || !message) {
      return res.status(400).json({ message: 'Укажите subject и message' })
    }

    const ticket = await SupportMessage.create({
      userId: req.user.id,
      subject,
      message,
      status: 'new',
    })

    return res.status(201).json(ticket)
  } catch (error) {
    console.error('createMessage error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getUserMessages(req, res) {
  try {
    const messages = await SupportMessage.findAll({
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']],
    })

    return res.json(messages)
  } catch (error) {
    console.error('getUserMessages error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getAllMessages(req, res) {
  try {
    const messages = await SupportMessage.findAll({
      include: [{ model: User, attributes: ['id', 'login', 'email'] }],
      order: [['createdAt', 'DESC']],
    })

    return res.json(messages)
  } catch (error) {
    console.error('getAllMessages error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function replyToMessage(req, res) {
  try {
    const messageId = Number(req.params.id)
    const { reply } = req.body

    if (!messageId) {
      return res.status(400).json({ message: 'Некорректный id сообщения' })
    }

    if (!reply) {
      return res.status(400).json({ message: 'Укажите текст ответа' })
    }

    const ticket = await SupportMessage.findByPk(messageId)

    if (!ticket) {
      return res.status(404).json({ message: 'Обращение не найдено' })
    }

    ticket.adminReply = reply
    ticket.status = 'resolved'
    await ticket.save()

    return res.json(ticket)
  } catch (error) {
    console.error('replyToMessage error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function deleteMessage(req, res) {
  try {
    const messageId = Number(req.params.id)

    if (!messageId) {
      return res.status(400).json({ message: 'Некорректный id обращения' })
    }

    const ticket = await SupportMessage.findByPk(messageId)

    if (!ticket) {
      return res.status(404).json({ message: 'Обращение не найдено' })
    }

    await ticket.destroy()

    return res.json({ message: 'Обращение удалено' })
  } catch (error) {
    console.error('deleteMessage error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  createMessage,
  getUserMessages,
  getAllMessages,
  replyToMessage,
  deleteMessage,
}
