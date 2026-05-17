require('dotenv').config()
const jwt = require('jsonwebtoken')
const { User } = require('../database')

async function auth(req, res, next) {
  const header = req.headers.authorization

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Токен не предоставлен' })
  }

  const token = header.slice('Bearer '.length).trim()

  if (!token) {
    return res.status(401).json({ message: 'Токен не предоставлен' })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    const user = await User.findByPk(decoded.id, {
      attributes: ['id', 'role'],
    })

    if (!user) {
      return res.status(401).json({ message: 'Пользователь не найден' })
    }

    req.user = {
      id: user.id,
      role: user.role,
    }
    next()
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Недействительный токен' })
    }

    console.error('auth middleware error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = auth
