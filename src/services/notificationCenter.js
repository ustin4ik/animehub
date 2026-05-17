import { connectChatSocket, getChatSocket } from '../api/chatSocket'
import { connectSocketAndWait } from '../api/socketClient'
import {
  getUnreadNotifications,
  markFriendResponseNotificationsRead,
  markNotificationRead,
} from '../api/notificationApi'
import { getToken } from '../api/tokenStorage'

const POLL_INTERVAL_MS = 30000
const ACK_STORAGE_KEY = 'animehub:dismissed-notifications'
const MESSAGE_ACK_STORAGE_KEY = 'animehub:dismissed-notification-messages'
const FRIEND_RESPONSE_TYPES = new Set(['friend_accepted', 'friend_declined'])
const LIVE_FRIEND_RESPONSE_MS = 2 * 60 * 1000

const listeners = new Set()
let knownIds = new Set()
let items = []
let pollTimer = null
let socketBound = false
let isRunning = false
let syncReadTimer = null

function normalizeId(id) {
  if (id === undefined || id === null) {
    return ''
  }
  return String(id)
}

function messageFingerprint(notification) {
  if (!notification?.message) {
    return ''
  }
  return `${notification.type || 'info'}::${notification.message.trim()}`
}

function loadAcknowledgedIds() {
  try {
    const legacyRaw = sessionStorage.getItem('animehub:ack-notifications')
    const raw = localStorage.getItem(ACK_STORAGE_KEY) || legacyRaw
    const parsed = raw ? JSON.parse(raw) : []
    const ids = new Set(Array.isArray(parsed) ? parsed.map(normalizeId).filter(Boolean) : [])
    if (legacyRaw && ids.size > 0) {
      localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify([...ids]))
      sessionStorage.removeItem('animehub:ack-notifications')
    }
    return ids
  } catch {
    return new Set()
  }
}

function loadAcknowledgedMessages() {
  try {
    const raw = localStorage.getItem(MESSAGE_ACK_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed.filter(Boolean) : [])
  } catch {
    return new Set()
  }
}

let acknowledgedIds = loadAcknowledgedIds()
let acknowledgedMessages = loadAcknowledgedMessages()

function persistAcknowledgedIds() {
  localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify([...acknowledgedIds].slice(-500)))
}

function persistAcknowledgedMessages() {
  localStorage.setItem(
    MESSAGE_ACK_STORAGE_KEY,
    JSON.stringify([...acknowledgedMessages].slice(-200)),
  )
}

function refreshAcknowledgedIds() {
  acknowledgedIds = loadAcknowledgedIds()
  acknowledgedMessages = loadAcknowledgedMessages()
}

function acknowledgeId(id) {
  const key = normalizeId(id)
  if (!key) {
    return
  }
  acknowledgedIds.add(key)
  persistAcknowledgedIds()
}

function acknowledgeMessage(notification) {
  const fingerprint = messageFingerprint(notification)
  if (!fingerprint) {
    return
  }
  acknowledgedMessages.add(fingerprint)
  persistAcknowledgedMessages()
}

function acknowledgeNotification(notification) {
  if (!notification) {
    return
  }
  acknowledgeId(notification.id)
  acknowledgeMessage(notification)
}

function isAcknowledged(id) {
  return acknowledgedIds.has(normalizeId(id))
}

function isMessageAcknowledged(notification) {
  const fingerprint = messageFingerprint(notification)
  return fingerprint ? acknowledgedMessages.has(fingerprint) : false
}

function shouldSuppressNotification(notification) {
  if (!notification) {
    return true
  }

  if (isAcknowledged(notification.id) || isMessageAcknowledged(notification)) {
    return true
  }

  if (FRIEND_RESPONSE_TYPES.has(notification.type) && notification.createdAt) {
    const createdAt = new Date(notification.createdAt).getTime()
    if (Number.isFinite(createdAt) && Date.now() - createdAt > LIVE_FRIEND_RESPONSE_MS) {
      return true
    }
  }

  return false
}

function isServerNotificationId(id) {
  return typeof id === 'number' || /^\d+$/.test(String(id))
}

function normalizeItem(notification) {
  if (!notification?.message) {
    return null
  }

  return {
    id: notification.id ?? `local-${Date.now()}-${Math.random()}`,
    type: notification.type || 'info',
    message: notification.message,
    actionUrl: notification.actionUrl ?? null,
    createdAt: notification.createdAt || null,
  }
}

function emitChange() {
  const snapshot = [...items]
  listeners.forEach((listener) => {
    listener(snapshot)
  })
}

function markServerReadQuietly(id) {
  if (!isServerNotificationId(id)) {
    return
  }
  markNotificationRead(id).catch(() => {})
}

function mergeNotification(notification) {
  refreshAcknowledgedIds()

  const item = normalizeItem(notification)
  if (!item) {
    return false
  }

  if (shouldSuppressNotification(item)) {
    acknowledgeNotification(item)
    markServerReadQuietly(item.id)
    return false
  }

  const itemKey = normalizeId(item.id)

  if (knownIds.has(itemKey)) {
    return false
  }

  knownIds.add(itemKey)
  items = [item, ...items].slice(0, 30)
  emitChange()
  return true
}

function scheduleSyncDismissedToServer() {
  if (syncReadTimer) {
    window.clearTimeout(syncReadTimer)
  }

  syncReadTimer = window.setTimeout(() => {
    syncReadTimer = null
    const pending = [...acknowledgedIds].filter(isServerNotificationId)
    pending.forEach((id) => {
      markNotificationRead(id).catch(() => {})
    })
  }, 400)
}

export function subscribeNotifications(listener) {
  listeners.add(listener)
  listener([...items])

  return () => {
    listeners.delete(listener)
  }
}

export function getNotificationItems() {
  return [...items]
}

async function fetchUnreadNotifications() {
  if (!getToken()) {
    return
  }

  refreshAcknowledgedIds()

  try {
    const list = await getUnreadNotifications()
    const fromApi = (Array.isArray(list) ? list : [])
      .map((entry) => normalizeItem(entry))
      .filter(Boolean)

    const apiIdSet = new Set(fromApi.map((entry) => normalizeId(entry.id)))
    let changed = false

    fromApi.forEach((entry) => {
      if (shouldSuppressNotification(entry)) {
        acknowledgeNotification(entry)
        markServerReadQuietly(entry.id)
        return
      }

      if (mergeNotification(entry)) {
        changed = true
      }
    })

    const nextItems = items.filter((item) => {
      if (!isServerNotificationId(item.id)) {
        return true
      }
      if (shouldSuppressNotification(item)) {
        return false
      }
      return apiIdSet.has(normalizeId(item.id))
    })

    if (nextItems.length !== items.length) {
      items = nextItems
      knownIds = new Set(items.map((item) => normalizeId(item.id)))
      changed = true
    }

    if (changed) {
      emitChange()
    }

    scheduleSyncDismissedToServer()
  } catch {
    // сеть не должна ломать UI
  }
}

function bindSocket() {
  if (socketBound) {
    return
  }

  const socket = getChatSocket()

  function onSocketNotification(notification) {
    mergeNotification(notification)
  }

  function onConnect() {
    fetchUnreadNotifications()
  }

  socket.on('notification:new', onSocketNotification)
  socket.on('connect', onConnect)
  socketBound = true
}

export function startNotificationCenter() {
  if (!getToken()) {
    return
  }

  if (!isRunning) {
    isRunning = true
    refreshAcknowledgedIds()
    knownIds = new Set()
    items = []
    bindSocket()
    connectChatSocket()
    fetchUnreadNotifications()
    pollTimer = window.setInterval(fetchUnreadNotifications, POLL_INTERVAL_MS)

    connectSocketAndWait().catch(() => {
      // опрос API подтянет уведомления
    })
  } else {
    connectChatSocket()
    fetchUnreadNotifications()
    connectSocketAndWait().catch(() => {})
  }
}

export function stopNotificationCenter() {
  isRunning = false
  if (pollTimer) {
    window.clearInterval(pollTimer)
    pollTimer = null
  }
  if (syncReadTimer) {
    window.clearTimeout(syncReadTimer)
    syncReadTimer = null
  }
  knownIds = new Set()
  items = []
  emitChange()
}

export function clearNotificationItems() {
  items.forEach((item) => {
    acknowledgeNotification(item)
  })
  knownIds = new Set()
  items = []
  emitChange()
  scheduleSyncDismissedToServer()
  markFriendResponseNotificationsRead().catch(() => {})
}

export async function removeNotificationItem(id) {
  const itemKey = normalizeId(id)
  const item = items.find((entry) => normalizeId(entry.id) === itemKey)

  if (item) {
    acknowledgeNotification(item)
  } else {
    acknowledgeId(itemKey)
  }

  if (isServerNotificationId(id)) {
    try {
      await markNotificationRead(id)
    } catch {
      // остаётся в localStorage, повторно не покажем
    }
  }

  items = items.filter((entry) => normalizeId(entry.id) !== itemKey)
  knownIds.delete(itemKey)
  emitChange()
}

export function pushNotification(notification) {
  mergeNotification(notification)
}

export async function dismissNotificationsByTypes(types) {
  const typeSet = new Set(types)
  const snapshot = [...items]

  for (const item of snapshot) {
    if (typeSet.has(item.type)) {
      await removeNotificationItem(item.id)
    }
  }

  if (typeSet.has('friend_accepted') || typeSet.has('friend_declined')) {
    try {
      await markFriendResponseNotificationsRead()
    } catch {
      // ignore
    }
  }

  try {
    const list = await getUnreadNotifications()
    for (const entry of list) {
      if (typeSet.has(entry.type)) {
        const normalized = normalizeItem(entry)
        if (normalized) {
          acknowledgeNotification(normalized)
          markServerReadQuietly(normalized.id)
        }
      }
    }
  } catch {
    // ignore
  }

  items = items.filter((item) => !typeSet.has(item.type))
  knownIds = new Set(items.map((item) => normalizeId(item.id)))
  emitChange()
}
