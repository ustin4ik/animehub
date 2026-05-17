const ALLOWED_MOODS = [
  'весёлое',
  'грустное',
  'вдохновляющее',
  'романтичное',
  'страшное',
  'эпичное',
  'расслабляющее',
  'трогательное',
  'загадочное',
  'приключенческое',
]

function parseMoodQuery(value) {
  if (value === undefined || value === null || value === '') {
    return []
  }

  const raw = Array.isArray(value) ? value : String(value).split(',')
  const normalized = raw.map((item) => String(item).trim()).filter(Boolean)

  return [...new Set(normalized.filter((mood) => ALLOWED_MOODS.includes(mood)))]
}

function normalizeMoodTags(value) {
  if (!value) {
    return []
  }

  let list = value
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      list = Array.isArray(parsed) ? parsed : value.split(',')
    } catch {
      list = value.split(',')
    }
  }

  if (!Array.isArray(list)) {
    return []
  }

  const normalized = list.map((item) => String(item).trim()).filter(Boolean)
  return [...new Set(normalized.filter((mood) => ALLOWED_MOODS.includes(mood)))]
}

function validateMoodTags(value) {
  if (value === undefined || value === null) {
    return { valid: true, tags: [] }
  }

  let list = value
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      list = Array.isArray(parsed) ? parsed : value.split(',')
    } catch {
      list = value.split(',')
    }
  }

  if (!Array.isArray(list)) {
    return { valid: false, message: 'moodTags должен быть массивом строк' }
  }

  const trimmed = list.map((item) => String(item).trim()).filter(Boolean)
  const invalid = trimmed.filter((mood) => !ALLOWED_MOODS.includes(mood))

  if (invalid.length > 0) {
    return {
      valid: false,
      message: `Недопустимые настроения: ${invalid.join(', ')}`,
    }
  }

  return { valid: true, tags: [...new Set(trimmed)] }
}

function buildMoodTagsFilter(moodList, sequelize) {
  if (!moodList.length) {
    return null
  }

  const escapedMoods = moodList.map((mood) => sequelize.escape(mood)).join(', ')

  return sequelize.literal(`(
    SELECT COUNT(*) FROM json_each(COALESCE(Anime.moodTags, '[]'))
    WHERE json_each.value IN (${escapedMoods})
  ) > 0`)
}

module.exports = {
  ALLOWED_MOODS,
  parseMoodQuery,
  normalizeMoodTags,
  validateMoodTags,
  buildMoodTagsFilter,
}
