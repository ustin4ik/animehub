import { request } from './http'

export function getFriends() {
  return request('/friends/list')
}

export function getPendingRequests() {
  return request('/friends/pending')
}

export function getSentRequests() {
  return request('/friends/sent')
}

export function sendFriendRequest(friendId) {
  return request('/friends/request', {
    method: 'POST',
    body: { friendId },
  })
}

export function respondToFriendRequest(requestId, status) {
  return request(`/friends/request/${requestId}`, {
    method: 'PUT',
    body: { status },
  })
}

export function removeFriend(friendId) {
  return request(`/friends/${friendId}`, {
    method: 'DELETE',
  })
}
