const express = require('express')
const cardController = require('../controllers/cardController')
const auth = require('../middleware/auth')
const checkProgress = require('../middleware/checkProgress')

const router = express.Router()

router.post('/award', auth, checkProgress, cardController.awardCard)
router.get('/my', auth, cardController.getUserCards)
router.get('/user/:userId', auth, cardController.getUserCardsByUserId)
router.patch('/:id/profile', auth, cardController.updateCardProfileLayout)
router.post('/profile/unmount-all', auth, cardController.unmountAllCards)

module.exports = router
