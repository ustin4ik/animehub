import { useEffect, useRef, useState } from 'react'
import './FriendsPage.css'
import { getToken } from '../../api/tokenStorage'
import { searchUsers, getCurrentUserProfile } from '../../api/userApi'
import {
  getFriends,
  getPendingRequests,
  getSentRequests,
  sendFriendRequest,
  respondToFriendRequest,
} from '../../api/friendApi'
import { getChatMessages } from '../../api/chatApi'
import {
  connectChatSocket,
  joinFriendChat,
  sendChatMessage,
} from '../../api/chatSocket'
import { useIsAdmin } from '../../hooks/useIsAdmin'
import { dismissNotificationsByTypes } from '../../services/notificationCenter'
import WatchRoomsAdminPanel from '../admin/WatchRoomsAdminPanel'
import UsersAdminPanel from '../admin/UsersAdminPanel'
import ReviewsAdminPanel from '../admin/ReviewsAdminPanel'
import SupportAdminPanel from '../admin/SupportAdminPanel'

function mapMessage(message, currentUserId) {
  return {
    id: message.id,
    text: message.text,
    fromMe: message.senderId === currentUserId,
    createdAt: message.createdAt,
  }
}

function getDialogUserId(message, currentUserId) {
  return message.senderId === currentUserId ? message.receiverId : message.senderId
}

function FriendsPage() {
  const { isAdminUser, checked: adminChecked } = useIsAdmin()
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [friends, setFriends] = useState([])
  const [pendingRequests, setPendingRequests] = useState([])
  const [sentRequests, setSentRequests] = useState([])
  const [selectedFriendId, setSelectedFriendId] = useState(null)
  const [messageText, setMessageText] = useState('')
  const [messages, setMessages] = useState({})
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [currentUserId, setCurrentUserId] = useState(null)
  const chatEndRef = useRef(null)
  const currentUserIdRef = useRef(null)

  useEffect(() => {
    currentUserIdRef.current = currentUserId
  }, [currentUserId])

  async function loadFriendData() {
    setIsLoading(true)
    setError('')

    try {
      const [me, friendsList, incoming] = await Promise.all([
        getCurrentUserProfile(),
        getFriends(),
        getPendingRequests(),
      ])

      let outgoing = []
      try {
        outgoing = await getSentRequests()
      } catch {
        outgoing = []
      }

      setCurrentUserId(me.id)
      setFriends(friendsList)
      setPendingRequests(incoming)
      setSentRequests(outgoing)

      if (friendsList.length > 0 && !selectedFriendId) {
        setSelectedFriendId(friendsList[0].id)
      }
    } catch (loadError) {
      setError(loadError.message || 'Не удалось загрузить друзей')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!getToken()) {
      window.location.href = '/login'
      return undefined
    }

    dismissNotificationsByTypes(['friend_accepted', 'friend_declined'])

    loadFriendData()

    const socket = connectChatSocket()

    function onNewMessage(message) {
      const userId = currentUserIdRef.current
      if (!userId) {
        return
      }

      const dialogUserId = getDialogUserId(message, userId)
      const mapped = mapMessage(message, userId)

      setMessages((prev) => {
        const list = prev[dialogUserId] || []
        if (list.some((item) => item.id === mapped.id)) {
          return prev
        }
        return {
          ...prev,
          [dialogUserId]: [...list, mapped],
        }
      })
    }

    socket.on('chat:newMessage', onNewMessage)

    return () => {
      socket.off('chat:newMessage', onNewMessage)
    }
  }, [])

  useEffect(() => {
    const trimmed = query.trim()

    if (trimmed.length < 2) {
      setSearchResults([])
      return undefined
    }

    const timer = setTimeout(async () => {
      try {
        const users = await searchUsers(trimmed)
        setSearchResults(
          users.filter((item) => item.id !== currentUserId && item.role !== 'admin'),
        )
      } catch (searchError) {
        setSearchResults([])
        setError(searchError.message || 'Ошибка поиска')
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [query, currentUserId])

  useEffect(() => {
    if (!selectedFriendId || !currentUserId) {
      return undefined
    }

    let cancelled = false

    async function openChat() {
      setIsChatLoading(true)

      try {
        await joinFriendChat(selectedFriendId)
        const history = await getChatMessages(selectedFriendId)

        if (cancelled) {
          return
        }

        setMessages((prev) => ({
          ...prev,
          [selectedFriendId]: history.map((item) => mapMessage(item, currentUserId)),
        }))
      } catch (chatError) {
        if (!cancelled) {
          setError(chatError.message || 'Не удалось загрузить чат')
        }
      } finally {
        if (!cancelled) {
          setIsChatLoading(false)
        }
      }
    }

    openChat()

    return () => {
      cancelled = true
    }
  }, [selectedFriendId, currentUserId])

  const friendIds = new Set(friends.map((item) => item.id))
  const incomingIds = new Set(pendingRequests.map((item) => item.user?.id))
  const outgoingIds = new Set(sentRequests.map((item) => item.friend?.id))

  const selectedFriend = friends.find((item) => item.id === selectedFriendId) || null
  const chatMessages = selectedFriendId ? messages[selectedFriendId] || [] : []

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, selectedFriendId, isChatLoading])

  function getCandidateStatus(candidate) {
    if (candidate.role === 'admin') {
      return 'admin'
    }

    const candidateId = candidate.id

    if (friendIds.has(candidateId)) {
      return 'friend'
    }
    if (incomingIds.has(candidateId)) {
      return 'incoming'
    }
    if (outgoingIds.has(candidateId)) {
      return 'sent'
    }
    return 'none'
  }

  async function handleSendRequest(friendId) {
    setError('')
    setInfo('')

    try {
      await sendFriendRequest(friendId)
      setInfo('Заявка отправлена')
      await loadFriendData()
    } catch (requestError) {
      setError(requestError.message || 'Не удалось отправить заявку')
    }
  }

  async function handleRespond(requestId, status) {
    setError('')
    setInfo('')

    try {
      await respondToFriendRequest(requestId, status)
      setInfo(status === 'accepted' ? 'Заявка принята' : 'Заявка отклонена')
      await loadFriendData()
    } catch (requestError) {
      setError(requestError.message || 'Не удалось обработать заявку')
    }
  }

  async function handleSendMessage(event) {
    event.preventDefault()
    const trimmed = messageText.trim()
    if (!trimmed || !selectedFriendId) {
      return
    }

    setError('')

    try {
      await sendChatMessage(selectedFriendId, trimmed)
      setMessageText('')
    } catch (sendError) {
      setError(sendError.message || 'Не удалось отправить сообщение')
    }
  }

  if (!adminChecked) {
    return (
      <section className="friends-page content-wrap">
        <p className="friends-empty-hint">Загрузка...</p>
      </section>
    )
  }

  if (isAdminUser) {
    return (
      <section className="friends-page content-wrap">
        <h1 className="friends-admin-title">Модерация</h1>
        <WatchRoomsAdminPanel />
        <UsersAdminPanel />
        <ReviewsAdminPanel />
        <SupportAdminPanel />
      </section>
    )
  }

  return (
    <section className="friends-page content-wrap">
      {error ? <p className="friends-alert friends-alert-error">{error}</p> : null}
      {info ? <p className="friends-alert friends-alert-info">{info}</p> : null}

      {pendingRequests.length > 0 ? (
        <article className="friends-panel friends-pending-panel">
          <h2>Входящие заявки</h2>
          <div className="friends-pending-list">
            {pendingRequests.map((request) => (
              <div className="friends-pending-item" key={request.id}>
                <div>
                  <a className="friends-user-link" href={`/user/${request.user?.id}`}>
                    <strong>{request.user?.login || 'Пользователь'}</strong>
                  </a>
                  <p>Хочет добавить вас в друзья</p>
                </div>
                <div className="friends-pending-actions">
                  <button type="button" onClick={() => handleRespond(request.id, 'accepted')}>
                    Принять
                  </button>
                  <button
                    type="button"
                    className="friends-btn-decline"
                    onClick={() => handleRespond(request.id, 'declined')}
                  >
                    Отклонить
                  </button>
                </div>
              </div>
            ))}
          </div>
        </article>
      ) : null}

      <div className="friends-layout">
        <article className="friends-panel">
          <h1>Поиск друзей</h1>
          <input
            className="friends-search"
            type="text"
            placeholder="Введите ник (минимум 2 символа)"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <div className="friends-candidates-list">
            {query.trim().length < 2 ? (
              <p className="friends-empty-hint">Введите ник для поиска пользователей</p>
            ) : null}
            {query.trim().length >= 2 && searchResults.length === 0 ? (
              <p className="friends-empty-hint">Никого не найдено</p>
            ) : null}
            {searchResults.map((candidate) => {
              const status = getCandidateStatus(candidate)

              return (
                <div className="friends-candidate-item" key={candidate.id}>
                  <div>
                    <a className="friends-user-link" href={`/user/${candidate.id}`}>
                      <strong>{candidate.login}</strong>
                    </a>
                    <p>{candidate.profile?.statusText || 'Профиль'}</p>
                  </div>
                  {status === 'admin' ? (
                    <span className="friends-status-label">Администратор</span>
                  ) : null}
                  {status === 'friend' ? (
                    <span className="friends-status-label">Уже в друзьях</span>
                  ) : null}
                  {status === 'sent' ? (
                    <span className="friends-status-label">Заявка отправлена</span>
                  ) : null}
                  {status === 'incoming' ? (
                    <span className="friends-status-label">Ответьте на заявку выше</span>
                  ) : null}
                  {status === 'none' ? (
                    <button type="button" onClick={() => handleSendRequest(candidate.id)}>
                      Отправить заявку
                    </button>
                  ) : null}
                </div>
              )
            })}
          </div>
        </article>

        <article className="friends-panel">
          <h2>Мои друзья</h2>
          {isLoading ? <p className="friends-empty-hint">Загрузка…</p> : null}
          {!isLoading && friends.length === 0 ? (
            <p className="friends-empty-hint">Пока нет друзей. Отправьте заявку из поиска.</p>
          ) : null}
          <div className="friends-list">
            {friends.map((friend) => (
              <div
                key={friend.id}
                className={`friend-item ${friend.id === selectedFriendId ? 'active' : ''}`}
              >
                <a className="friends-user-link" href={`/user/${friend.id}`}>
                  <strong>{friend.login}</strong>
                </a>
                <span>{friend.profile?.statusText || 'В друзьях'}</span>
                <button type="button" onClick={() => setSelectedFriendId(friend.id)}>
                  Чат
                </button>
              </div>
            ))}
          </div>
        </article>
      </div>

      <article className="chat-panel">
        <div className="chat-header">
          <h2>Чат</h2>
          <span>{selectedFriend ? `Диалог с ${selectedFriend.login}` : 'Выберите друга'}</span>
        </div>

        <div className="chat-messages">
          {isChatLoading ? <p className="friends-empty-hint">Загрузка сообщений…</p> : null}
          {!isChatLoading && selectedFriend && chatMessages.length === 0 ? (
            <p className="friends-empty-hint">Напишите первое сообщение</p>
          ) : null}
          {chatMessages.map((message) => (
            <div className={`chat-bubble ${message.fromMe ? 'me' : 'friend'}`} key={message.id}>
              {message.text}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        <form className="chat-form" onSubmit={handleSendMessage}>
          <input
            type="text"
            placeholder="Введите сообщение"
            value={messageText}
            onChange={(event) => setMessageText(event.target.value)}
            disabled={!selectedFriend || isChatLoading}
          />
          <button type="submit" disabled={!selectedFriend || isChatLoading}>
            Отправить
          </button>
        </form>
      </article>
    </section>
  )
}

export default FriendsPage

