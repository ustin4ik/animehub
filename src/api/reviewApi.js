import { request } from './http'

export function createReview(payload) {
  return request('/reviews', {
    method: 'POST',
    body: payload,
  })
}

export function updateReview(reviewId, payload) {
  return request(`/reviews/${reviewId}`, {
    method: 'PUT',
    body: payload,
  })
}

export function deleteReview(reviewId) {
  return request(`/reviews/${reviewId}`, {
    method: 'DELETE',
  })
}
