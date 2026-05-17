const { UserEpisodeWatch, Card } = require('../database')
const {
  calculateProgress,
  getEpisodeDurationSeconds,
  CLIENT_STOP_SENDING_PROGRESS,
} = require('../utils/watchProgressRules')
const {
  tryAwardCardFromWatch,
  loadEpisodeWithAnime,
} = require('../utils/cardAwardService')
const { isAdminRole } = require('../utils/adminFriendship')

async function resolveEpisodeDuration(episode, bodyDuration) {
  let durationSeconds = getEpisodeDurationSeconds(episode)
  const incomingDuration = Number(bodyDuration)

  if ((!durationSeconds || durationSeconds <= 0) && Number.isFinite(incomingDuration) && incomingDuration > 0) {
    episode.duration = incomingDuration
    await episode.save()
    durationSeconds = incomingDuration
  }

  return durationSeconds
}

async function updateProgress(req, res) {
  try {
    if (isAdminRole(req.user.role)) {
      return res.json({ success: true, awarded: false, progress: 0, hasCard: false })
    }

    const episodeId = Number(req.body.episodeId)
    const currentTime = Number(req.body.currentTime)

    if (!episodeId) {
      return res.status(400).json({ message: 'Укажите episodeId' })
    }

    if (!Number.isFinite(currentTime) || currentTime < 0) {
      return res.status(400).json({ message: 'Укажите корректное currentTime' })
    }

    const episode = await loadEpisodeWithAnime(episodeId)
    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    const durationSeconds = await resolveEpisodeDuration(episode, req.body.duration)
    if (!durationSeconds || durationSeconds <= 0) {
      return res.status(400).json({ message: 'Длительность серии неизвестна. Дождитесь загрузки видео.' })
    }

    const progress = calculateProgress(currentTime, durationSeconds)
    const now = new Date()

    let watchRecord = await UserEpisodeWatch.findOne({
      where: { userId: req.user.id, episodeId },
    })

    if (!watchRecord) {
      watchRecord = await UserEpisodeWatch.create({
        userId: req.user.id,
        episodeId,
        startedAt: now,
        lastProgress: progress,
        lastUpdate: now,
      })
    } else {
      watchRecord.lastProgress = Math.max(Number(watchRecord.lastProgress) || 0, progress)
      watchRecord.lastUpdate = now
      await watchRecord.save()
    }

    const existingCard = await Card.findOne({
      where: { userId: req.user.id, episodeId },
    })

    let newlyAwarded = false
    let cardPayload = null
    let notificationPayload = null

    if (!existingCard) {
      try {
        const awardResult = await tryAwardCardFromWatch(
          req.user.id,
          episode,
          watchRecord,
          req,
          durationSeconds,
        )
        newlyAwarded = Boolean(awardResult.awarded)
        if (awardResult.response) {
          cardPayload = awardResult.response
        }
        if (awardResult.notification) {
          notificationPayload = awardResult.notification
        }
      } catch (awardError) {
        console.error('tryAwardCardFromWatch error:', awardError)
        return res.status(500).json({ message: 'Не удалось начислить карточку' })
      }
    }

    const hasCard = Boolean(existingCard) || newlyAwarded

    return res.json({
      success: true,
      newlyAwarded,
      awarded: newlyAwarded,
      hasCard,
      progress: watchRecord.lastProgress,
      currentTime,
      duration: durationSeconds,
      shouldSendProgress: !hasCard && watchRecord.lastProgress < CLIENT_STOP_SENDING_PROGRESS,
      card: cardPayload,
      notification: notificationPayload,
    })
  } catch (error) {
    console.error('updateProgress error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getProgress(req, res) {
  try {
    const episodeId = Number(req.params.episodeId)

    if (!episodeId) {
      return res.status(400).json({ message: 'Некорректный episodeId' })
    }

    const episode = await loadEpisodeWithAnime(episodeId)
    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    const watchRecord = await UserEpisodeWatch.findOne({
      where: { userId: req.user.id, episodeId },
    })

    const card = await Card.findOne({
      where: { userId: req.user.id, episodeId },
    })

    const durationSeconds = getEpisodeDurationSeconds(episode) || 0
    const progress = watchRecord ? Number(watchRecord.lastProgress) || 0 : 0
    const currentTime = durationSeconds > 0 ? progress * durationSeconds : 0

    return res.json({
      success: true,
      episodeId,
      progress,
      currentTime,
      duration: durationSeconds,
      hasCard: Boolean(card),
      awarded: Boolean(card),
      shouldSendProgress: progress < CLIENT_STOP_SENDING_PROGRESS && !card,
      startedAt: watchRecord?.startedAt || null,
      lastUpdate: watchRecord?.lastUpdate || null,
    })
  } catch (error) {
    console.error('getProgress error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  updateProgress,
  getProgress,
}
