const path = require('path')
const multer = require('multer')
const {
  UPLOAD_FOLDERS,
  ensureUploadDirs,
  makeUniqueFilename,
  isAllowedImage,
  isAllowedVideo,
} = require('../utils/fileStorage')
const {
  MAX_VIDEO_UPLOAD_BYTES,
  MAX_POSTER_UPLOAD_BYTES,
  MAX_AVATAR_UPLOAD_BYTES,
  getVideoFileSizeErrorMessage,
} = require('../config/uploadLimits')

ensureUploadDirs()

function createUploader(folderKey, options) {
  const storage = multer.diskStorage({
    destination: (req, file, callback) => {
      ensureUploadDirs()
      callback(null, UPLOAD_FOLDERS[folderKey])
    },
    filename: (req, file, callback) => {
      callback(null, makeUniqueFilename(file.originalname))
    },
  })

  return multer({
    storage,
    limits: { fileSize: options.maxSize },
    fileFilter: (req, file, callback) => {
      if (options.fileFilter(file)) {
        callback(null, true)
        return
      }
      callback(new Error(options.invalidTypeMessage))
    },
  })
}

const uploadPoster = createUploader('posters', {
  maxSize: MAX_POSTER_UPLOAD_BYTES,
  fileFilter: isAllowedImage,
  invalidTypeMessage: 'Для постера допустимы только jpg, jpeg, png, webp',
})

const uploadAvatar = createUploader('avatars', {
  maxSize: MAX_AVATAR_UPLOAD_BYTES,
  fileFilter: isAllowedImage,
  invalidTypeMessage: 'Для аватара допустимы только jpg, jpeg, png, webp',
})

const uploadVideo = createUploader('videos', {
  maxSize: MAX_VIDEO_UPLOAD_BYTES,
  fileFilter: isAllowedVideo,
  invalidTypeMessage: 'Для видео допустимы только mp4, webm, mkv',
})

const uploadCardTemplate = multer({
  storage: multer.diskStorage({
    destination: (req, file, callback) => {
      ensureUploadDirs()
      callback(null, UPLOAD_FOLDERS.cardTemplates)
    },
    filename: (req, file, callback) => {
      const episodeId = Number(req.params.id)
      const ext = path.extname(file.originalname || '').toLowerCase()
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.png'
      callback(null, `episode_${episodeId}${safeExt}`)
    },
  }),
  limits: { fileSize: MAX_POSTER_UPLOAD_BYTES },
  fileFilter: (req, file, callback) => {
    if (isAllowedImage(file)) {
      callback(null, true)
      return
    }
    callback(new Error('Для карточки допустимы только jpg, jpeg, png, webp'))
  },
})

function handleMulter(middleware) {
  return (req, res, next) => {
    middleware(req, res, (error) => {
      if (!error) {
        next()
        return
      }

      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          const isVideoRoute = req.path && String(req.path).includes('video')
          return res.status(400).json({
            message: isVideoRoute ? getVideoFileSizeErrorMessage() : 'Превышен допустимый размер файла',
          })
        }
        return res.status(400).json({ message: error.message })
      }

      if (error.message) {
        return res.status(400).json({ message: error.message })
      }

      return res.status(400).json({ message: 'Ошибка загрузки файла' })
    })
  }
}

module.exports = {
  uploadPosterMiddleware: handleMulter(uploadPoster.single('file')),
  uploadAvatarMiddleware: handleMulter(uploadAvatar.single('file')),
  uploadVideoMiddleware: handleMulter(uploadVideo.single('file')),
  uploadCardTemplateMiddleware: handleMulter(uploadCardTemplate.single('file')),
}
