const { UserTierListEntry } = require('../database')
const { isAdminRole } = require('../utils/adminFriendship')
const { isValidTier } = require('../constants/tierList')
const {
  buildTierListPayload,
  ensureAnimeCanBeAdded,
  findOwnedEntry,
  getNextPosition,
  getOrCreateTierList,
} = require('../utils/tierListService')
const { isTierListPublic, toTierListPublicValue } = require('../utils/tierListPublic')

function rejectAdmin(res) {
  return res.status(400).json({ message: 'Тир-лист недоступен для администратора' })
}

async function getMyTierList(req, res) {
  try {
    if (isAdminRole(req.user.role)) {
      return rejectAdmin(res)
    }

    const payload = await buildTierListPayload(req.user.id, {
      includePositions: true,
      includeFullyWatched: true,
    })

    return res.json(payload)
  } catch (error) {
    console.error('getMyTierList error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function getUserTierList(req, res) {
  try {
    const userId = Number(req.params.userId)

    if (!userId) {
      return res.status(400).json({ message: 'Некорректный id пользователя' })
    }

    const tierList = await getOrCreateTierList(userId)
    const isOwner = req.user?.id === userId

    const payload = await buildTierListPayload(userId, {
      includePositions: isOwner,
      includeFullyWatched: false,
    })

    if (!isOwner) {
      const publicTiers = {}

      Object.keys(payload.tiers).forEach((tier) => {
        publicTiers[tier] = payload.tiers[tier].map((item) => ({
          animeId: item.animeId,
          title: item.anime?.title || 'Без названия',
          posterUrl: item.anime?.posterUrl || null,
        }))
      })

      return res.json({
        id: payload.id,
        userId: payload.userId,
        name: payload.name,
        isPublic: isTierListPublic(payload.isPublic),
        tiers: publicTiers,
      })
    }

    return res.json(payload)
  } catch (error) {
    console.error('getUserTierList error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function addToTierList(req, res) {
  try {
    if (isAdminRole(req.user.role)) {
      return rejectAdmin(res)
    }

    const animeId = Number(req.body.animeId)
    const tier = req.body.tier

    if (!animeId) {
      return res.status(400).json({ message: 'Укажите animeId' })
    }

    if (!isValidTier(tier)) {
      return res.status(400).json({ message: 'Некорректный уровень тира' })
    }

    await ensureAnimeCanBeAdded(req.user.id, animeId)

    const tierList = await getOrCreateTierList(req.user.id)
    const existing = await UserTierListEntry.findOne({
      where: { tierListId: tierList.id, animeId },
    })

    if (existing) {
      return res.status(400).json({ message: 'Аниме уже в тир-листе' })
    }

    const position = await getNextPosition(tierList.id, tier)

    await UserTierListEntry.create({
      tierListId: tierList.id,
      animeId,
      tier,
      position,
    })

    const payload = await buildTierListPayload(req.user.id, {
      includePositions: true,
      includeFullyWatched: true,
    })

    return res.status(201).json(payload)
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message })
    }
    console.error('addToTierList error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function updateTier(req, res) {
  try {
    if (isAdminRole(req.user.role)) {
      return rejectAdmin(res)
    }

    const animeId = Number(req.params.animeId)
    const newTier = req.body.tier || req.body.newTier

    if (!animeId) {
      return res.status(400).json({ message: 'Укажите animeId' })
    }

    if (!isValidTier(newTier)) {
      return res.status(400).json({ message: 'Некорректный уровень тира' })
    }

    const { tierList, entry } = await findOwnedEntry(req.user.id, animeId)

    if (!entry) {
      return res.status(404).json({ message: 'Аниме не найдено в тир-листе' })
    }

    entry.tier = newTier
    entry.position = await getNextPosition(tierList.id, newTier)
    await entry.save()

    const payload = await buildTierListPayload(req.user.id, {
      includePositions: true,
      includeFullyWatched: true,
    })

    return res.json(payload)
  } catch (error) {
    console.error('updateTier error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function reorderWithinTier(req, res) {
  try {
    if (isAdminRole(req.user.role)) {
      return rejectAdmin(res)
    }

    const tier = req.body.tier
    const animeIds = Array.isArray(req.body.animeIds) ? req.body.animeIds.map(Number) : []

    if (!isValidTier(tier)) {
      return res.status(400).json({ message: 'Некорректный уровень тира' })
    }

    if (animeIds.length === 0) {
      return res.status(400).json({ message: 'Укажите animeIds' })
    }

    const tierList = await getOrCreateTierList(req.user.id)

    for (let index = 0; index < animeIds.length; index += 1) {
      const animeId = animeIds[index]

      if (!animeId) {
        continue
      }

      const entry = await UserTierListEntry.findOne({
        where: { tierListId: tierList.id, animeId, tier },
      })

      if (entry) {
        entry.position = index
        await entry.save()
      }
    }

    const payload = await buildTierListPayload(req.user.id, {
      includePositions: true,
      includeFullyWatched: true,
    })

    return res.json(payload)
  } catch (error) {
    console.error('reorderWithinTier error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function removeFromTierList(req, res) {
  try {
    if (isAdminRole(req.user.role)) {
      return rejectAdmin(res)
    }

    const animeId = Number(req.params.animeId)

    if (!animeId) {
      return res.status(400).json({ message: 'Укажите animeId' })
    }

    const { entry } = await findOwnedEntry(req.user.id, animeId)

    if (!entry) {
      return res.status(404).json({ message: 'Аниме не найдено в тир-листе' })
    }

    await entry.destroy()

    const payload = await buildTierListPayload(req.user.id, {
      includePositions: true,
      includeFullyWatched: true,
    })

    return res.json(payload)
  } catch (error) {
    console.error('removeFromTierList error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function updateTierListSettings(req, res) {
  try {
    if (isAdminRole(req.user.role)) {
      return rejectAdmin(res)
    }

    const tierList = await getOrCreateTierList(req.user.id)
    const { name, isPublic } = req.body

    if (name !== undefined) {
      const trimmed = String(name).trim()
      if (!trimmed) {
        return res.status(400).json({ message: 'Название не может быть пустым' })
      }
      tierList.name = trimmed.slice(0, 80)
    }

    if (isPublic !== undefined) {
      tierList.isPublic = toTierListPublicValue(isPublic)
    }

    await tierList.save()

    const payload = await buildTierListPayload(req.user.id, {
      includePositions: true,
      includeFullyWatched: true,
    })

    return res.json(payload)
  } catch (error) {
    console.error('updateTierListSettings error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  getMyTierList,
  getUserTierList,
  addToTierList,
  updateTier,
  reorderWithinTier,
  removeFromTierList,
  updateTierListSettings,
}
