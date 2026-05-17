const express = require('express')
const toplistController = require('../controllers/toplistController')
const auth = require('../middleware/auth')

const router = express.Router()

router.use(auth)

router.post('/', toplistController.addToToplist)
router.put('/reorder', toplistController.reorderToplist)
router.delete('/:animeId', toplistController.removeFromToplist)

module.exports = router
