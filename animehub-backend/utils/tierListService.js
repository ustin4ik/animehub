const { Op } = require('sequelize')
const {
  Anime,
  Episode,
  UserEpisodeWatch,
  UserTierList,
  UserTierListEntry,
} = require('../database')
const { TIER_LEVELS, isValidTier } = require('../constants/tierList')
const { isWatchEligibleForCard } = require('./watchProgressRules')
const { isTierListPublic } = require('./tierListPublic')

function formatAnimeBrief(anime) {
  const plain = anime.get ? anime.get({ plain: true }) : anime
  return {
    id: plain.id,
    title: plain.title,
    posterUrl: plain.posterUrl || null,
    releaseYear: plain.releaseYear || null,
  }
}

async function getOrCreateTierList(userId) {
  let tierList = await UserTierList.findOne({ where: { userId } })

  if (!tierList) {
    tierList = await UserTierList.create({
      userId,
      name: 'Мои аниме',
      isPublic: true,
    })
    return tierList
  }

  if (!isTierListPublic(tierList.isPublic)) {
    tierList.isPublic = true
    await tierList.save()
  }

  return tierList
}

async function loadEntries(tierListId) {
  const entries = await UserTierListEntry.findAll({
    where: { tierListId },
    include: [{ model: Anime }],
    order: [['position', 'ASC']],
  })

  const tierOrder = new Map(TIER_LEVELS.map((tier, index) => [tier, index]))

  return entries.sort((left, right) => {
    const tierDiff = (tierOrder.get(left.tier) ?? 99) - (tierOrder.get(right.tier) ?? 99)
    if (tierDiff !== 0) {
      return tierDiff
    }
    return left.position - right.position
  })
}

function groupEntriesByTier(entries, options = {}) {
  const grouped = {}

  TIER_LEVELS.forEach((tier) => {
    grouped[tier] = []
  })

  entries.forEach((entry) => {
    const plain = entry.get({ plain: true })
    const tier = plain.tier

    if (!grouped[tier]) {
      grouped[tier] = []
    }

    const item = {
      animeId: plain.animeId,
      tier: plain.tier,
      anime: formatAnimeBrief(plain.Anime),
    }

    if (options.includePositions) {
      item.position = plain.position
    }

    grouped[tier].push(item)
  })

  TIER_LEVELS.forEach((tier) => {
    grouped[tier].sort((a, b) => {
      if (options.includePositions) {
        return (a.position || 0) - (b.position || 0)
      }
      return (a.anime?.title || '').localeCompare(b.anime?.title || '', 'ru')
    })
  })

  return grouped
}

async function isAnimeFullyWatched(userId, animeId) {
  const episodes = await Episode.findAll({
    where: { animeId },
    attributes: ['id', 'duration'],
  })

  if (episodes.length === 0) {
    return false
  }

  const episodeIds = episodes.map((episode) => episode.id)
  const watches = await UserEpisodeWatch.findAll({
    where: {
      userId,
      episodeId: { [Op.in]: episodeIds },
    },
  })

  const watchByEpisodeId = new Map(watches.map((watch) => [watch.episodeId, watch]))

  for (const episode of episodes) {
    const watchRecord = watchByEpisodeId.get(episode.id)
    if (!isWatchEligibleForCard(watchRecord, episode)) {
      return false
    }
  }

  return true
}

async function getFullyWatchedAnimeList(userId) {
  const episodes = await Episode.findAll({
    attributes: ['id', 'animeId', 'duration'],
  })

  if (episodes.length === 0) {
    return []
  }

  const episodesByAnime = new Map()

  episodes.forEach((episode) => {
    if (!episodesByAnime.has(episode.animeId)) {
      episodesByAnime.set(episode.animeId, [])
    }
    episodesByAnime.get(episode.animeId).push(episode)
  })

  const episodeIds = episodes.map((episode) => episode.id)
  const watches = await UserEpisodeWatch.findAll({
    where: {
      userId,
      episodeId: { [Op.in]: episodeIds },
    },
  })

  const watchByEpisodeId = new Map(watches.map((watch) => [watch.episodeId, watch]))
  const fullyWatchedIds = []

  episodesByAnime.forEach((animeEpisodes, animeId) => {
    const allCompleted = animeEpisodes.every((episode) =>
      isWatchEligibleForCard(watchByEpisodeId.get(episode.id), episode),
    )

    if (allCompleted) {
      fullyWatchedIds.push(animeId)
    }
  })

  if (fullyWatchedIds.length === 0) {
    return []
  }

  const animeList = await Anime.findAll({
    where: { id: { [Op.in]: fullyWatchedIds } },
    order: [['title', 'ASC']],
  })

  return animeList.map(formatAnimeBrief)
}

async function getNextPosition(tierListId, tier) {
  const maxEntry = await UserTierListEntry.findOne({
    where: { tierListId, tier },
    order: [['position', 'DESC']],
  })

  if (!maxEntry) {
    return 0
  }

  return maxEntry.position + 1
}

async function buildTierListPayload(userId, options = {}) {
  const tierList = await getOrCreateTierList(userId)
  const entries = await loadEntries(tierList.id)
  const tiers = groupEntriesByTier(entries, {
    includePositions: options.includePositions !== false,
  })

  const payload = {
    id: tierList.id,
    userId: tierList.userId,
    name: tierList.name,
    isPublic: true,
    tiers,
  }

  if (options.includeFullyWatched) {
    const fullyWatched = await getFullyWatchedAnimeList(userId)
    const usedIds = new Set(entries.map((entry) => entry.animeId))
    payload.availableAnime = fullyWatched.filter((anime) => !usedIds.has(anime.id))
  }

  return payload
}

async function ensureAnimeCanBeAdded(userId, animeId) {
  const anime = await Anime.findByPk(animeId)

  if (!anime) {
    const error = new Error('Аниме не найдено')
    error.status = 404
    throw error
  }

  const fullyWatched = await isAnimeFullyWatched(userId, animeId)

  if (!fullyWatched) {
    const error = new Error('Аниме не полностью просмотрено')
    error.status = 400
    throw error
  }

  return anime
}

async function findOwnedEntry(userId, animeId) {
  const tierList = await getOrCreateTierList(userId)

  const entry = await UserTierListEntry.findOne({
    where: { tierListId: tierList.id, animeId },
    include: [{ model: Anime }],
  })

  return { tierList, entry }
}

module.exports = {
  TIER_LEVELS,
  isValidTier,
  getOrCreateTierList,
  buildTierListPayload,
  isAnimeFullyWatched,
  getFullyWatchedAnimeList,
  getNextPosition,
  ensureAnimeCanBeAdded,
  findOwnedEntry,
  groupEntriesByTier,
  formatAnimeBrief,
}
