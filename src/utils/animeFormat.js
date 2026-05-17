import { parseAnimeMoodTags } from '../constants/moods'
import { getAnimeGenreNames } from './catalogFilters'

export function formatAnimeGenres(anime) {
  const genres = anime.Genres || anime.genres || []
  if (Array.isArray(genres) && genres.length > 0) {
    return genres.map((genre) => genre.name).join(', ')
  }
  return 'Жанр не указан'
}

export function formatTitleRating(value) {
  const rating = Number(value)
  if (!Number.isFinite(rating) || rating <= 0) {
    return '—'
  }
  return `★ ${rating}`
}

export function mapCatalogCard(item) {
  const moodTags = parseAnimeMoodTags(item.moodTags)
  const genreNames = getAnimeGenreNames(item)
  const rating = Number(item.rating) || 0

  return {
    id: item.id,
    title: item.title || 'Без названия',
    genre: genreNames.length > 0 ? genreNames.join(', ') : formatAnimeGenres(item),
    genreNames,
    year: item.releaseYear || '—',
    rating,
    ratingLabel: formatTitleRating(rating),
    posterUrl: item.posterUrl || null,
    moodTags,
    moodsLabel: moodTags.length > 0 ? moodTags.join(', ') : '—',
  }
}

function mapReviewItem(review) {
  return {
    id: review.id,
    userId: review.userId,
    rating: review.rating,
    text: review.text || '',
    author: review.User?.login || 'Пользователь',
    createdAt: review.createdAt,
  }
}

export function mapAnimeDetails(item) {
  const episodeCount = Array.isArray(item.Episodes) ? item.Episodes.length : 0
  const episodesLabel = episodeCount > 0 ? `${episodeCount} серий` : 'Серии не добавлены'
  const reviewsCount = Number(item.reviewsCount) || 0
  const averageFromReviews = Number(item.averageRating)
  const storedRating = Number(item.overallRating ?? item.rating) || 0
  const titleRating =
    reviewsCount > 0 && Number.isFinite(averageFromReviews)
      ? Math.round(averageFromReviews * 10) / 10
      : storedRating

  return {
    id: item.id,
    title: item.title || 'Без названия',
    genre: formatAnimeGenres(item),
    year: item.releaseYear || '—',
    rating: titleRating,
    reviewsCount,
    episodes: episodesLabel,
    synopsis: item.description || 'Описание не указано.',
    posterUrl: item.posterUrl || null,
    episodeList: Array.isArray(item.Episodes) ? item.Episodes : [],
    reviews: Array.isArray(item.Reviews) ? item.Reviews.map(mapReviewItem) : [],
  }
}
