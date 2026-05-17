const { Episode, EpisodeRating } = require('../database')
const {
  normalizeEpisodeRating,
  recalculateEpisodeAverageRating,
} = require('../utils/episodeRating')
const { forbidAdminRating } = require('../utils/forbidAdminRating')

async function rateEpisode(req, res) {
  try {
    const adminBlock = forbidAdminRating(req, res)
    if (adminBlock) {
      return adminBlock
    }

    const episodeId = Number(req.params.id)
    const rating = normalizeEpisodeRating(req.body.rating)

    if (!episodeId) {
      return res.status(400).json({ message: 'Некорректный id серии' })
    }

    if (rating === null) {
      return res.status(400).json({ message: 'Оценка должна быть целым числом от 1 до 5' })
    }

    const episode = await Episode.findByPk(episodeId)

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    const existingRating = await EpisodeRating.findOne({
      where: { userId: req.user.id, episodeId },
    })

    if (existingRating) {
      existingRating.rating = rating
      await existingRating.save()
    } else {
      await EpisodeRating.create({
        userId: req.user.id,
        episodeId,
        rating,
      })
    }

    const stats = await recalculateEpisodeAverageRating(episodeId)

    return res.json({
      success: true,
      averageRating: stats.averageRating,
      userRating: rating,
      votesCount: stats.votesCount,
    })
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Некорректные данные' })
    }

    console.error('rateEpisode error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function deleteEpisodeRating(req, res) {
  try {
    const adminBlock = forbidAdminRating(req, res)
    if (adminBlock) {
      return adminBlock
    }

    const episodeId = Number(req.params.id)

    if (!episodeId) {
      return res.status(400).json({ message: 'Некорректный id серии' })
    }

    const episode = await Episode.findByPk(episodeId, { attributes: ['id'] })

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    await EpisodeRating.destroy({
      where: { userId: req.user.id, episodeId },
    })

    const stats = await recalculateEpisodeAverageRating(episodeId)

    return res.json({
      success: true,
      averageRating: stats.averageRating,
      userRating: null,
      votesCount: stats.votesCount,
    })
  } catch (error) {
    console.error('deleteEpisodeRating error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getUserEpisodeRating(req, res) {
  try {
    const episodeId = Number(req.params.id)

    if (!episodeId) {
      return res.status(400).json({ message: 'Некорректный id серии' })
    }

    const episode = await Episode.findByPk(episodeId, { attributes: ['id'] })

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    const userRating = await EpisodeRating.findOne({
      where: { userId: req.user.id, episodeId },
      attributes: ['rating'],
    })

    return res.json({
      episodeId,
      rating: userRating ? userRating.rating : null,
    })
  } catch (error) {
    console.error('getUserEpisodeRating error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getEpisodeAverageRating(req, res) {
  try {
    const episodeId = Number(req.params.id)

    if (!episodeId) {
      return res.status(400).json({ message: 'Некорректный id серии' })
    }

    const episode = await Episode.findByPk(episodeId, {
      attributes: ['id', 'averageRating'],
    })

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    const votesCount = await EpisodeRating.count({ where: { episodeId } })

    return res.json({
      episodeId,
      averageRating: episode.averageRating ?? 0,
      votesCount,
    })
  } catch (error) {
    console.error('getEpisodeAverageRating error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  rateEpisode,
  deleteEpisodeRating,
  getUserEpisodeRating,
  getEpisodeAverageRating,
}
