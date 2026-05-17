const express = require('express')
const reviewController = require('../controllers/reviewController')
const auth = require('../middleware/auth')

const router = express.Router()

router.use(auth)

router.post('/', reviewController.createReview)
router.put('/:id', reviewController.updateReview)
router.delete('/:id', reviewController.deleteReview)

module.exports = router
