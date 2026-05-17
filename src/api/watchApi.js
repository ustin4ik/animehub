import { request } from './http'

export function createWatchRoom(payload) {
  return request('/watch/room', {
    method: 'POST',
    body: payload,
  })
}

export function getWatchRoom(roomId) {
  return request(`/watch/room/${roomId}`)
}

export function inviteFriendToWatchRoom(roomId, friendId) {
  return request(`/watch/room/${roomId}/invite`, {
    method: 'POST',
    body: { friendId },
  })
}

export function joinWatchRoom(roomId) {
  return request(`/watch/room/${roomId}/join`, {
    method: 'POST',
  })
}

export function leaveWatchRoom(roomId) {
  return request(`/watch/room/${roomId}/leave`, {
    method: 'POST',
  })
}
