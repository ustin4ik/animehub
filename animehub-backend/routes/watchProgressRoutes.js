const express = require('express')
const watchProgressController = require('../controllers/watchProgressController')
const auth = require('../middleware/auth')

const router = express.Router()

router.post('/progress', auth, watchProgressController.updateProgress)
router.get('/progress/:episodeId', auth, watchProgressController.getProgress)

module.exports = router
