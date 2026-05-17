const express = require('express')
const supportController = require('../controllers/supportController')
const auth = require('../middleware/auth')
const roleCheck = require('../middleware/roleCheck')

const router = express.Router()

router.post('/', auth, supportController.createMessage)
router.get('/me', auth, supportController.getUserMessages)
router.get('/', auth, roleCheck, supportController.getAllMessages)
router.post('/:id/reply', auth, roleCheck, supportController.replyToMessage)
router.delete('/:id', auth, roleCheck, supportController.deleteMessage)

module.exports = router
