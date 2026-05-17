const fs = require('fs')
const path = require('path')
const sharp = require('sharp')
const { createCanvas } = require('canvas')
const { uploadsRoot, resolveAbsolutePath } = require('./fileStorage')

const CARDS_DIR = path.join(uploadsRoot, 'cards')
const CARD_WIDTH = 600
const CARD_HEIGHT = 400
const IMAGE_EXT_PATTERN = /\.(jpg|jpeg|png|webp)$/i

const COLORS = {
  bgTop: '#0a1628',
  bgBottom: '#152a45',
  gold: '#d4a74f',
  text: '#f0ead6',
  muted: '#9eb3c9',
}

function ensureCardsDir() {
  if (!fs.existsSync(CARDS_DIR)) {
    fs.mkdirSync(CARDS_DIR, { recursive: true })
  }
}

function getCardFileName(userId, episodeId) {
  return `user_${userId}_episode_${episodeId}.png`
}

function getCardRelativePath(userId, episodeId) {
  return `/uploads/cards/${getCardFileName(userId, episodeId)}`
}

function getCardAbsolutePath(userId, episodeId) {
  return path.join(CARDS_DIR, getCardFileName(userId, episodeId))
}

function getEpisodeLabel(episode) {
  if (episode.title && String(episode.title).trim()) {
    return String(episode.title).trim()
  }
  return `Серия ${episode.number}`
}

function buildCardTitle(episode, anime) {
  return `${anime.title} — ${getEpisodeLabel(episode)}`
}

function formatReceivedDate(date) {
  const value = date instanceof Date ? date : new Date(date)
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(value)
}

function truncateText(text, maxLength) {
  const value = String(text || '').trim()
  if (value.length <= maxLength) {
    return value
  }
  return `${value.slice(0, maxLength - 1)}…`
}

function wrapTextLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').trim().split(/\s+/)
  const lines = []
  let current = ''

  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (ctx.measureText(next).width <= maxWidth) {
      current = next
      continue
    }

    if (current) {
      lines.push(current)
    }
    current = word

    if (lines.length >= maxLines) {
      break
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current)
  }

  if (lines.length === maxLines && words.length > lines.join(' ').split(/\s+/).length) {
    const last = lines[lines.length - 1]
    lines[lines.length - 1] = truncateText(last, 42)
  }

  return lines
}

function findLocalImagePath(publicPath) {
  if (!publicPath) {
    return null
  }

  const absolutePath = resolveAbsolutePath(publicPath)
  if (!absolutePath || !fs.existsSync(absolutePath)) {
    return null
  }

  if (!IMAGE_EXT_PATTERN.test(absolutePath)) {
    return null
  }

  return absolutePath
}

function collectSourceImagePaths(episode, anime) {
  const paths = []

  const adminTemplatePath = findLocalImagePath(episode.cardImageUrl)
  if (adminTemplatePath) {
    paths.push(adminTemplatePath)
  }

  const posterPath = findLocalImagePath(anime.posterUrl)
  if (posterPath) {
    paths.push(posterPath)
  }

  const episodeImagePath = findLocalImagePath(episode.videoUrl)
  if (episodeImagePath) {
    paths.push(episodeImagePath)
  }

  return paths
}

async function generateSimpleCard(sourcePath, outputPath) {
  await sharp(sourcePath)
    .resize(CARD_WIDTH, CARD_HEIGHT, { fit: 'cover', position: 'centre' })
    .png()
    .toFile(outputPath)
}

async function generateCanvasCard(episode, anime, outputPath, options) {
  const canvas = createCanvas(CARD_WIDTH, CARD_HEIGHT)
  const ctx = canvas.getContext('2d')

  const gradient = ctx.createLinearGradient(0, 0, 0, CARD_HEIGHT)
  gradient.addColorStop(0, COLORS.bgTop)
  gradient.addColorStop(1, COLORS.bgBottom)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  ctx.fillStyle = 'rgba(212, 167, 79, 0.12)'
  ctx.fillRect(0, 0, CARD_WIDTH, 56)

  ctx.fillStyle = COLORS.gold
  ctx.font = 'bold 26px sans-serif'
  ctx.fillText('AnimeHub', 24, 38)

  const episodeLabel = getEpisodeLabel(episode)
  const animeTitle = truncateText(anime.title, 48)
  const footerText = options.quote
    ? truncateText(options.quote, 120)
    : `Получено: ${formatReceivedDate(options.receivedAt || new Date())}`

  ctx.fillStyle = COLORS.text
  ctx.font = 'bold 30px sans-serif'
  const episodeLines = wrapTextLines(ctx, episodeLabel, CARD_WIDTH - 48, 2)
  let y = 130
  episodeLines.forEach((line) => {
    ctx.fillText(line, 24, y)
    y += 36
  })

  ctx.fillStyle = COLORS.muted
  ctx.font = '20px sans-serif'
  ctx.fillText(`Серия ${episode.number}`, 24, y + 8)

  ctx.fillStyle = COLORS.text
  ctx.font = '22px sans-serif'
  const animeLines = wrapTextLines(ctx, animeTitle, CARD_WIDTH - 48, 2)
  y += 40
  animeLines.forEach((line) => {
    ctx.fillText(line, 24, y)
    y += 28
  })

  ctx.fillStyle = 'rgba(212, 167, 79, 0.35)'
  ctx.fillRect(24, CARD_HEIGHT - 72, CARD_WIDTH - 48, 1)

  ctx.fillStyle = COLORS.muted
  ctx.font = 'italic 16px sans-serif'
  const footerLines = wrapTextLines(ctx, footerText, CARD_WIDTH - 48, 2)
  let footerY = CARD_HEIGHT - 44
  footerLines.forEach((line) => {
    ctx.fillText(line, 24, footerY)
    footerY += 22
  })

  const buffer = canvas.toBuffer('image/png')
  await sharp(buffer).png().toFile(outputPath)
}

/**
 * Генерирует PNG-карточку за просмотр серии.
 * @returns {Promise<string>} относительный путь /uploads/cards/...
 */
async function generateCardImage(episode, anime, userId, options = {}) {
  if (!episode?.id || !anime?.id || !userId) {
    throw new Error('Недостаточно данных для генерации карточки')
  }

  ensureCardsDir()

  const outputPath = getCardAbsolutePath(userId, episode.id)
  const sourcePaths = collectSourceImagePaths(episode, anime)

  if (sourcePaths.length > 0) {
    try {
      await generateSimpleCard(sourcePaths[0], outputPath)
      return getCardRelativePath(userId, episode.id)
    } catch (error) {
      console.warn('generateSimpleCard failed, fallback to canvas:', error.message)
    }
  }

  await generateCanvasCard(episode, anime, outputPath, options)
  return getCardRelativePath(userId, episode.id)
}

module.exports = {
  CARDS_DIR,
  CARD_WIDTH,
  CARD_HEIGHT,
  ensureCardsDir,
  getCardRelativePath,
  getCardAbsolutePath,
  buildCardTitle,
  generateCardImage,
}
