const { User } = require('../database')

async function roleCheck(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Требуется авторизация' })
  }

  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'role'],
    })

    if (!user) {
      return res.status(401).json({ message: 'Пользователь не найден' })
    }

    req.user.role = user.role

    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Доступ запрещён' })
    }

    next()
  } catch (error) {
    console.error('roleCheck error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = roleCheck
