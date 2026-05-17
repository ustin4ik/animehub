require('dotenv').config()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { Op } = require('sequelize')
const { User, Profile } = require('../database')
const { getAcceptedFriends } = require('./friendController')
const { getUserProfileStats } = require('../utils/userProfileStats')
const { promoteUserToAdminIfBootstrapMatch } = require('../utils/bootstrapAdmin')

const SALT_ROUNDS = 10
const TOKEN_EXPIRES_IN = '7d'

function createToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_EXPIRES_IN,
  })
}

function formatUser(user) {
  const plain = user.get({ plain: true })

  return {
    id: plain.id,
    login: plain.login,
    email: plain.email,
    role: plain.role,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
    profile: plain.Profile || null,
  }
}

async function register(req, res) {
  try {
    const { login, email, password } = req.body

    if (!login || !email || !password) {
      return res.status(400).json({ message: 'Укажите login, email и password' })
    }

    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ login }, { email }],
      },
    })

    if (existingUser) {
      if (existingUser.login === login) {
        return res.status(400).json({ message: 'Логин уже занят' })
      }
      return res.status(400).json({ message: 'Email уже занят' })
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

    const user = await User.create({
      login,
      email,
      passwordHash,
      role: 'user',
    })

    console.log(`[auth] Новый пользователь: ${user.login} (${user.email})`)

    await Profile.create({ userId: user.id })

    await promoteUserToAdminIfBootstrapMatch(user)
    await user.reload()

    const userWithProfile = await User.findByPk(user.id, {
      include: [{ model: Profile }],
    })

    const token = createToken(userWithProfile)

    return res.status(201).json({
      token,
      user: formatUser(userWithProfile),
    })
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Некорректные данные' })
    }

    console.error('register error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function login(req, res) {
  try {
    const { login, email, password } = req.body
    const identifier = login || email

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Укажите login или email и password' })
    }

    const user = await User.findOne({
      where: {
        [Op.or]: [{ login: identifier }, { email: identifier }],
      },
      include: [{ model: Profile }],
    })

    if (!user) {
      return res.status(401).json({ message: 'Неверный логин или пароль' })
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash)

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Неверный логин или пароль' })
    }

    await promoteUserToAdminIfBootstrapMatch(user)
    await user.reload()

    const token = createToken(user)

    return res.json({
      token,
      user: formatUser(user),
    })
  } catch (error) {
    console.error('login error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getMe(req, res) {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [{ model: Profile }],
    })

    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' })
    }

    await promoteUserToAdminIfBootstrapMatch(user)
    await user.reload()

    const friends = await getAcceptedFriends(req.user.id)
    const stats = await getUserProfileStats(req.user.id, { friendsCount: friends.length })

    return res.json({
      ...formatUser(user),
      stats,
    })
  } catch (error) {
    console.error('getMe error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  register,
  login,
  getMe,
}
