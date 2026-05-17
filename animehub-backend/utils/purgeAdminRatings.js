const { Op } = require('sequelize')
const { User, EpisodeRating, Review, Episode, Anime, sequelize } = require('../database')

async function getAdminUserIds() {
  const admins = await User.findAll({
    where: { role: 'admin' },
    attributes: ['id'],
    raw: true,
  })
  return admins.map((item) => item.id)
}

async function purgeAdminRatings() {
  const adminIds = await getAdminUserIds()
  if (adminIds.length === 0) {
    return { episodeRatingsRemoved: 0, reviewsRemoved: 0 }
  }

  const episodeRatingsRemoved = await EpisodeRating.destroy({
    where: { userId: { [Op.in]: adminIds } },
  })

  const reviewsRemoved = await Review.destroy({
    where: { userId: { [Op.in]: adminIds } },
  })

  return { episodeRatingsRemoved, reviewsRemoved }
}

async function recalculateAllEpisodeRatings() {
  const episodes = await Episode.findAll({ attributes: ['id'] })
  const { recalculateEpisodeAverageRating } = require('./episodeRating')

  for (const episode of episodes) {
    await recalculateEpisodeAverageRating(episode.id)
  }
}

async function recalculateAllAnimeRatings() {
  const { recalculateAnimeRating } = require('./animeRating')
  const animes = await Anime.findAll({ attributes: ['id'] })

  for (const anime of animes) {
    await recalculateAnimeRating(anime.id)
  }
}

async function purgeAdminRatingsAndRecalculate() {
  const removed = await purgeAdminRatings()

  if (removed.episodeRatingsRemoved > 0 || removed.reviewsRemoved > 0) {
    console.log(
      `Очистка оценок админа: серий — ${removed.episodeRatingsRemoved}, отзывов — ${removed.reviewsRemoved}`,
    )
  }

  await recalculateAllEpisodeRatings()
  await recalculateAllAnimeRatings()

  return removed
}

module.exports = {
  purgeAdminRatings,
  purgeAdminRatingsAndRecalculate,
  recalculateAllEpisodeRatings,
  recalculateAllAnimeRatings,
}
