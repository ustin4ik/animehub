const express = require('express')
const userController = require('../controllers/userController')
const authController = require('../controllers/authController')
const auth = require('../middleware/auth')
const optionalAuth = require('../middleware/optionalAuth')

const router = express.Router()

router.get('/search', userController.searchUsers)
router.get('/me', auth, authController.getMe)
router.put('/profile', auth, userController.updateProfile)
router.get('/:id', optionalAuth, userController.getProfile)

module.exports = router
