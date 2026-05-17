require('dotenv').config()
const jwt = require('jsonwebtoken')
const { User } = require('../database')

async function optionalAuth(req, res, next) {
  const header = req.headers.authorization

  if (!header || !header.startsWith('Bearer ')) {
    return next()
  }

  const token = header.slice('Bearer '.length).trim()

  if (!token) {
    return next()
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findByPk(decoded.id, {
      attributes: ['id', 'role'],
    })

    if (user) {
      req.user = {
        id: user.id,
        role: user.role,
      }
    }
  } catch {
    // гость
  }

  return next()
}

module.exports = optionalAuth
