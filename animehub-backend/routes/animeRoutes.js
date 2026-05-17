const express = require('express')
const animeController = require('../controllers/animeController')

const router = express.Router()

router.get('/', animeController.getAllAnime)
router.get('/genres/list', animeController.getGenreList)
router.get('/:id/episodes', animeController.getEpisodesByAnime)
router.get('/:id', animeController.getAnimeById)

module.exports = router
