import { request } from './http'

export async function getCurrentUserProfile() {
  return request('/users/me')
}

export async function updateCurrentUserProfile(payload) {
  return request('/users/profile', {
    method: 'PUT',
    body: payload,
  })
}

export async function searchUsers(query) {
  const params = new URLSearchParams({ query: String(query || '').trim() })
  return request(`/users/search?${params.toString()}`)
}

export async function getUserProfile(userId) {
  return request(`/users/${userId}`)
}
