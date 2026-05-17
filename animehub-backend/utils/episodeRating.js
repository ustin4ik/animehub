const { Op } = require('sequelize')
const { EpisodeRating, Episode, User, sequelize } = require('../database')

function normalizeEpisodeRating(value) {
  const rating = Number(value)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return null
  }
  return rating
}

async function recalculateEpisodeAverageRating(episodeId) {
  const avgResult = await EpisodeRating.findOne({
    where: { episodeId },
    attributes: [
      [sequelize.fn('AVG', sequelize.col('EpisodeRating.rating')), 'avgRating'],
      [sequelize.fn('COUNT', sequelize.col('EpisodeRating.id')), 'votesCount'],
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

  const averageRating = avgResult?.avgRating ? Number(avgResult.avgRating) : 0
  const roundedRating = Math.round(averageRating * 10) / 10
  const votesCount = avgResult?.votesCount ? Number(avgResult.votesCount) : 0

  await Episode.update({ averageRating: roundedRating }, { where: { id: episodeId } })

  return {
    averageRating: roundedRating,
    votesCount,
  }
}

module.exports = {
  normalizeEpisodeRating,
  recalculateEpisodeAverageRating,
}
