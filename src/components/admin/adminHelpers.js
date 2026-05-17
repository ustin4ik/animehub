import { parseAnimeMoodTags } from '../../constants/moods'
import { normalizeReleaseStatusForForm } from '../../constants/releaseStatus'

export const EMPTY_EPISODE_FORM = {
  number: '',
  title: '',
  videoUrl: '',
  cardTitle: '',
  cardQuote: '',
  cardImageUrl: '',
}

export function buildEpisodeFormFromEpisode(episode) {
  if (!episode) {
    return { ...EMPTY_EPISODE_FORM }
  }

  return {
    number: String(episode.number ?? ''),
    title: episode.title || '',
    videoUrl: episode.videoUrl || '',
    cardTitle: episode.cardTitle || '',
    cardQuote: episode.cardQuote || '',
    cardImageUrl: episode.cardImageUrl || '',
  }
}

export function normalizeEpisodeId(value) {
  const id = Number(value)
  if (!Number.isInteger(id) || id < 1) {
    return null
  }
  return id
}

export function isSameEpisodeId(left, right) {
  const leftId = normalizeEpisodeId(left)
  const rightId = normalizeEpisodeId(right)
  return leftId !== null && leftId === rightId
}

export const EMPTY_ANIME_FORM = {
  title: '',
  description: '',
  releaseYear: '',
  posterUrl: '',
  status: 'ongoing',
  moodTags: [],
  genreIds: [],
}

export function normalizeMoodTags(moodTags) {
  return parseAnimeMoodTags(moodTags)
}

export function toggleMoodTag(moodTags, mood) {
  const list = normalizeMoodTags(moodTags)
  if (list.includes(mood)) {
    return list.filter((item) => item !== mood)
  }
  return [...list, mood]
}

export function getAnimeGenreIds(anime) {
  const genres = anime.Genres || anime.genres || []
  if (!Array.isArray(genres)) {
    return []
  }
  return genres.map((genre) => Number(genre.id)).filter((id) => Number.isFinite(id) && id > 0)
}

export function formatGenres(anime) {
  const genres = anime.Genres || anime.genres || []
  if (!Array.isArray(genres) || genres.length === 0) {
    return '—'
  }
  return genres.map((g) => g.name).join(', ')
}

export function normalizeGenreIds(genreIds) {
  if (!Array.isArray(genreIds)) {
    return []
  }
  return [...new Set(genreIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0))]
}

export function buildAnimeFormFromItem(item) {
  return {
    title: item.title || '',
    description: item.description || '',
    releaseYear: item.releaseYear ? String(item.releaseYear) : '',
    posterUrl: item.posterUrl || '',
    status: normalizeReleaseStatusForForm(item.status),
    moodTags: parseAnimeMoodTags(item.moodTags),
    genreIds: getAnimeGenreIds(item),
  }
}
