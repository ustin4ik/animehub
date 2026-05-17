const fs = require('fs')
const path = require('path')

const uploadsRoot = path.join(__dirname, '..', 'uploads')

const UPLOAD_FOLDERS = {
  posters: path.join(uploadsRoot, 'posters'),
  avatars: path.join(uploadsRoot, 'avatars'),
  videos: path.join(uploadsRoot, 'videos'),
  cards: path.join(uploadsRoot, 'cards'),
  cardTemplates: path.join(uploadsRoot, 'cards', 'templates'),
}

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp'])
const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mkv'])

function ensureUploadDirs() {
  Object.values(UPLOAD_FOLDERS).forEach((dirPath) => {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true })
    }
  })
}

function sanitizeOriginalName(originalName) {
  const baseName = path.basename(originalName || 'file')
  return baseName.replace(/[^a-zA-Z0-9._-]/g, '_')
}

function makeUniqueFilename(originalName) {
  const safeName = sanitizeOriginalName(originalName)
  return `${Date.now()}-${safeName}`
}

function getExtension(fileName) {
  return path.extname(fileName || '').toLowerCase()
}

function isAllowedImage(file) {
  const ext = getExtension(file.originalname)
  if (IMAGE_EXTENSIONS.has(ext)) {
    return true
  }
  const mime = String(file.mimetype || '').toLowerCase()
  return mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp'
}

function isAllowedVideo(file) {
  const ext = getExtension(file.originalname)
  if (VIDEO_EXTENSIONS.has(ext)) {
    return true
  }
  const mime = String(file.mimetype || '').toLowerCase()
  return (
    mime === 'video/mp4' ||
    mime === 'video/webm' ||
    mime === 'video/x-matroska' ||
    mime === 'video/mkv'
  )
}

function buildPublicPath(type, filename) {
  const folder = type.endsWith('s') ? type : `${type}s`
  if (!UPLOAD_FOLDERS[folder]) {
    throw new Error('Неизвестный тип файла')
  }
  return `/uploads/${folder}/${filename}`
}

function normalizeUploadPath(value) {
  if (value === undefined || value === null) {
    return null
  }

  const trimmed = String(value).trim()
  if (!trimmed) {
    return null
  }

  if (trimmed.startsWith('/uploads/')) {
    return trimmed
  }

  const uploadsIndex = trimmed.indexOf('/uploads/')
  if (uploadsIndex >= 0) {
    return trimmed.slice(uploadsIndex)
  }

  return trimmed
}

function resolveAbsolutePath(publicPath) {
  const normalized = normalizeUploadPath(publicPath)
  if (!normalized || !normalized.startsWith('/uploads/')) {
    return null
  }

  const relativePath = normalized.replace(/^\/uploads\//, '')
  const absolutePath = path.resolve(uploadsRoot, relativePath)
  const safeRoot = path.resolve(uploadsRoot)

  if (!absolutePath.startsWith(safeRoot)) {
    return null
  }

  return absolutePath
}

function deleteFileByPublicPath(publicPath) {
  try {
    const absolutePath = resolveAbsolutePath(publicPath)
    if (!absolutePath) {
      return false
    }

    if (!fs.existsSync(absolutePath)) {
      return false
    }

    fs.unlinkSync(absolutePath)
    return true
  } catch (error) {
    console.error('deleteFileByPublicPath error:', error.message)
    return false
  }
}

function deleteFileByTypeAndName(type, filename) {
  const folder = UPLOAD_FOLDERS[type]
  if (!folder) {
    return false
  }

  const safeName = path.basename(filename)
  const absolutePath = path.resolve(folder, safeName)

  if (!absolutePath.startsWith(path.resolve(folder))) {
    return false
  }

  if (!fs.existsSync(absolutePath)) {
    return false
  }

  fs.unlinkSync(absolutePath)
  return true
}

module.exports = {
  uploadsRoot,
  UPLOAD_FOLDERS,
  IMAGE_EXTENSIONS,
  VIDEO_EXTENSIONS,
  ensureUploadDirs,
  sanitizeOriginalName,
  makeUniqueFilename,
  isAllowedImage,
  isAllowedVideo,
  buildPublicPath,
  normalizeUploadPath,
  resolveAbsolutePath,
  deleteFileByPublicPath,
  deleteFileByTypeAndName,
}
