import { request } from './http'

export function getMyCards() {
  return request('/cards/my')
}

export function getUserCards(userId) {
  return request(`/cards/user/${userId}`)
}

export function updateCardProfileLayout(cardId, payload) {
  return request(`/cards/${cardId}/profile`, {
    method: 'PATCH',
    body: payload,
  })
}

export function unmountAllProfileCards() {
  return request('/cards/profile/unmount-all', {
    method: 'POST',
  })
}
