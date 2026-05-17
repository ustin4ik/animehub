const { ToplistItem, Anime, sequelize } = require('../database')

const MAX_TOPLIST_SIZE = 10

async function renumberToplist(userId, transaction) {
  const items = await ToplistItem.findAll({
    where: { userId },
    order: [['position', 'ASC']],
    transaction,
  })

  for (let index = 0; index < items.length; index += 1) {
    items[index].position = index + 1
    await items[index].save({ transaction })
  }
}

async function addToToplist(req, res) {
  try {
    const animeId = Number(req.body.animeId)

    if (!animeId) {
      return res.status(400).json({ message: 'Укажите animeId' })
    }

    const anime = await Anime.findByPk(animeId)

    if (!anime) {
      return res.status(404).json({ message: 'Аниме не найдено' })
    }

    const existing = await ToplistItem.findOne({
      where: { userId: req.user.id, animeId },
    })

    if (existing) {
      return res.status(400).json({ message: 'Аниме уже в топлисте' })
    }

    const count = await ToplistItem.count({ where: { userId: req.user.id } })

    if (count >= MAX_TOPLIST_SIZE) {
      return res.status(400).json({ message: 'Топлист заполнен (максимум 10)' })
    }

    const item = await ToplistItem.create({
      userId: req.user.id,
      animeId,
      position: count + 1,
    })

    const itemWithAnime = await ToplistItem.findByPk(item.id, {
      include: [{ model: Anime }],
    })

    return res.status(201).json(itemWithAnime)
  } catch (error) {
    console.error('addToToplist error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function removeFromToplist(req, res) {
  try {
    const animeId = Number(req.params.animeId)

    if (!animeId) {
      return res.status(400).json({ message: 'Укажите animeId' })
    }

    const item = await ToplistItem.findOne({
      where: { userId: req.user.id, animeId },
    })

    if (!item) {
      return res.status(404).json({ message: 'Аниме нет в топлисте' })
    }

    await sequelize.transaction(async (transaction) => {
      await item.destroy({ transaction })
      await renumberToplist(req.user.id, transaction)
    })

    const toplist = await ToplistItem.findAll({
      where: { userId: req.user.id },
      include: [{ model: Anime }],
      order: [['position', 'ASC']],
    })

    return res.json(toplist)
  } catch (error) {
    console.error('removeFromToplist error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function reorderToplist(req, res) {
  try {
    const items = req.body.items || req.body

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Передайте массив { animeId, position }' })
    }

    const userItems = await ToplistItem.findAll({ where: { userId: req.user.id } })

    if (items.length !== userItems.length) {
      return res.status(400).json({ message: 'Количество элементов не совпадает с топлистом' })
    }

    const userAnimeIds = new Set(userItems.map((item) => item.animeId))
    const positions = new Set()

    for (const item of items) {
      const animeId = Number(item.animeId)
      const position = Number(item.position)

      if (!userAnimeIds.has(animeId)) {
        return res.status(400).json({ message: 'Аниме не найдено в вашем топлисте' })
      }

      if (position < 1 || position > MAX_TOPLIST_SIZE) {
        return res.status(400).json({ message: 'position должна быть от 1 до 10' })
      }

      if (positions.has(position)) {
        return res.status(400).json({ message: 'Позиции не должны повторяться' })
      }

      positions.add(position)
    }

    await sequelize.transaction(async (transaction) => {
      for (let index = 0; index < items.length; index += 1) {
        await ToplistItem.update(
          { position: 100 + index },
          { where: { userId: req.user.id, animeId: Number(items[index].animeId) }, transaction },
        )
      }

      for (const item of items) {
        await ToplistItem.update(
          { position: Number(item.position) },
          { where: { userId: req.user.id, animeId: Number(item.animeId) }, transaction },
        )
      }
    })

    const toplist = await ToplistItem.findAll({
      where: { userId: req.user.id },
      include: [{ model: Anime }],
      order: [['position', 'ASC']],
    })

    return res.json(toplist)
  } catch (error) {
    console.error('reorderToplist error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  addToToplist,
  removeFromToplist,
  reorderToplist,
}
