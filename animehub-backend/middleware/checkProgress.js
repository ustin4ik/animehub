const { UserEpisodeWatch, Card } = require('../database')
const { loadEpisodeWithAnime } = require('../utils/cardAwardService')
const { isWatchEligibleForCard } = require('../utils/watchProgressRules')

/**
 * Проверяет, что пользователь честно досмотрел серию перед ручным начислением карточки.
 */
async function checkProgress(req, res, next) {
  try {
    const episodeId = Number(req.body.episodeId)

    if (!episodeId) {
      return res.status(400).json({ message: 'Укажите episodeId' })
    }

    const existingCard = await Card.findOne({
      where: { userId: req.user.id, episodeId },
    })

    if (existingCard) {
      return res.status(400).json({ message: 'Карточка за эту серию уже получена' })
    }

    const episode = await loadEpisodeWithAnime(episodeId)
    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    const watchRecord = await UserEpisodeWatch.findOne({
      where: { userId: req.user.id, episodeId },
    })

    if (!watchRecord) {
      return res.status(400).json({ message: 'Сначала досмотрите серию до конца' })
    }

    if (!isWatchEligibleForCard(watchRecord, episode)) {
      return res.status(400).json({
        message: 'Карточка будет доступна после честного просмотра (досмотрите серию до 70%)',
      })
    }

    next()
  } catch (error) {
    console.error('checkProgress error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = checkProgress
