import { useEffect, useState } from 'react'
import { getToken } from '../api/tokenStorage'
import { markAllNotificationsRead } from '../api/notificationApi'
import {
  clearNotificationItems,
  removeNotificationItem,
  startNotificationCenter,
  subscribeNotifications,
  pushNotification,
} from '../services/notificationCenter'
import './UserNotifications.css'

function UserNotifications() {
  const [items, setItems] = useState([])
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(getToken()))

  useEffect(() => {
    const token = getToken()
    setIsLoggedIn(Boolean(token))

    if (!token) {
      setItems([])
      return undefined
    }

    startNotificationCenter()

    const unsubscribe = subscribeNotifications(setItems)

    function onLocalNotification(event) {
      pushNotification(event.detail)
    }

    window.addEventListener('animehub:notification', onLocalNotification)

    return () => {
      unsubscribe()
      window.removeEventListener('animehub:notification', onLocalNotification)
    }
  }, [])

  async function handleDismissOne(notification) {
    await removeNotificationItem(notification.id)
    setItems((current) => current.filter((item) => item.id !== notification.id))
  }

  async function handleDismissAll() {
    clearNotificationItems()
    setItems([])
    try {
      await markAllNotificationsRead()
    } catch {
      // ignore
    }
  }

  async function handleJoin(notification) {
    if (!notification?.actionUrl) {
      return
    }

    await removeNotificationItem(notification.id)
    window.location.href = notification.actionUrl
  }

  if (!isLoggedIn || items.length === 0) {
    return null
  }

  return (
    <div className="app-notifications" role="region" aria-label="Уведомления">
      {items.map((item) => (
        <article key={item.id} className="app-notification-card">
          <div className="app-notification-card-head">
            <p className="app-notification-message">{item.message}</p>
            <button
              type="button"
              className="app-notification-close"
              aria-label="Закрыть уведомление"
              onClick={() => handleDismissOne(item)}
            >
              ×
            </button>
          </div>
          {item.actionUrl ? (
            <button type="button" className="app-notification-join" onClick={() => handleJoin(item)}>
              {item.type === 'card_awarded'
                ? 'Открыть профиль'
                : item.type === 'friend_accepted' || item.type === 'friend_declined'
                  ? 'Открыть друзей'
                  : 'Присоединиться'}
            </button>
          ) : null}
        </article>
      ))}
      <button type="button" className="app-notification-dismiss" onClick={handleDismissAll}>
        Скрыть все
      </button>
    </div>
  )
}

export default UserNotifications
