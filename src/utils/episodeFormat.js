export function getEpisodeDisplayTitle(episode) {
  if (!episode) {
    return 'Просмотр'
  }

  const customTitle = episode.title && String(episode.title).trim()
  if (customTitle) {
    return customTitle
  }

  if (episode.number != null && episode.number !== '') {
    return `Серия ${episode.number}`
  }

  return 'Просмотр'
}
