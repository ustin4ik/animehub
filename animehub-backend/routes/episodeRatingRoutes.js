const express = require('express')
const episodeRatingController = require('../controllers/episodeRatingController')
const auth = require('../middleware/auth')

const router = express.Router()

router.get('/:id/rating', episodeRatingController.getEpisodeAverageRating)
router.get('/:id/my-rating', auth, episodeRatingController.getUserEpisodeRating)
router.post('/:id/rate', auth, episodeRatingController.rateEpisode)
router.delete('/:id/rate', auth, episodeRatingController.deleteEpisodeRating)

module.exports = router
