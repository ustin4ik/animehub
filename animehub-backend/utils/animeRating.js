const { Op } = require('sequelize')
const { Review, Anime, User, sequelize } = require('../database')

async function recalculateAnimeRating(animeId) {
  const avgResult = await Review.findOne({
    where: { animeId },
    attributes: [[sequelize.fn('AVG', sequelize.col('Review.rating')), 'avgRating']],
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

  const averageRating = avgResult?.avgRating ? Number(avgResult.avgRating) : 0
  const roundedRating = Math.round(averageRating * 10) / 10

  await Anime.update({ rating: roundedRating }, { where: { id: animeId } })

  return roundedRating
}

module.exports = {
  recalculateAnimeRating,
}
