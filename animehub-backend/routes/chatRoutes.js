const express = require('express')
const chatController = require('../controllers/chatController')
const auth = require('../middleware/auth')

const router = express.Router()

router.use(auth)

router.get('/:friendId/messages', chatController.getMessages)

module.exports = router
