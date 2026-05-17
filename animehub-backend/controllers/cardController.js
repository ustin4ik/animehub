const { Card, Episode, Anime } = require('../database')
const { buildFullImageUrl } = require('../utils/cardApiUrl')
const { awardCardToUser, loadEpisodeWithAnime } = require('../utils/cardAwardService')

function formatCardResponse(card, req) {
  const plain = card.toJSON ? card.toJSON() : card
  const imagePath = plain.imageUrl

  return {
    id: plain.id,
    userId: plain.userId,
    episodeId: plain.episodeId,
    imageUrl: buildFullImageUrl(req, imagePath),
    title: plain.title,
    quote: plain.quote || null,
    receivedAt: plain.receivedAt,
    isMountedOnProfile: Boolean(plain.isMountedOnProfile),
    profileX: plain.profileX ?? null,
    profileY: plain.profileY ?? null,
    profileRotation: plain.profileRotation ?? 0,
    profileZ: plain.profileZ ?? 1,
    profileScale: plain.profileScale ?? 1,
    episode: plain.Episode
      ? {
          id: plain.Episode.id,
          number: plain.Episode.number,
          title: plain.Episode.title,
          anime: plain.Episode.Anime
            ? {
                id: plain.Episode.Anime.id,
                title: plain.Episode.Anime.title,
                posterUrl: plain.Episode.Anime.posterUrl,
              }
            : null,
        }
      : null,
  }
}

async function awardCard(req, res) {
  try {
    const episodeId = Number(req.body.episodeId)
    const quoteFromBody =
      typeof req.body.quote === 'string' && req.body.quote.trim()
        ? req.body.quote.trim()
        : null

    if (!episodeId) {
      return res.status(400).json({ message: 'Укажите episodeId' })
    }

    const episode = await loadEpisodeWithAnime(episodeId)

    if (!episode) {
      return res.status(404).json({ message: 'Серия не найдена' })
    }

    if (!episode.Anime) {
      return res.status(404).json({ message: 'Аниме для серии не найдено' })
    }

    let awardResult
    try {
      awardResult = await awardCardToUser(req.user.id, episode, episode.Anime, req, {
        quote: quoteFromBody,
      })
    } catch (generateError) {
      console.error('awardCardToUser error:', generateError)
      return res.status(500).json({ message: 'Не удалось сгенерировать изображение карточки' })
    }

    if (!awardResult.awarded) {
      return res.status(400).json({ message: 'Карточка за эту серию уже получена' })
    }

    return res.status(201).json({
      success: true,
      card: {
        ...awardResult.response,
        isMountedOnProfile: false,
      },
    })
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Карточка за эту серию уже получена' })
    }

    console.error('awardCard error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getUserCards(req, res) {
  try {
    const cards = await Card.findAll({
      where: { userId: req.user.id },
      include: [{ model: Episode, include: [{ model: Anime }] }],
      order: [['receivedAt', 'DESC']],
    })

    return res.json(cards.map((card) => formatCardResponse(card, req)))
  } catch (error) {
    console.error('getUserCards error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getUserCardsByUserId(req, res) {
  try {
    const userId = Number(req.params.userId)

    if (!userId) {
      return res.status(400).json({ message: 'Некорректный id пользователя' })
    }

    const cards = await Card.findAll({
      where: { userId, isMountedOnProfile: true },
      include: [{ model: Episode, include: [{ model: Anime }] }],
      order: [['profileZ', 'ASC']],
    })

    return res.json(cards.map((card) => formatCardResponse(card, req)))
  } catch (error) {
    console.error('getUserCardsByUserId error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function updateCardProfileLayout(req, res) {
  try {
    const cardId = Number(req.params.id)
    const card = await Card.findOne({
      where: { id: cardId, userId: req.user.id },
    })

    if (!card) {
      return res.status(404).json({ message: 'Карточка не найдена' })
    }

    if (req.body.isMountedOnProfile !== undefined) {
      card.isMountedOnProfile = req.body.isMountedOnProfile === true
    }

    if (req.body.profileX !== undefined) {
      const x = Number(req.body.profileX)
      card.profileX = Number.isFinite(x) ? x : card.profileX
    }

    if (req.body.profileY !== undefined) {
      const y = Number(req.body.profileY)
      card.profileY = Number.isFinite(y) ? y : card.profileY
    }

    if (req.body.profileRotation !== undefined) {
      const rotation = Number(req.body.profileRotation)
      card.profileRotation = Number.isFinite(rotation) ? rotation : 0
    }

    if (req.body.profileZ !== undefined) {
      const z = Number(req.body.profileZ)
      card.profileZ = Number.isFinite(z) ? Math.round(z) : 1
    }

    if (req.body.profileScale !== undefined) {
      const scale = Number(req.body.profileScale)
      if (Number.isFinite(scale)) {
        card.profileScale = Math.min(2, Math.max(0.5, scale))
      }
    }

    await card.save()

    const fullCard = await Card.findByPk(card.id, {
      include: [{ model: Episode, include: [{ model: Anime }] }],
    })

    return res.json({
      success: true,
      card: formatCardResponse(fullCard, req),
    })
  } catch (error) {
    console.error('updateCardProfileLayout error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function unmountAllCards(req, res) {
  try {
    await Card.update(
      {
        isMountedOnProfile: false,
        profileX: null,
        profileY: null,
        profileRotation: 0,
        profileZ: 1,
      },
      { where: { userId: req.user.id } },
    )

    return res.json({ success: true })
  } catch (error) {
    console.error('unmountAllCards error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  awardCard,
  formatCardResponse,
  getUserCards,
  getUserCardsByUserId,
  updateCardProfileLayout,
  unmountAllCards,
}
