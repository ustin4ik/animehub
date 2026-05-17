import { API_BASE_URL } from '../config/env'
import { request } from './http'
import { getToken } from './tokenStorage'
import { uploadPoster, uploadVideo } from './uploadApi'

export function uploadAdminPoster(file) {
  return uploadPoster(file)
}

export function uploadAdminVideo(file) {
  return uploadVideo(file)
}

export function getAdminUsers() {
  return request('/admin/users')
}

export function getAdminWatchRooms() {
  return request('/admin/watch-rooms')
}

export function getAdminWatchRoomChat(roomId) {
  return request(`/admin/watch-rooms/${roomId}/chat`)
}

export function getAdminGenres() {
  return request('/admin/genres')
}

export function getAdminReviews() {
  return request('/admin/reviews')
}

export function getAdminLogs() {
  return request('/admin/logs')
}

export function createAnime(payload) {
  return request('/admin/anime', { method: 'POST', body: payload })
}

export function updateAnime(id, payload) {
  return request(`/admin/anime/${id}`, { method: 'PATCH', body: payload })
}

export function deleteAnime(id) {
  return request(`/admin/anime/${id}`, { method: 'DELETE' })
}

export function createEpisode(animeId, payload) {
  return request(`/admin/anime/${animeId}/episodes`, { method: 'POST', body: payload })
}

export function updateEpisode(id, payload) {
  return request(`/admin/episodes/${id}`, { method: 'PATCH', body: payload })
}

export async function uploadAdminEpisodeCardTemplate(episodeId, file, fields = {}) {
  const formData = new FormData()
  formData.append('file', file)

  if (fields.cardTitle) {
    formData.append('cardTitle', fields.cardTitle)
  }
  if (fields.cardQuote) {
    formData.append('cardQuote', fields.cardQuote)
  }

  const headers = {}
  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(
    `${API_BASE_URL}/admin/episodes/${episodeId}/card-template`,
    {
      method: 'POST',
      headers,
      body: formData,
    },
  )

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    throw new Error(payload?.message || `Request failed with status ${response.status}`)
  }

  return payload
}

export function deleteEpisode(id) {
  return request(`/admin/episodes/${id}`, { method: 'DELETE' })
}

export function resetEpisodeRatings(episodeId) {
  return request(`/admin/episodes/${episodeId}/ratings`, { method: 'DELETE' })
}

export function createGenre(name) {
  return request('/admin/genres', { method: 'POST', body: { name } })
}

export function updateGenre(id, name) {
  return request(`/admin/genres/${id}`, { method: 'PATCH', body: { name } })
}

export function deleteGenre(id) {
  return request(`/admin/genres/${id}`, { method: 'DELETE' })
}

export function assignGenreToAnime(animeId, genreId) {
  return request('/admin/anime-genres', { method: 'POST', body: { animeId, genreId } })
}

export function deleteReview(id) {
  return request(`/admin/reviews/${id}`, { method: 'DELETE' })
}

export function updateUserRole(userId, role) {
  return request(`/admin/users/${userId}/role`, { method: 'PATCH', body: { role } })
}

export function deleteUser(userId) {
  return request(`/admin/users/${userId}`, { method: 'DELETE' })
}

export function resetUserWatchProgress(userId) {
  return request(`/admin/users/${userId}/watch-progress`, { method: 'DELETE' })
}
