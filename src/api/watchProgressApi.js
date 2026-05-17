import { request } from './http'

export function getEpisodeWatchProgress(episodeId) {
  return request(`/watch/progress/${episodeId}`)
}

export function updateEpisodeWatchProgress(payload) {
  return request('/watch/progress', {
    method: 'POST',
    body: payload,
  })
}
