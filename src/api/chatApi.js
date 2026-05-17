import { request } from './http'

export function getChatMessages(friendId) {
  return request(`/chat/${friendId}/messages`)
}
