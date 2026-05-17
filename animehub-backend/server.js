require('dotenv').config()

const path = require('path')
const http = require('http')
const express = require('express')
const cors = require('cors')
const { Server } = require('socket.io')
const { sequelize } = require('./database')
const { runMigrations } = require('./database/runMigrations')
const initWatchSocket = require('./socket/watchSocket')
const applySocketAuth = require('./socket/socketAuth')
const initChatSocket = require('./socket/chatSocket')
const { setIo } = require('./utils/socketIo')
const chatRoutes = require('./routes/chatRoutes')

const authRoutes = require('./routes/authRoutes')
const userRoutes = require('./routes/userRoutes')
const friendRoutes = require('./routes/friendRoutes')
const animeRoutes = require('./routes/animeRoutes')
const moodRoutes = require('./routes/moodRoutes')
const reviewRoutes = require('./routes/reviewRoutes')
const episodeRatingRoutes = require('./routes/episodeRatingRoutes')
const toplistRoutes = require('./routes/toplistRoutes')
const cardRoutes = require('./routes/cardRoutes')
const supportRoutes = require('./routes/supportRoutes')
const watchRoutes = require('./routes/watchRoutes')
const watchProgressRoutes = require('./routes/watchProgressRoutes')
const adminRoutes = require('./routes/adminRoutes')
const uploadRoutes = require('./routes/uploadRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const userTierListRoutes = require('./routes/userTierListRoutes')
const { ensureUploadDirs } = require('./utils/fileStorage')
const {
  getAllowedClientOrigins,
  applyUploadCorsHeaders,
  normalizeOrigin,
} = require('./utils/corsConfig')
const { bootstrapAdminFromEnv } = require('./utils/bootstrapAdmin')

const app = express()
const httpServer = http.createServer(app)
const PORT = process.env.PORT || 3000
const CLIENT_URL = normalizeOrigin(process.env.CLIENT_URL) || 'http://localhost:5173'
const allowedOrigins = getAllowedClientOrigins()
const UPLOAD_REQUEST_TIMEOUT_MS = Number(process.env.UPLOAD_REQUEST_TIMEOUT_MS) || 60 * 60 * 1000

httpServer.requestTimeout = UPLOAD_REQUEST_TIMEOUT_MS
httpServer.headersTimeout = UPLOAD_REQUEST_TIMEOUT_MS

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
})

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
        callback(null, true)
        return
      }
      callback(new Error('Запрос заблокирован CORS'))
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '2mb' }))
ensureUploadDirs()

const uploadsPath = path.join(__dirname, 'uploads')
const cardsUploadPath = path.join(__dirname, 'uploads', 'cards')

app.use('/uploads/cards', express.static(cardsUploadPath))

app.use('/uploads', (req, res, next) => {
  applyUploadCorsHeaders(req, res, allowedOrigins)
  next()
})

app.use(
  '/uploads',
  express.static(uploadsPath, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('.mp4')) {
        res.setHeader('Content-Type', 'video/mp4')
      }
      if (filePath.endsWith('.webm')) {
        res.setHeader('Content-Type', 'video/webm')
      }
      if (filePath.endsWith('.mkv')) {
        res.setHeader('Content-Type', 'video/x-matroska')
      }
      if (filePath.endsWith('.jpg') || filePath.endsWith('.jpeg')) {
        res.setHeader('Content-Type', 'image/jpeg')
      }
      if (filePath.endsWith('.png')) {
        res.setHeader('Content-Type', 'image/png')
      }
      if (filePath.endsWith('.webp')) {
        res.setHeader('Content-Type', 'image/webp')
      }
      res.setHeader('Accept-Ranges', 'bytes')
    },
  }),
)

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/friends', friendRoutes)
app.use('/api/episodes', episodeRatingRoutes)
app.use('/api/anime', animeRoutes)
app.use('/api/moods', moodRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/toplist', toplistRoutes)
app.use('/api/cards', cardRoutes)
app.use('/api/support', supportRoutes)
app.use('/api/watch', watchRoutes)
app.use('/api/watch', watchProgressRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/tierlist', userTierListRoutes)
app.use('/api/chat', chatRoutes)

app.use((req, res) => {
  res.status(404).json({ message: 'Маршрут не найден' })
})

app.use((err, req, res, next) => {
  console.error(err)
  res.status(err.status || 500).json({
    message: err.message || 'Ошибка сервера',
  })
})

setIo(io)
applySocketAuth(io)
initWatchSocket(io)
initChatSocket(io)

async function startServer() {
  try {
    if (!process.env.JWT_SECRET) {
      console.error('Ошибка: задайте JWT_SECRET в переменных окружения')
      process.exit(1)
    }

    if (
      process.env.NODE_ENV === 'production' &&
      process.env.JWT_SECRET === 'super_secret_key'
    ) {
      console.error('Ошибка: смените JWT_SECRET перед выкладкой на хостинг')
      process.exit(1)
    }

    await sequelize.authenticate()
    await sequelize.sync({ force: false })
    await runMigrations()
    await bootstrapAdminFromEnv()
    console.log('База данных синхронизирована')

    httpServer.listen(PORT, () => {
      console.log(`Сервер запущен на порту ${PORT}`)
      console.log(`WebSocket (socket.io) доступен на порту ${PORT}`)
      console.log(`Разрешённые фронтенды: ${allowedOrigins.join(', ')}`)
      console.log(`Таймаут загрузки файлов: ${Math.round(UPLOAD_REQUEST_TIMEOUT_MS / 60000)} мин`)
    })
  } catch (error) {
    console.error('Ошибка запуска сервера:', error)
    process.exit(1)
  }
}

startServer()
