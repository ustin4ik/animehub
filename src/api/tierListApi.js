import { request } from './http'

export function getMyTierList() {
  return request('/tierlist')
}

export function getUserTierList(userId) {
  return request(`/tierlist/user/${userId}`)
}

export function addToTierList(animeId, tier) {
  return request('/tierlist/entries', {
    method: 'POST',
    body: { animeId, tier },
  })
}

export function updateTierEntry(animeId, tier) {
  return request(`/tierlist/entries/${animeId}/tier`, {
    method: 'PUT',
    body: { tier },
  })
}

export function reorderTierEntries(tier, animeIds) {
  return request('/tierlist/entries/reorder', {
    method: 'PUT',
    body: { tier, animeIds },
  })
}

export function removeFromTierList(animeId) {
  return request(`/tierlist/entries/${animeId}`, {
    method: 'DELETE',
  })
}

export function updateTierListSettings(payload) {
  return request('/tierlist/settings', {
    method: 'PUT',
    body: payload,
  })
}
