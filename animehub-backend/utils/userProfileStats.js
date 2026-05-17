const { Op } = require('sequelize')
const {
  sequelize,
  User,
  UserEpisodeWatch,
  Episode,
  Card,
  EpisodeRating,
  Review,
} = require('../database')
const { isWatchEligibleForCard } = require('./watchProgressRules')

function getActivityLabel(lastActivityAt) {
  if (!lastActivityAt) {
    return 'Нет активности'
  }

  const days = Math.floor((Date.now() - new Date(lastActivityAt).getTime()) / (24 * 60 * 60 * 1000))

  if (days <= 1) {
    return 'Высокая'
  }
  if (days <= 7) {
    return 'Средняя'
  }
  if (days <= 30) {
    return 'Низкая'
  }

  return 'Неактивен'
}

function pickLatestDate(values) {
  let latest = null

  values.forEach((value) => {
    if (!value) {
      return
    }

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) {
      return
    }

    if (!latest || date > latest) {
      latest = date
    }
  })

  return latest
}

async function getUserProfileStats(userId, options = {}) {
  const [
    watches,
    fullyWatchedAnime,
    cardsReceived,
    avgRatingRow,
    lastWatch,
    lastReview,
    lastCard,
    lastRating,
  ] = await Promise.all([
    UserEpisodeWatch.findAll({
      where: { userId },
      include: [{ model: Episode, attributes: ['id', 'duration'] }],
    }),
    User.getFullyWatchedAnime(userId),
    Card.count({ where: { userId } }),
    EpisodeRating.findOne({
      where: { userId },
      attributes: [[sequelize.fn('AVG', sequelize.col('rating')), 'averageRating']],
      raw: true,
    }),
    UserEpisodeWatch.findOne({
      where: { userId },
      attributes: ['lastUpdate'],
      order: [['lastUpdate', 'DESC']],
    }),
    Review.findOne({
      where: { userId },
      attributes: ['createdAt'],
      order: [['createdAt', 'DESC']],
    }),
    Card.findOne({
      where: { userId },
      attributes: ['receivedAt'],
      order: [['receivedAt', 'DESC']],
    }),
    EpisodeRating.findOne({
      where: { userId },
      attributes: ['createdAt'],
      order: [['createdAt', 'DESC']],
    }),
  ])

  const episodesWatched = watches.filter((watch) =>
    isWatchEligibleForCard(watch, watch.Episode),
  ).length

  const friendsCount =
    typeof options.friendsCount === 'number'
      ? options.friendsCount
      : 0

  const averageRatingRaw = Number(avgRatingRow?.averageRating)
  const averageRating = Number.isFinite(averageRatingRaw)
    ? Math.round(averageRatingRaw * 100) / 100
    : null

  const lastActivityAt = pickLatestDate([
    lastWatch?.lastUpdate,
    lastReview?.createdAt,
    lastCard?.receivedAt,
    lastRating?.createdAt,
  ])

  return {
    episodesWatched,
    fullyWatchedAnime: fullyWatchedAnime.length,
    cardsReceived,
    friendsCount,
    activity: getActivityLabel(lastActivityAt),
    lastActivityAt: lastActivityAt ? lastActivityAt.toISOString() : null,
    averageRating,
  }
}

module.exports = {
  getUserProfileStats,
  getActivityLabel,
}
