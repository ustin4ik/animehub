const jwt = require('jsonwebtoken')

function applySocketAuth(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token

    if (!token) {
      next(new Error('Требуется авторизация'))
      return
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const userId = Number(decoded.id)

      if (!userId) {
        next(new Error('Некорректный токен'))
        return
      }

      socket.data.userId = userId
      next()
    } catch {
      next(new Error('Некорректный токен'))
    }
  })

  io.on('connection', (socket) => {
    const userId = socket.data.userId
    if (userId) {
      socket.join(`user:${userId}`)
    }
  })
}

module.exports = applySocketAuth
