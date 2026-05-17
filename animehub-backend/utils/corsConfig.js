function normalizeOrigin(value) {
  if (!value) {
    return ''
  }
  return String(value).trim().replace(/\/$/, '')
}

function getAllowedClientOrigins() {
  const origins = []
  const primary = normalizeOrigin(process.env.CLIENT_URL)
  const extra = String(process.env.CLIENT_URLS || '')
    .split(',')
    .map((item) => normalizeOrigin(item))
    .filter(Boolean)

  if (primary) {
    origins.push(primary)
  }

  origins.push(...extra)

  if (process.env.NODE_ENV !== 'production') {
    origins.push(
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5174',
    )
  }

  return [...new Set(origins.filter(Boolean))]
}

function isOriginAllowed(origin, allowedOrigins) {
  if (!origin) {
    return true
  }
  return allowedOrigins.includes(normalizeOrigin(origin))
}

function applyUploadCorsHeaders(req, res, allowedOrigins) {
  const origin = req.headers.origin
  if (isOriginAllowed(origin, allowedOrigins)) {
    res.setHeader('Access-Control-Allow-Origin', origin || allowedOrigins[0] || '*')
  }
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
}

module.exports = {
  getAllowedClientOrigins,
  isOriginAllowed,
  applyUploadCorsHeaders,
  normalizeOrigin,
}
