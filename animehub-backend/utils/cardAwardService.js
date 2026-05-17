const { Card, Episode, Anime } = require('../database')
const { generateCardImage, buildCardTitle } = require('./cardGenerator')
const { buildFullImageUrl } = require('./cardApiUrl')
const { isWatchEligibleForCard } = require('./watchProgressRules')
const { sendUserNotification } = require('./pushNotification')

function getProfileActionUrl() {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'
  return `${clientUrl.replace(/\/$/, '')}/profile`
}

function resolveCardTitle(episode, anime) {
  if (episode.cardTitle && String(episode.cardTitle).trim()) {
    return String(episode.cardTitle).trim()
  }
  return buildCardTitle(episode, anime)
}

function resolveCardQuote(episode, quoteOverride) {
  if (quoteOverride && String(quoteOverride).trim()) {
    return String(quoteOverride).trim()
  }
  if (episode.cardQuote && String(episode.cardQuote).trim()) {
    return String(episode.cardQuote).trim()
  }
  return null
}

async function awardCardToUser(userId, episode, anime, req, options = {}) {
  const existingCard = await Card.findOne({
    where: { userId, episodeId: episode.id },
  })

  if (existingCard) {
    return {
      awarded: false,
      card: existingCard,
    }
  }

  const receivedAt = new Date()
  const cardTitle = resolveCardTitle(episode, anime)
  const cardQuote = resolveCardQuote(episode, options.quote)

  const imageUrl = await generateCardImage(episode, anime, userId, {
    quote: cardQuote,
    receivedAt,
  })

  let card
  try {
    card = await Card.create({
      userId,
      episodeId: episode.id,
      imageUrl,
      title: cardTitle,
      quote: cardQuote,
      receivedAt,
      isMountedOnProfile: false,
    })
  } catch (createError) {
    if (createError.name === 'SequelizeUniqueConstraintError') {
      const duplicateCard = await Card.findOne({
        where: { userId, episodeId: episode.id },
      })
      return {
        awarded: false,
        card: duplicateCard,
      }
    }
    throw createError
  }

  const notification = await sendUserNotification({
    userId,
    type: 'card_awarded',
    message: `Вы получили карточку «${cardTitle}»`,
    actionUrl: getProfileActionUrl(),
  })

  return {
    awarded: true,
    card,
    notification,
    response: {
      id: card.id,
      imageUrl: buildFullImageUrl(req, card.imageUrl),
      title: card.title,
      quote: card.quote,
      receivedAt: card.receivedAt,
    },
  }
}

async function tryAwardCardFromWatch(userId, episode, watchRecord, req, durationSeconds) {
  if (!isWatchEligibleForCard(watchRecord, episode, durationSeconds)) {
    return { awarded: false, card: null, notification: null }
  }

  const anime = episode.Anime || (await Anime.findByPk(episode.animeId))
  if (!anime) {
    throw new Error('Аниме для серии не найдено')
  }

  return awardCardToUser(userId, episode, anime, req)
}

async function loadEpisodeWithAnime(episodeId) {
  return Episode.findByPk(episodeId, {
    include: [{ model: Anime }],
  })
}

module.exports = {
  awardCardToUser,
  tryAwardCardFromWatch,
  loadEpisodeWithAnime,
  resolveCardTitle,
  resolveCardQuote,
}
