const express = require('express')
const watchController = require('../controllers/watchController')
const auth = require('../middleware/auth')

const router = express.Router()

router.post('/room', auth, watchController.createRoom)
router.get('/room/:id', auth, watchController.getRoom)
router.post('/room/:id/invite', auth, watchController.inviteGuest)
router.post('/room/:id/join', auth, watchController.joinRoom)
router.post('/room/:id/leave', auth, watchController.leaveRoom)

module.exports = router
