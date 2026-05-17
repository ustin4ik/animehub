const express = require('express')
const uploadController = require('../controllers/uploadController')
const auth = require('../middleware/auth')
const roleCheck = require('../middleware/roleCheck')
const {
  uploadPosterMiddleware,
  uploadAvatarMiddleware,
  uploadVideoMiddleware,
} = require('../middleware/upload')

const router = express.Router()

router.post(
  '/poster',
  auth,
  roleCheck,
  uploadPosterMiddleware,
  uploadController.uploadPoster,
)

router.post(
  '/avatar',
  auth,
  uploadAvatarMiddleware,
  uploadController.uploadAvatar,
)

router.post(
  '/video',
  auth,
  roleCheck,
  uploadVideoMiddleware,
  uploadController.uploadVideo,
)

router.delete(
  '/:type/:filename',
  auth,
  roleCheck,
  uploadController.deleteUploadedFile,
)

module.exports = router
