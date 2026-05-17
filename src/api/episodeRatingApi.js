import { request } from './http'

export function rateEpisode(episodeId, rating) {
  return request(`/episodes/${episodeId}/rate`, {
    method: 'POST',
    body: { rating },
  })
}

export function clearEpisodeRating(episodeId) {
  return request(`/episodes/${episodeId}/rate`, {
    method: 'DELETE',
  })
}

export function getMyEpisodeRating(episodeId) {
  return request(`/episodes/${episodeId}/my-rating`)
}

export function getEpisodeAverageRating(episodeId) {
  return request(`/episodes/${episodeId}/rating`)
}
