import { request } from './http'

export function getUnreadNotifications() {
  return request('/notifications')
}

export function markAllNotificationsRead() {
  return request('/notifications/read-all', {
    method: 'PATCH',
  })
}

export function markNotificationRead(notificationId) {
  return request(`/notifications/${notificationId}/read`, {
    method: 'PATCH',
  })
}

export function markFriendResponseNotificationsRead() {
  return request('/notifications/friend-responses/read', {
    method: 'PATCH',
  })
}
