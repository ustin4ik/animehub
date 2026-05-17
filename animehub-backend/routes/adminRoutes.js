const express = require('express')
const adminController = require('../controllers/adminController')
const auth = require('../middleware/auth')
const roleCheck = require('../middleware/roleCheck')
const { uploadCardTemplateMiddleware } = require('../middleware/upload')

const router = express.Router()

router.use(auth, roleCheck)

router.get('/users', adminController.getUsers)
router.get('/watch-rooms', adminController.getActiveWatchRooms)
router.get('/watch-rooms/:id/chat', adminController.getWatchRoomChat)
router.get('/genres', adminController.getGenres)
router.get('/reviews', adminController.getReviews)
router.get('/logs', adminController.getAdminLogs)

router.post('/anime', adminController.createAnime)
router.patch('/anime/:id', adminController.updateAnime)
router.delete('/anime/:id', adminController.deleteAnime)

router.post('/anime/:animeId/episodes', adminController.createEpisode)
router.patch('/episodes/:id', adminController.updateEpisode)
router.post(
  '/episodes/:id/card-template',
  uploadCardTemplateMiddleware,
  adminController.uploadEpisodeCardTemplate,
)
router.delete('/episodes/:id/ratings', adminController.resetEpisodeRatings)
router.delete('/episodes/:id', adminController.deleteEpisode)

router.post('/genres', adminController.createGenre)
router.patch('/genres/:id', adminController.updateGenre)
router.delete('/genres/:id', adminController.deleteGenre)
router.post('/anime-genres', adminController.assignGenreToAnime)

router.delete('/reviews/:id', adminController.deleteAnyReview)

router.patch('/users/:id/role', adminController.updateUserRole)
router.delete('/users/:id/watch-progress', adminController.resetUserWatchProgress)
router.delete('/users/:id', adminController.deleteUser)

module.exports = router
