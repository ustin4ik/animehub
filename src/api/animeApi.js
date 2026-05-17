import { request } from './http'

function toQuery(params) {
  const searchParams = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value))
    }
  })

  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

export async function getCatalogAnimes(params = {}) {
  return request(`/anime${toQuery(params)}`)
}

export function getCatalogGenres() {
  return request('/anime/genres/list')
}

export function getAnimeById(animeId) {
  return request(`/anime/${animeId}`)
}

export function getAnimeEpisodes(animeId) {
  return request(`/anime/${animeId}/episodes`)
}
