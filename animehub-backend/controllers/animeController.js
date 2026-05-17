const { Op } = require('sequelize')
const { Anime, Genre, Episode, EpisodeRating, Review, User, sequelize } = require('../database')
const { parseMoodQuery, buildMoodTagsFilter } = require('../constants/moods')
const { isValidReleaseStatus } = require('../constants/releaseStatus')

function parseGenreIds(value) {
  if (!value) {
    return []
  }
  if (Array.isArray(value)) {
    return value.map(Number).filter(Boolean)
  }
  return String(value)
    .split(',')
    .map(Number)
    .filter(Boolean)
}

function buildAnimeOrder(sort, order) {
  const direction = order === 'ASC' ? 'ASC' : 'DESC'
  const sortField = ['rating', 'year', 'title'].includes(sort) ? sort : 'rating'

  if (sortField === 'year') {
    return [['releaseYear', direction]]
  }
  if (sortField === 'title') {
    return [['title', direction]]
  }
  return [['rating', direction]]
}

async function getAllAnime(req, res) {
  try {
    const genreIds = parseGenreIds(req.query.genreIds)
    const yearFrom = req.query.yearFrom ? Number(req.query.yearFrom) : null
    const yearTo = req.query.yearTo ? Number(req.query.yearTo) : null
    const { status, search, mood, moodTag } = req.query
    const sort = req.query.sort || 'rating'
    const order = req.query.order || 'DESC'

    const where = {}
    const andConditions = []

    if (yearFrom) {
      where.releaseYear = { ...(where.releaseYear || {}), [Op.gte]: yearFrom }
    }
    if (yearTo) {
      where.releaseYear = { ...(where.releaseYear || {}), [Op.lte]: yearTo }
    }
    if (status && isValidReleaseStatus(status)) {
      where.status = status
    }
    const searchTerm = search ? String(search).trim() : ''
    if (searchTerm) {
      const likeTerm = `%${searchTerm}%`
      const escapedLike = sequelize.escape(likeTerm)
      andConditions.push({
        [Op.or]: [
          { title: { [Op.like]: likeTerm } },
          { description: { [Op.like]: likeTerm } },
          sequelize.literal(`EXISTS (
            SELECT 1 FROM AnimeGenres AS ag
            INNER JOIN Genres AS g ON g.id = ag.genreId
            WHERE ag.animeId = Anime.id AND g.name LIKE ${escapedLike}
          )`),
        ],
      })
    }

    const moodFilters = parseMoodQuery(mood || moodTag)
    const moodWhere = buildMoodTagsFilter(moodFilters, sequelize)
    if (moodWhere) {
      andConditions.push(moodWhere)
    }

    if (andConditions.length > 0) {
      where[Op.and] = andConditions
    }

    const include = [
      {
        model: Genre,
        through: { attributes: [] },
        ...(genreIds.length > 0 ? { where: { id: { [Op.in]: genreIds } }, required: true } : {}),
      },
    ]

    const animes = await Anime.findAll({
      where,
      include,
      order: buildAnimeOrder(sort, order),
      distinct: true,
    })

    return res.json(animes)
  } catch (error) {
    console.error('getAllAnime error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getAnimeById(req, res) {
  try {
    const animeId = Number(req.params.id)

    if (!animeId) {
      return res.status(400).json({ message: 'Некорректный id аниме' })
    }

    const anime = await Anime.findByPk(animeId, {
      include: [
        { model: Genre, through: { attributes: [] } },
        {
          model: Episode,
          separate: true,
          order: [['number', 'ASC']],
          attributes: ['id', 'animeId', 'number', 'title', 'videoUrl', 'averageRating', 'duration'],
        },
        {
          model: Review,
          include: [
            {
              model: User,
              attributes: ['id', 'login', 'role'],
              where: { role: { [Op.ne]: 'admin' } },
              required: true,
            },
          ],
          order: [['createdAt', 'DESC']],
        },
      ],
    })

    if (!anime) {
      return res.status(404).json({ message: 'Аниме не найдено' })
    }

    const reviewStats = await Review.findOne({
      where: { animeId },
      attributes: [
        [sequelize.fn('AVG', sequelize.col('Review.rating')), 'averageRating'],
        [sequelize.fn('COUNT', sequelize.col('Review.id')), 'reviewsCount'],
      ],
      include: [
        {
          model: User,
          attributes: [],
          where: { role: { [Op.ne]: 'admin' } },
          required: true,
        },
      ],
      raw: true,
      subQuery: false,
    })

    const averageRating = reviewStats?.averageRating
      ? Math.round(Number(reviewStats.averageRating) * 10) / 10
      : 0
    const reviewsCount = reviewStats?.reviewsCount ? Number(reviewStats.reviewsCount) : 0

    const plain = anime.get({ plain: true })

    return res.json({
      ...plain,
      averageRating,
      reviewsCount,
      overallRating: plain.rating ?? 0,
    })
  } catch (error) {
    console.error('getAnimeById error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getEpisodesByAnime(req, res) {
  try {
    const animeId = Number(req.params.id)

    if (!animeId) {
      return res.status(400).json({ message: 'Некорректный id аниме' })
    }

    const anime = await Anime.findByPk(animeId)

    if (!anime) {
      return res.status(404).json({ message: 'Аниме не найдено' })
    }

    const episodes = await Episode.findAll({
      where: { animeId },
      order: [['number', 'ASC']],
      attributes: [
        'id',
        'animeId',
        'number',
        'title',
        'videoUrl',
        'averageRating',
        'duration',
        'cardImageUrl',
        'cardTitle',
        'cardQuote',
      ],
    })

    const episodeIds = episodes.map((item) => item.id)
    let votesByEpisode = {}

    if (episodeIds.length > 0) {
      const voteRows = await EpisodeRating.findAll({
        attributes: [
          'episodeId',
          [sequelize.fn('COUNT', sequelize.col('EpisodeRating.id')), 'votesCount'],
        ],
        where: { episodeId: episodeIds },
        include: [
          {
            model: User,
            attributes: [],
            where: { role: { [Op.ne]: 'admin' } },
            required: true,
          },
        ],
        group: ['episodeId'],
        raw: true,
        subQuery: false,
      })

      votesByEpisode = voteRows.reduce((acc, row) => {
        acc[row.episodeId] = Number(row.votesCount) || 0
        return acc
      }, {})
    }

    const payload = episodes.map((episode) => {
      const plain = episode.get({ plain: true })
      return {
        ...plain,
        votesCount: votesByEpisode[plain.id] || 0,
      }
    })

    return res.json(payload)
  } catch (error) {
    console.error('getEpisodesByAnime error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getGenreList(req, res) {
  try {
    const genres = await Genre.findAll({
      order: [['name', 'ASC']],
    })
    return res.json(genres)
  } catch (error) {
    console.error('getGenreList error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  getAllAnime,
  getAnimeById,
  getEpisodesByAnime,
  getGenreList,
}
