const express = require('express')
const friendController = require('../controllers/friendController')
const auth = require('../middleware/auth')

const router = express.Router()

router.use(auth)

router.post('/request', friendController.sendRequest)
router.put('/request/:id', friendController.handleRequest)
router.get('/list', friendController.getFriends)
router.get('/pending', friendController.getPendingRequests)
router.get('/sent', friendController.getSentRequests)
router.delete('/:friendId', friendController.removeFriend)

module.exports = router
