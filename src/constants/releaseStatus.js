/** id для API, label — подпись в каталоге */
export const RELEASE_STATUS_FILTERS = [
  { id: 'all', label: 'Все' },
  { id: 'ongoing', label: 'В эфире' },
  { id: 'movie', label: 'Полнометражки' },
  { id: 'announced', label: 'Скоро выйдет' },
  { id: 'released', label: 'Полный выход' },
]

const STATUS_LABELS = {
  ongoing: 'В эфире',
  released: 'Полный выход',
  announced: 'Скоро выйдет',
  movie: 'Полнометражка',
}

export function formatReleaseStatus(status) {
  if (!status) {
    return '—'
  }
  return STATUS_LABELS[status] || status
}

const VALID_STATUS_IDS = RELEASE_STATUS_FILTERS.filter((item) => item.id !== 'all').map(
  (item) => item.id,
)

export function isValidReleaseStatus(status) {
  return VALID_STATUS_IDS.includes(status)
}

export function normalizeReleaseStatusForForm(status) {
  if (status && isValidReleaseStatus(status)) {
    return status
  }
  return 'ongoing'
}
