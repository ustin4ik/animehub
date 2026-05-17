const express = require('express')
const moodController = require('../controllers/moodController')

const router = express.Router()

router.get('/', moodController.getMoods)

module.exports = router
