import { pushNotification } from '../services/notificationCenter'

/**
 * Показывает уведомление в UI сразу, без перезагрузки страницы.
 */
export function pushLocalNotification(notification) {
  if (!notification?.message) {
    return null
  }

  const payload = {
    id: notification.id ?? `local-${Date.now()}`,
    userId: notification.userId ?? null,
    type: notification.type || 'info',
    message: notification.message,
    actionUrl: notification.actionUrl ?? null,
    isRead: false,
    createdAt: notification.createdAt || new Date().toISOString(),
  }

  pushNotification(payload)
  window.dispatchEvent(new CustomEvent('animehub:notification', { detail: payload }))
  return payload
}
