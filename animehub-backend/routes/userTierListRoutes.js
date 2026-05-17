const express = require('express')
const auth = require('../middleware/auth')
const optionalAuth = require('../middleware/optionalAuth')
const userTierListController = require('../controllers/userTierListController')

const router = express.Router()

router.get('/', auth, userTierListController.getMyTierList)
router.get('/user/:userId', optionalAuth, userTierListController.getUserTierList)
router.post('/entries', auth, userTierListController.addToTierList)
router.put('/entries/reorder', auth, userTierListController.reorderWithinTier)
router.put('/entries/:animeId/tier', auth, userTierListController.updateTier)
router.delete('/entries/:animeId', auth, userTierListController.removeFromTierList)
router.put('/settings', auth, userTierListController.updateTierListSettings)

module.exports = router
