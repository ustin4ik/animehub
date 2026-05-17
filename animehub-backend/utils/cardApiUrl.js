function getApiBaseUrl(req) {
  const fromEnv = process.env.API_BASE_URL || process.env.SERVER_URL
  if (fromEnv) {
    return String(fromEnv).replace(/\/$/, '')
  }

  const protocol = req.protocol || 'http'
  const host = req.get('host') || `localhost:${process.env.PORT || 3000}`
  return `${protocol}://${host}`
}

function buildFullImageUrl(req, imagePath) {
  if (!imagePath) {
    return null
  }

  if (/^https?:\/\//i.test(imagePath)) {
    return imagePath
  }

  const baseUrl = getApiBaseUrl(req)
  const normalizedPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`
  return `${baseUrl}${normalizedPath}`
}

module.exports = {
  getApiBaseUrl,
  buildFullImageUrl,
}
