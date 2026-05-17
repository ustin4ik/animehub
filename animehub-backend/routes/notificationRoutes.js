const express = require('express')
const notificationController = require('../controllers/notificationController')
const auth = require('../middleware/auth')

const router = express.Router()

router.use(auth)

router.get('/', notificationController.getNotifications)
router.patch('/read-all', notificationController.markAllRead)
router.patch('/friend-responses/read', notificationController.markFriendResponsesRead)
router.patch('/:id/read', notificationController.markOneRead)

module.exports = router
