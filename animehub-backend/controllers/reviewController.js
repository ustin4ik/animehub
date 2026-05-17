const { Review, Anime, User } = require('../database')
const { forbidAdminRating } = require('../utils/forbidAdminRating')
const { recalculateAnimeRating } = require('../utils/animeRating')

async function createReview(req, res) {
  try {
    const adminBlock = forbidAdminRating(req, res)
    if (adminBlock) {
      return adminBlock
    }

    const animeId = Number(req.body.animeId)
    const { rating, text } = req.body

    if (!animeId || !rating) {
      return res.status(400).json({ message: 'Укажите animeId и rating' })
    }

    const anime = await Anime.findByPk(animeId)

    if (!anime) {
      return res.status(404).json({ message: 'Аниме не найдено' })
    }

    const existingReview = await Review.findOne({
      where: { userId: req.user.id, animeId },
    })

    if (existingReview) {
      return res.status(400).json({ message: 'Вы уже оставляли отзыв на это аниме' })
    }

    const review = await Review.create({
      userId: req.user.id,
      animeId,
      rating,
      text: text || null,
    })

    const newRating = await recalculateAnimeRating(animeId)

    const reviewWithUser = await Review.findByPk(review.id, {
      include: [{ model: User, attributes: ['id', 'login'] }],
    })

    return res.status(201).json({
      review: reviewWithUser,
      animeRating: newRating,
    })
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Некорректные данные' })
    }

    console.error('createReview error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function updateReview(req, res) {
  try {
    const adminBlock = forbidAdminRating(req, res)
    if (adminBlock) {
      return adminBlock
    }

    const reviewId = Number(req.params.id)
    const { rating, text } = req.body

    if (!reviewId) {
      return res.status(400).json({ message: 'Некорректный id отзыва' })
    }

    const review = await Review.findByPk(reviewId)

    if (!review) {
      return res.status(404).json({ message: 'Отзыв не найден' })
    }

    if (review.userId !== req.user.id) {
      return res.status(403).json({ message: 'Нет прав изменить этот отзыв' })
    }

    if (rating !== undefined) {
      review.rating = rating
    }
    if (text !== undefined) {
      review.text = text
    }

    await review.save()

    const newRating = await recalculateAnimeRating(review.animeId)

    const reviewWithUser = await Review.findByPk(review.id, {
      include: [{ model: User, attributes: ['id', 'login'] }],
    })

    return res.json({
      review: reviewWithUser,
      animeRating: newRating,
    })
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: error.errors[0]?.message || 'Некорректные данные' })
    }

    console.error('updateReview error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

async function deleteReview(req, res) {
  try {
    const reviewId = Number(req.params.id)

    if (!reviewId) {
      return res.status(400).json({ message: 'Некорректный id отзыва' })
    }

    const review = await Review.findByPk(reviewId)

    if (!review) {
      return res.status(404).json({ message: 'Отзыв не найден' })
    }

    const isOwner = review.userId === req.user.id
    const isAdmin = req.user.role === 'admin'

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Нет прав удалить этот отзыв' })
    }

    const animeId = review.animeId
    await review.destroy()

    const newRating = await recalculateAnimeRating(animeId)

    return res.json({
      message: 'Отзыв удалён',
      animeRating: newRating,
    })
  } catch (error) {
    console.error('deleteReview error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  createReview,
  updateReview,
  deleteReview,
}
