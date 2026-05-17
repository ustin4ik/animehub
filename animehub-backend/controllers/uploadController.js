const path = require('path')
const {
  buildPublicPath,
  deleteFileByPublicPath,
} = require('../utils/fileStorage')

const ALLOWED_DELETE_TYPES = {
  posters: 'posters',
  avatars: 'avatars',
  videos: 'videos',
}

function sendUploadedFile(req, res, type) {
  if (!req.file) {
    return res.status(400).json({ message: 'Файл не передан' })
  }

  const url = buildPublicPath(type, req.file.filename)
  return res.status(201).json({
    url,
    filename: req.file.filename,
    size: req.file.size,
  })
}

function uploadPoster(req, res) {
  return sendUploadedFile(req, res, 'posters')
}

function uploadAvatar(req, res) {
  return sendUploadedFile(req, res, 'avatars')
}

function uploadVideo(req, res) {
  return sendUploadedFile(req, res, 'videos')
}

function deleteUploadedFile(req, res) {
  try {
    const type = ALLOWED_DELETE_TYPES[req.params.type]
    const filename = path.basename(req.params.filename || '')

    if (!type || !filename) {
      return res.status(400).json({ message: 'Некорректный тип или имя файла' })
    }

    const publicPath = buildPublicPath(type, filename)
    const deleted = deleteFileByPublicPath(publicPath)
    if (!deleted) {
      return res.status(404).json({ message: 'Файл не найден' })
    }

    return res.json({ message: 'Файл удалён' })
  } catch (error) {
    console.error('deleteUploadedFile error:', error)
    return res.status(500).json({ message: 'Ошибка сервера' })
  }
}

module.exports = {
  uploadPoster,
  uploadAvatar,
  uploadVideo,
  deleteUploadedFile,
}
