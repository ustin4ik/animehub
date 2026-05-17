const RELEASE_STATUSES = ['ongoing', 'released', 'announced', 'movie']

const RELEASE_STATUS_LABELS = {
  ongoing: 'Выходит',
  released: 'Завершено',
  announced: 'Анонс',
  movie: 'Фильм',
}

function isValidReleaseStatus(value) {
  return RELEASE_STATUSES.includes(value)
}

function normalizeReleaseStatus(value) {
  if (!value || !isValidReleaseStatus(value)) {
    return null
  }
  return value
}

module.exports = {
  RELEASE_STATUSES,
  RELEASE_STATUS_LABELS,
  isValidReleaseStatus,
  normalizeReleaseStatus,
}
