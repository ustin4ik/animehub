import { request } from './http'

export function createSupportMessage(subject, message) {
  return request('/support', {
    method: 'POST',
    body: { subject, message },
  })
}

export function getMySupportMessages() {
  return request('/support/me')
}

export function getAllSupportMessages() {
  return request('/support')
}

export function replyToSupportMessage(id, reply) {
  return request(`/support/${id}/reply`, { method: 'POST', body: { reply } })
}

export function deleteSupportMessage(id) {
  return request(`/support/${id}`, { method: 'DELETE' })
}
