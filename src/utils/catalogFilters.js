export function getAnimeGenreNames(anime) {
  const genres = anime.Genres || anime.genres || []
  if (!Array.isArray(genres)) {
    return []
  }
  return genres.map((genre) => genre.name).filter(Boolean)
}

export function matchesGenreFilter(item, selectedGenre, allGenresLabel) {
  if (!selectedGenre || selectedGenre === allGenresLabel) {
    return true
  }

  const target = selectedGenre.toLowerCase()
  const names = item.genreNames || []

  if (names.length > 0) {
    return names.some((name) => name.toLowerCase() === target)
  }

  return item.genre
    .toLowerCase()
    .split(',')
    .map((part) => part.trim())
    .some((part) => part === target)
}

export function matchesMoodFilter(item, selectedMood) {
  if (!selectedMood) {
    return true
  }
  return Array.isArray(item.moodTags) && item.moodTags.includes(selectedMood)
}

export function filterCatalogCards(cards, { selectedGenre, selectedMood, allGenresLabel }) {
  return cards.filter(
    (item) =>
      matchesGenreFilter(item, selectedGenre, allGenresLabel) &&
      matchesMoodFilter(item, selectedMood),
  )
}
