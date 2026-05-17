const { Op } = require('sequelize')
const { buildWatchPresenceByUserId, listWatchRoomsForAdmin } = require('../utils/watchRoomPresence')
const { buildRoomLink } = require('./watchController')
const { formatMessage } = require('./chatController')
const {
  normalizeUploadPath,
  deleteFileByPublicPath,
} = require('../utils/fileStorage')
const { validateMoodTags, normalizeMoodTags } = require('../constants/moods')
const { isValidReleaseStatus, normalizeReleaseStatus } = require('../constants/releaseStatus')
const { recalculateEpisodeAverageRating } = require('../utils/episodeRating')

function formatAnimeForApi(anime) {
  if (!anime) {
    return null
  }

  const plain = typeof anime.get === 'function' ? anime.get({ plain: true }) : { ...anime }
  plain.moodTags = normalizeMoodTags(plain.moodTags)
  plain.status = normalizeReleaseStatus(plain.status) || plain.status || null
  return plain
}
const {
  sequelize,
  User,
  Profile,
  Friend,
  Anime,
  Genre,
  AnimeGenre,
  Episode,
  EpisodeRating,
  Card,
  Review,
  ToplistItem,
  SupportMessage,
  WatchRoom,
  AdminLog,
  ChatMessage,
  Notification,
  UserEpisodeWatch,
  UserTierList,
  UserTierListEntry,
} = require('../database')

function ensureAdmin(req, res) {
  if (req.user.role !== 'admin') {
    res.status(403).json({ message: 'Доступ запрещён' })
    return false
  }
  return true
}

async function logAdminAction(req, action, targetType, targetId) {
  try {
    await AdminLog.create({
      adminId: req.user.id,
      action,
      targetType,
      targetId,
    })
  } catch (error) {
    console.error('logAdminAction error:', error)
  }
}

async function recalculateAnimeRating(animeId) {
  const avgResult = await Review.findOne({
    where: { animeId },
    attributes: [[sequelize.fn('AVG', sequelize.col('rating')), 'avgRating']],
    raw: true,
  })

  const averageRating = avgResult?.avgRating ? Number(avgResult.avgRating) : 0
  const roundedRating = Math.round(averageRating * 10) / 10

  await Anime.update({ rating: roundedRating }, { where: { id: animeId } })
}

function parseGenreIds(value) {
  if (value === undefined || value === null) {
    return undefined
  }
  if (Array.isArray(value)) {
    return [...new Set(value.map(Number).filter(Boolean))]
  }
  return []
}

async function syncAnimeGenres(animeId, genreIds) {
  if (genreIds === undefined) {
    return
  }

  const ids = parseGenreIds(genreIds)
  await AnimeGenre.destroy({ where: { animeId } })

  if (ids.length === 0) {
    return
  }

  const existingGenres = await Genre.findAll({
    where: { id: { [Op.in]: ids } },
    attributes: ['id'],
  })

  for (const genre of existingGenres) {
    await AnimeGenre.findOrCreate({
      where: { animeId, genreId: genre.id },
    })
  }
}

async function loadAnimeWithGenres(animeId) {
  return Anime.findByPk(animeId, {
    include: [{ model: Genre, through: { attributes: [] } }],
  })
}

async function tableHasColumn(tableName, columnName) {
  const [rows] = await sequelize.query(`PRAGMA table_info(${tableName});`)
  return rows.some((row) => row.name === columnName)
}

async function destroyWatchRoomsForEpisode(episodeId, transaction) {
  const hasEpisodeColumn = await tableHasColumn('WatchRooms', 'episodeId')
  if (!hasEpisodeColumn) {
    return
  }

  await WatchRoom.destroy({ where: { episodeId }, transaction })
}

async function deleteAnimeRelatedData(animeId, transaction) {
  const episodes = await Episode.findAll({
    where: { animeId },
    attributes: ['id', 'videoUrl'],
    transaction,
  })
  const episodeIds = episodes.map((item) => item.id)

  episodes.forEach((episode) => {
    deleteFileByPublicPath(episode.videoUrl)
  })

  if (episodeIds.length > 0) {
    await Card.destroy({ where: { episodeId: { [Op.in]: episodeIds } }, transaction })
    await Episode.destroy({ where: { animeId }, transaction })
  }

  await Review.destroy({ where: { animeId }, transaction })
  await ToplistItem.destroy({ where: { animeId }, transaction })
  await AnimeGenre.destroy({ where: { animeId }, transaction })
  await WatchRoom.destroy({ where: { animeId }, transaction })
}

async function createAnime(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const { title, description, releaseYear, posterUrl, status, moodTags, genreIds } = req.body

    if (!title) {
      return res.status(400).json({ message: 'Укажите title' })
    }

    const moodValidation = validateMoodTags(moodTags ?? [])
    if (!moodValidation.valid) {
      return res.status(400).json({ message: moodValidation.message })
    }

    const normalizedStatus = normalizeReleaseStatus(status) || 'ongoing'

    const anime = await Anime.create({
      title,
      description: description || null,
      releaseYear: releaseYear || null,
      posterUrl: normalizeUploadPath(posterUrl),
      status: normalizedStatus,
      moodTags: moodValidation.tags,
    })

    await syncAnimeGenres(anime.id, genreIds)
    await logAdminAction(req, 'create_anime', 'Anime', anime.id)

    const fullAnime = await loadAnimeWithGenres(anime.id)
    return res.status(201).json(formatAnimeForApi(fullAnime))
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Некорректные данные' })
    }

    console.error('createAnime error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function updateAnime(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const animeId = Number(req.params.id)
    const { title, description, releaseYear, posterUrl, status, moodTags, genreIds } = req.body

    if (!animeId) {
      return res.status(400).json({ message: 'Некорректный id аниме' })
    }

    const anime = await Anime.findByPk(animeId)

    if (!anime) {
      return res.status(404).json({ message: 'Аниме не найдено' })
    }

    if (title !== undefined) {
      anime.title = title
    }
    if (description !== undefined) {
      anime.description = description
    }
    if (releaseYear !== undefined) {
      anime.releaseYear = releaseYear
    }
    const previousPosterUrl = anime.posterUrl

    if (posterUrl !== undefined) {
      anime.posterUrl = normalizeUploadPath(posterUrl)
    }
    if (status !== undefined) {
      if (status && !isValidReleaseStatus(status)) {
        return res.status(400).json({ message: 'Некорректный статус выхода' })
      }
      const normalizedStatus = normalizeReleaseStatus(status) || 'ongoing'
      anime.set('status', normalizedStatus)
    }
    if (moodTags !== undefined) {
      const moodValidation = validateMoodTags(moodTags)
      if (!moodValidation.valid) {
        return res.status(400).json({ message: moodValidation.message })
      }
      anime.set('moodTags', moodValidation.tags)
    }

    await anime.save()
    await anime.reload()

    if (posterUrl !== undefined && previousPosterUrl && previousPosterUrl !== anime.posterUrl) {
      deleteFileByPublicPath(previousPosterUrl)
    }

    await syncAnimeGenres(anime.id, genreIds)
    await logAdminAction(req, 'update_anime', 'Anime', anime.id)

    const fullAnime = await loadAnimeWithGenres(anime.id)
    return res.json(formatAnimeForApi(fullAnime))
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Некорректные данные' })
    }

    console.error('updateAnime error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function deleteAnime(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const animeId = Number(req.params.id)

    if (!animeId) {
      return res.status(400).json({ message: 'Некорректный id аниме' })
    }

    const anime = await Anime.findByPk(animeId)

    if (!anime) {
      return res.status(404).json({ message: 'Аниме не найдено' })
    }

    deleteFileByPublicPath(anime.posterUrl)

    await sequelize.transaction(async (transaction) => {
      await deleteAnimeRelatedData(animeId, transaction)
      await anime.destroy({ transaction })
    })

    await logAdminAction(req, 'delete_anime', 'Anime', animeId)

    return res.json({ message: 'Аниме и связанные данные удалены' })
  } catch (error) {
    console.error('deleteAnime error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function createEpisode(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const animeId = Number(req.params.animeId)
    const { number, title, videoUrl, duration, cardTitle, cardQuote } = req.body
    const episodeNumber = Number(number)
    const durationValue = Number(duration)

    if (!animeId || !Number.isInteger(episodeNumber) || episodeNumber < 1) {
      return res.status(400).json({ message: 'Укажите корректный номер серии (от 1)' })
    }

    const anime = await Anime.findByPk(animeId)

    if (!anime) {
      return res.status(404).json({ message: 'Аниме не найдено' })
    }

    const episode = await Episode.create({
      animeId,
      number: episodeNumber,
      title: title || null,
      videoUrl: normalizeUploadPath(videoUrl),
      duration: Number.isFinite(durationValue) && durationValue > 0 ? durationValue : null,
      cardTitle: cardTitle || null,
      cardQuote: cardQuote || null,
    })

    await logAdminAction(req, 'create_episode', 'Episode', episode.id)

    return res.status(201).json(episode)
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Серия с таким номером уже существует' })
    }

    console.error('createEpisode error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function updateEpisode(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const episodeId = Number(req.params.id)
    const { number, title, videoUrl, duration, cardTitle, cardQuote } = req.body

    if (!episodeId) {
      return res.status(400).json({ message: 'Некорректный id серии' })
    }

    const episode = await Episode.findByPk(episodeId)

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    const previousVideoUrl = episode.videoUrl
    const previousCardImageUrl = episode.cardImageUrl

    if (number !== undefined) {
      const episodeNumber = Number(number)
      if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
        return res.status(400).json({ message: 'Укажите корректный номер серии (от 1)' })
      }
      episode.number = episodeNumber
    }

    if (title !== undefined) {
      episode.title = title || null
    }

    if (videoUrl !== undefined) {
      episode.videoUrl = normalizeUploadPath(videoUrl) || null
    }

    if (duration !== undefined) {
      const durationValue = Number(duration)
      episode.duration = Number.isFinite(durationValue) && durationValue > 0 ? durationValue : null
    }

    if (cardTitle !== undefined) {
      episode.cardTitle = cardTitle || null
    }

    if (cardQuote !== undefined) {
      episode.cardQuote = cardQuote || null
    }

    await episode.save()
    await episode.reload()

    if (videoUrl !== undefined && previousVideoUrl && previousVideoUrl !== episode.videoUrl) {
      deleteFileByPublicPath(previousVideoUrl)
    }

    if (
      previousCardImageUrl &&
      episode.cardImageUrl &&
      previousCardImageUrl !== episode.cardImageUrl
    ) {
      deleteFileByPublicPath(previousCardImageUrl)
    }

    await logAdminAction(req, 'update_episode', 'Episode', episode.id)

    return res.json(episode.get({ plain: true }))
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Серия с таким номером уже существует' })
    }

    console.error('updateEpisode error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function uploadEpisodeCardTemplate(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const episodeId = Number(req.params.id)

    if (!episodeId) {
      return res.status(400).json({ message: 'Некорректный id серии' })
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Файл карточки не передан' })
    }

    const episode = await Episode.findByPk(episodeId)

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    const previousCardImageUrl = episode.cardImageUrl
    const cardImageUrl = `/uploads/cards/templates/${req.file.filename}`

    episode.cardImageUrl = cardImageUrl

    if (req.body.cardTitle !== undefined) {
      episode.cardTitle = req.body.cardTitle || null
    }

    if (req.body.cardQuote !== undefined) {
      episode.cardQuote = req.body.cardQuote || null
    }

    if (req.body.duration !== undefined) {
      const durationValue = Number(req.body.duration)
      episode.duration =
        Number.isFinite(durationValue) && durationValue > 0 ? durationValue : episode.duration
    }

    await episode.save()

    if (previousCardImageUrl && previousCardImageUrl !== cardImageUrl) {
      deleteFileByPublicPath(previousCardImageUrl)
    }

    await logAdminAction(req, 'upload_episode_card', 'Episode', episode.id)

    return res.status(201).json({
      success: true,
      episode: episode.get({ plain: true }),
      cardImageUrl,
    })
  } catch (error) {
    console.error('uploadEpisodeCardTemplate error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function deleteEpisode(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const episodeId = Number(req.params.id)

    if (!episodeId) {
      return res.status(400).json({ message: 'Некорректный id серии' })
    }

    const episode = await Episode.findByPk(episodeId)

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    deleteFileByPublicPath(episode.videoUrl)

    await sequelize.transaction(async (transaction) => {
      await EpisodeRating.destroy({ where: { episodeId }, transaction })
      await Card.destroy({ where: { episodeId }, transaction })
      await destroyWatchRoomsForEpisode(episodeId, transaction)
      await episode.destroy({ transaction })
    })

    await logAdminAction(req, 'delete_episode', 'Episode', episodeId)

    return res.json({ message: 'Серия и связанные карточки удалены' })
  } catch (error) {
    console.error('deleteEpisode error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function resetEpisodeRatings(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const episodeId = Number(req.params.id)

    if (!episodeId) {
      return res.status(400).json({ message: 'Некорректный id серии' })
    }

    const episode = await Episode.findByPk(episodeId)

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    await EpisodeRating.destroy({ where: { episodeId } })
    await Episode.update({ averageRating: 0 }, { where: { id: episodeId } })

    await logAdminAction(req, 'reset_episode_ratings', 'Episode', episodeId)

    return res.json({
      success: true,
      averageRating: 0,
      votesCount: 0,
    })
  } catch (error) {
    console.error('resetEpisodeRatings error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function createGenre(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const { name } = req.body

    if (!name) {
      return res.status(400).json({ message: 'Укажите name' })
    }

    const genre = await Genre.create({ name })

    await logAdminAction(req, 'create_genre', 'Genre', genre.id)

    return res.status(201).json(genre)
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Жанр уже существует' })
    }

    console.error('createGenre error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function updateGenre(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const genreId = Number(req.params.id)
    const { name } = req.body

    if (!genreId || !name || !String(name).trim()) {
      return res.status(400).json({ message: 'Укажите название жанра' })
    }

    const genre = await Genre.findByPk(genreId)

    if (!genre) {
      return res.status(404).json({ message: 'Жанр не найден' })
    }

    genre.name = String(name).trim()
    await genre.save()

    await logAdminAction(req, 'update_genre', 'Genre', genre.id)

    return res.json(genre)
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Жанр с таким названием уже есть' })
    }

    console.error('updateGenre error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function deleteGenre(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const genreId = Number(req.params.id)

    if (!genreId) {
      return res.status(400).json({ message: 'Некорректный id жанра' })
    }

    const genre = await Genre.findByPk(genreId)

    if (!genre) {
      return res.status(404).json({ message: 'Жанр не найден' })
    }

    await sequelize.transaction(async (transaction) => {
      await AnimeGenre.destroy({ where: { genreId }, transaction })
      await genre.destroy({ transaction })
    })

    await logAdminAction(req, 'delete_genre', 'Genre', genreId)

    return res.json({ message: 'Жанр удалён' })
  } catch (error) {
    console.error('deleteGenre error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function assignGenreToAnime(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const animeId = Number(req.body.animeId)
    const genreId = Number(req.body.genreId)

    if (!animeId || !genreId) {
      return res.status(400).json({ message: 'Укажите animeId и genreId' })
    }

    const anime = await Anime.findByPk(animeId)
    const genre = await Genre.findByPk(genreId)

    if (!anime || !genre) {
      return res.status(404).json({ message: 'Аниме или жанр не найдены' })
    }

    const [link] = await AnimeGenre.findOrCreate({
      where: { animeId, genreId },
    })

    await logAdminAction(req, 'assign_genre', 'AnimeGenre', link.animeId)

    return res.status(201).json(link)
  } catch (error) {
    console.error('assignGenreToAnime error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function deleteAnyReview(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const reviewId = Number(req.params.id)

    if (!reviewId) {
      return res.status(400).json({ message: 'Некорректный id отзыва' })
    }

    const review = await Review.findByPk(reviewId)

    if (!review) {
      return res.status(404).json({ message: 'Отзыв не найден' })
    }

    const animeId = review.animeId
    await review.destroy()
    await recalculateAnimeRating(animeId)

    await logAdminAction(req, 'delete_review', 'Review', reviewId)

    return res.json({ message: 'Отзыв удалён' })
  } catch (error) {
    console.error('deleteAnyReview error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function updateUserRole(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const userId = Number(req.params.id)
    const { role } = req.body

    if (!userId || !role) {
      return res.status(400).json({ message: 'Укажите id пользователя и role' })
    }

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'role должен быть user или admin' })
    }

    const user = await User.findByPk(userId, {
      attributes: { exclude: ['passwordHash'] },
    })

    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' })
    }

    user.role = role
    await user.save()

    await logAdminAction(req, 'update_user_role', 'User', user.id)

    return res.json(user)
  } catch (error) {
    console.error('updateUserRole error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function deleteUser(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const userId = Number(req.params.id)

    if (!userId) {
      return res.status(400).json({ message: 'Некорректный id пользователя' })
    }

    if (userId === req.user.id) {
      return res.status(400).json({ message: 'Нельзя удалить свой аккаунт' })
    }

    const user = await User.findByPk(userId)

    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' })
    }

    await sequelize.transaction(async (transaction) => {
      await Profile.destroy({ where: { userId }, transaction })
      await Friend.destroy({
        where: {
          [Op.or]: [{ userId }, { friendId: userId }],
        },
        transaction,
      })
      await Card.destroy({ where: { userId }, transaction })
      await Review.destroy({ where: { userId }, transaction })
      await ToplistItem.destroy({ where: { userId }, transaction })
      await SupportMessage.destroy({ where: { userId }, transaction })
      await ChatMessage.destroy({
        where: {
          [Op.or]: [{ senderId: userId }, { receiverId: userId }],
        },
        transaction,
      })
      await Notification.destroy({ where: { userId }, transaction })
      const tierList = await UserTierList.findOne({ where: { userId }, transaction })
      if (tierList) {
        await UserTierListEntry.destroy({ where: { tierListId: tierList.id }, transaction })
        await tierList.destroy({ transaction })
      }
      await UserEpisodeWatch.destroy({ where: { userId }, transaction })
      await WatchRoom.destroy({ where: { creatorId: userId }, transaction })
      await AdminLog.destroy({ where: { adminId: userId }, transaction })
      await user.destroy({ transaction })
    })

    await logAdminAction(req, 'delete_user', 'User', userId)

    return res.json({ message: 'Пользователь и связанные данные удалены' })
  } catch (error) {
    console.error('deleteUser error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getUsers(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const users = await User.findAll({
      attributes: { exclude: ['passwordHash'] },
      include: [{ model: Profile }],
      order: [['createdAt', 'DESC']],
    })

    const watchPresenceByUserId = await buildWatchPresenceByUserId()

    const result = users.map((user) => {
      const plain = user.get({ plain: true })
      return {
        ...plain,
        watchPresence: watchPresenceByUserId[plain.id] || null,
      }
    })

    return res.json(result)
  } catch (error) {
    console.error('getUsers error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getActiveWatchRooms(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const rooms = await listWatchRoomsForAdmin()
    const result = rooms.map((room) => ({
      ...room,
      observeUrl: buildRoomLink(room.animeId, room.id),
    }))

    return res.json(result)
  } catch (error) {
    console.error('getActiveWatchRooms error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getWatchRoomChat(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const roomId = Number(req.params.id)
    const room = await WatchRoom.findByPk(roomId)

    if (!room) {
      return res.status(404).json({ message: 'Комната не найдена' })
    }

    if (!room.guestId) {
      return res.json([])
    }

    const userIds = [room.creatorId, room.guestId]

    const messages = await ChatMessage.findAll({
      where: {
        senderId: { [Op.in]: userIds },
        receiverId: { [Op.in]: userIds },
      },
      order: [['createdAt', 'ASC']],
      limit: 300,
    })

    return res.json(messages.map(formatMessage))
  } catch (error) {
    console.error('getWatchRoomChat error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getGenres(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const genres = await Genre.findAll({
      order: [['name', 'ASC']],
    })

    return res.json(genres)
  } catch (error) {
    console.error('getGenres error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getReviews(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const reviews = await Review.findAll({
      include: [
        { model: User, attributes: ['id', 'login'] },
        { model: Anime, attributes: ['id', 'title'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: 100,
    })

    return res.json(reviews)
  } catch (error) {
    console.error('getReviews error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function resetUserWatchProgress(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const userId = Number(req.params.id)

    if (!userId) {
      return res.status(400).json({ message: 'Некорректный id пользователя' })
    }

    const user = await User.findByPk(userId, { attributes: ['id', 'login', 'role'] })

    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' })
    }

    const removed = await UserEpisodeWatch.destroy({ where: { userId } })

    await logAdminAction(req, 'reset_user_watch_progress', 'User', userId)

    return res.json({
      message: 'Прогресс просмотра сброшен',
      removed,
    })
  } catch (error) {
    console.error('resetUserWatchProgress error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getAdminLogs(req, res) {
  try {
    if (!ensureAdmin(req, res)) {
      return
    }

    const logs = await AdminLog.findAll({
      include: [{ model: User, as: 'admin', attributes: ['id', 'login', 'email'] }],
      order: [['timestamp', 'DESC']],
      limit: 100,
    })

    return res.json(logs)
  } catch (error) {
    console.error('getAdminLogs error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  getUsers,
  getActiveWatchRooms,
  getWatchRoomChat,
  getGenres,
  getReviews,
  createAnime,
  updateAnime,
  deleteAnime,
  createEpisode,
  updateEpisode,
  uploadEpisodeCardTemplate,
  deleteEpisode,
  resetEpisodeRatings,
  createGenre,
  updateGenre,
  deleteGenre,
  assignGenreToAnime,
  deleteAnyReview,
  updateUserRole,
  resetUserWatchProgress,
  deleteUser,
  getAdminLogs,
}
