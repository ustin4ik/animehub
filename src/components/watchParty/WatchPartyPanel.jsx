import { useEffect, useMemo, useRef, useState } from 'react'
import { getFriends } from '../../api/friendApi'
import { getChatMessages } from '../../api/chatApi'
import {
  connectChatSocket,
  joinFriendChat,
  sendChatMessage,
} from '../../api/chatSocket'
import { getAdminWatchRoomChat } from '../../api/adminApi'
import {
  createWatchRoom,
  getWatchRoom,
  inviteFriendToWatchRoom,
  joinWatchRoom,
  leaveWatchRoom,
} from '../../api/watchApi'
import {
  connectWatchSocket,
  disconnectWatchSocket,
  joinWatchRoomSocket,
  leaveWatchRoomSocket,
} from '../../api/watchSocket'
import { getToken } from '../../api/tokenStorage'
import useWatchPartyVoice from './useWatchPartyVoice'
import './WatchPartyPanel.css'

function mapChatMessage(message, currentUserId) {
  return {
    id: message.id,
    text: message.text,
    fromMe: message.senderId === currentUserId,
    senderId: message.senderId,
    createdAt: message.createdAt,
  }
}

function mapAdminObserveChatMessage(message, room) {
  const senderLogin =
    message.senderId === room?.creator?.id
      ? room.creator.login
      : room?.guest?.login || 'Участник'

  return {
    id: message.id,
    text: message.text,
    fromMe: false,
    senderId: message.senderId,
    senderLabel: senderLogin,
    createdAt: message.createdAt,
  }
}

function getRoomIdFromUrl() {
  const params = new URLSearchParams(window.location.search)
  const roomId = Number(params.get('room'))
  return Number.isFinite(roomId) && roomId > 0 ? roomId : null
}

function clearRoomFromUrl() {
  const params = new URLSearchParams(window.location.search)
  params.delete('room')
  const query = params.toString()
  const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname
  window.history.replaceState({}, '', nextUrl)
}

function WatchPartyPanel({
  animeId,
  episodeId,
  currentUserId,
  currentUserLogin,
  initialRoomId = null,
  isActive = false,
  adminObserveMode = false,
  onRoomChange,
  onLeaveActionChange,
}) {
  const [isExpanded, setIsExpanded] = useState(Boolean(initialRoomId || isActive))
  const [room, setRoom] = useState(null)
  const [friends, setFriends] = useState([])
  const [friendsQuery, setFriendsQuery] = useState('')
  const [participants, setParticipants] = useState([])
  const [chatMessages, setChatMessages] = useState([])
  const [messageText, setMessageText] = useState('')
  const [partyError, setPartyError] = useState('')
  const [friendsLoadError, setFriendsLoadError] = useState('')
  const [chatLoadError, setChatLoadError] = useState('')
  const [partyInfo, setPartyInfo] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [isChatLoading, setIsChatLoading] = useState(false)
  const chatEndRef = useRef(null)
  const currentUserIdRef = useRef(currentUserId)
  const skipAutoJoinRef = useRef(false)
  const roomActionLockRef = useRef(false)
  const [joinFromLinkFailed, setJoinFromLinkFailed] = useState(false)

  const isLoggedIn = Boolean(getToken())

  useEffect(() => {
    currentUserIdRef.current = currentUserId
  }, [currentUserId])

  useEffect(() => {
    if (typeof onRoomChange === 'function') {
      onRoomChange(room)
    }
  }, [room, onRoomChange])

  const partyFriendId = useMemo(() => {
    if (!room || !currentUserId) {
      return null
    }
    if (room.creator?.id === currentUserId) {
      return room.guest?.id || null
    }
    return room.creator?.id || null
  }, [room, currentUserId])

  const peerUserId = useMemo(() => {
    const onlineIds = participants.map((item) => item.id)
    if (!partyFriendId || !onlineIds.includes(partyFriendId)) {
      return null
    }
    return partyFriendId
  }, [participants, partyFriendId])

  const isInitiator = Boolean(currentUserId && peerUserId && currentUserId < peerUserId)

  const { voiceError, isVoiceActive, remoteAudioRef, startVoice, stopVoice } = useWatchPartyVoice({
    enabled: Boolean(room && peerUserId && !adminObserveMode),
    currentUserId,
    peerUserId,
    isInitiator,
  })

  const displayParticipants = useMemo(() => {
    if (participants.length > 0) {
      return participants
    }

    if (!room) {
      return []
    }

    const fromRoom = []

    if (room.creator?.id) {
      fromRoom.push({
        id: room.creator.id,
        login: room.creator.login,
        offline: true,
      })
    }

    if (room.guest?.id) {
      fromRoom.push({
        id: room.guest.id,
        login: room.guest.login,
        offline: true,
      })
    }

    return fromRoom
  }, [participants, room])

  const roomMembersForAdmin = useMemo(() => {
    if (!adminObserveMode || !room) {
      return []
    }

    const onlineIds = new Set(participants.map((item) => item.id))
    const list = []

    if (room.creator) {
      list.push({
        id: room.creator.id,
        login: room.creator.login,
        online: onlineIds.has(room.creator.id),
      })
    }

    if (room.guest) {
      list.push({
        id: room.guest.id,
        login: room.guest.login,
        online: onlineIds.has(room.guest.id),
      })
    }

    return list
  }, [adminObserveMode, room, participants])

  const filteredFriends = useMemo(() => {
    const query = friendsQuery.trim().toLowerCase()
    const list = friends.filter(
      (friend) => friend.id !== currentUserId && friend.role !== 'admin',
    )

    if (!query) {
      return list
    }

    return list.filter((friend) => friend.login.toLowerCase().includes(query))
  }, [friends, friendsQuery, currentUserId])

  const isCreator =
    Boolean(room?.creator?.id && currentUserId) &&
    Number(room.creator.id) === Number(currentUserId)
  const canInvite = !adminObserveMode && isCreator && !room?.guest
  const roomIdInUrl = getRoomIdFromUrl()
  const isGuestFlow = Boolean(room && !isCreator && !adminObserveMode)
  const showInviteFriends =
    !adminObserveMode &&
    isExpanded &&
    (canInvite || (!room && !joinFromLinkFailed && !isGuestFlow && !roomIdInUrl))

  async function loadFriendsList() {
    try {
      const list = await getFriends()
      const normalized = Array.isArray(list) ? list : []
      setFriends(normalized)
      setFriendsLoadError('')
      return normalized
    } catch (loadError) {
      setFriends([])
      setFriendsLoadError(loadError.message || 'Не удалось загрузить список друзей')
      return []
    }
  }

  function applyRoomToUi(roomData, infoMessage) {
    setIsExpanded(true)
    setRoom(roomData)
    setPartyInfo(
      infoMessage ||
        (adminObserveMode
          ? 'Режим наблюдения: участники не видят вас в списке'
          : 'Комната готова. Пригласите друга из списка ниже.'),
    )
    const nextUrl = `${window.location.pathname}?room=${roomData.id}`
    window.history.replaceState({}, '', nextUrl)
  }

  function getRoomReadyMessage(friendsCount) {
    if (friendsCount <= 0) {
      return 'Комната создана. Чтобы пригласить зрителя, добавьте друзей на странице «Друзья».'
    }
    return 'Комната создана. Пригласите друга из списка ниже.'
  }

  async function attachRoomSocket(roomId) {
    try {
      connectWatchSocket()
      const socketState = await joinWatchRoomSocket(roomId)
      setRoom((prev) => {
        if (!prev || Number(prev.id) !== Number(roomId)) {
          return prev
        }
        return {
          ...prev,
          currentTime: socketState.currentTime ?? prev.currentTime,
          isPlaying: socketState.isPlaying ?? prev.isPlaying,
        }
      })
    } catch (socketError) {
      setPartyInfo((prev) => {
        const base = prev || 'Комната готова.'
        return `${base} Синхронизация видео подключится после соединения с сервером.`
      })
    }
  }

  async function connectToRoom(roomData, options = {}) {
    const { skipHttpJoin = false } = options
    let roomPayload = roomData

    if (!skipHttpJoin) {
      roomPayload = await joinWatchRoom(roomData.id)
    }

    applyRoomToUi(
      roomPayload,
      adminObserveMode
        ? 'Режим наблюдения: участники не видят вас в списке'
        : 'Вы в комнате совместного просмотра',
    )

    attachRoomSocket(roomPayload.id)
  }

  async function ensureRoom() {
    if (adminObserveMode) {
      return null
    }

    if (!isLoggedIn) {
      window.location.href = '/login'
      return null
    }

    if (!episodeId) {
      setPartyError('Сначала выберите серию для просмотра')
      return null
    }

    if (room) {
      attachRoomSocket(room.id)
      return room
    }

    if (roomActionLockRef.current) {
      return null
    }

    roomActionLockRef.current = true
    setIsBusy(true)
    setPartyError('')

    try {
      const existingRoomId = getRoomIdFromUrl()

      if (existingRoomId) {
        const existing = await getWatchRoom(existingRoomId)
        await connectToRoom(existing)
        return existing
      }

      const friendsList = await loadFriendsList().catch(() => [])
      const created = await createWatchRoom({ animeId, episodeId })
      const friendsCount = Array.isArray(friendsList) ? friendsList.length : 0
      applyRoomToUi(created, getRoomReadyMessage(friendsCount))
      attachRoomSocket(created.id)
      return created
    } catch (roomError) {
      setPartyError(roomError.message || 'Не удалось создать комнату')
      return null
    } finally {
      roomActionLockRef.current = false
      setIsBusy(false)
    }
  }

  async function handleOpenPanel() {
    const nextExpanded = !isExpanded
    setIsExpanded(nextExpanded)

    if (!nextExpanded) {
      return
    }

    try {
      if (!adminObserveMode) {
        await loadFriendsList()
      }
    } catch (loadError) {
      if (!room) {
        setPartyError(loadError.message || 'Ошибка загрузки комнаты')
      }
    }
  }

  async function handleCreateNewRoom() {
    if (!episodeId) {
      setPartyError('Сначала выберите серию на вкладке «Просмотр»')
      return
    }

    if (roomActionLockRef.current) {
      return
    }

    skipAutoJoinRef.current = true
    setJoinFromLinkFailed(false)
    clearRoomFromUrl()
    setPartyError('')
    setRoom(null)
    roomActionLockRef.current = true
    setIsBusy(true)

    try {
      const friendsList = await loadFriendsList().catch(() => [])
      const created = await createWatchRoom({ animeId, episodeId })
      const friendsCount = Array.isArray(friendsList) ? friendsList.length : 0
      applyRoomToUi(created, getRoomReadyMessage(friendsCount))
      attachRoomSocket(created.id)
    } catch (createError) {
      setPartyError(createError.message || 'Не удалось создать комнату')
    } finally {
      roomActionLockRef.current = false
      setIsBusy(false)
    }
  }

  function resetRoomState() {
    skipAutoJoinRef.current = true
    setJoinFromLinkFailed(false)
    clearRoomFromUrl()
    setRoom(null)
    setParticipants([])
    setChatMessages([])
    setMessageText('')

    if (typeof onRoomChange === 'function') {
      onRoomChange(null)
    }
  }

  async function handleLeaveRoom() {
    if (!room?.id || isBusy) {
      return
    }

    setIsBusy(true)
    setPartyError('')

    if (isVoiceActive) {
      stopVoice()
    }

    const roomId = room.id
    const wasCreator = isCreator

    try {
      await leaveWatchRoomSocket()
      const result = await leaveWatchRoom(roomId)
      resetRoomState()
      if (wasCreator || result?.closed) {
        setPartyInfo('Комната закрыта')
      } else {
        setPartyInfo('Вы вышли из комнаты')
      }
    } catch (leaveError) {
      setPartyError(leaveError.message || 'Не удалось выйти из комнаты')
    } finally {
      setIsBusy(false)
    }
  }

  const leaveHandlerRef = useRef(handleLeaveRoom)
  leaveHandlerRef.current = handleLeaveRoom

  useEffect(() => {
    if (typeof onLeaveActionChange !== 'function') {
      return undefined
    }

    if (!room?.id || adminObserveMode) {
      onLeaveActionChange(null)
      return undefined
    }

    onLeaveActionChange({
      isCreator,
      isBusy,
      leave: () => leaveHandlerRef.current(),
    })

    return () => {
      onLeaveActionChange(null)
    }
  }, [room?.id, isCreator, isBusy, adminObserveMode, onLeaveActionChange])

  async function handleInviteFriend(friend) {
    if (!room || !canInvite) {
      return
    }

    setIsBusy(true)
    setPartyError('')
    setPartyInfo('')

    try {
      const updated = await inviteFriendToWatchRoom(room.id, friend.id)
      setRoom(updated)
      setPartyInfo(`Приглашён ${friend.login}. Ему отправлено уведомление — можно присоединиться по кнопке «Присоединиться».`)
    } catch (inviteError) {
      setPartyError(inviteError.message || 'Не удалось пригласить друга')
    } finally {
      setIsBusy(false)
    }
  }

  async function handleSendMessage(event) {
    event.preventDefault()

    if (adminObserveMode) {
      return
    }

    const text = messageText.trim()
    if (!text || !partyFriendId) {
      return
    }

    setPartyError('')

    try {
      const saved = await sendChatMessage(partyFriendId, text)
      setChatMessages((prev) => [...prev, mapChatMessage(saved, currentUserId)])
      setMessageText('')
    } catch (sendError) {
      setPartyError(sendError.message || 'Не удалось отправить сообщение')
    }
  }

  function copyRoomLink() {
    if (!room?.link) {
      return
    }
    navigator.clipboard.writeText(room.link).then(() => {
      setPartyInfo('Ссылка скопирована')
    })
  }

  useEffect(() => {
    if (adminObserveMode && (getRoomIdFromUrl() || initialRoomId)) {
      skipAutoJoinRef.current = false
    }
  }, [adminObserveMode, initialRoomId])

  useEffect(() => {
    if (!isLoggedIn) {
      return undefined
    }

    if (!isActive && !adminObserveMode) {
      return undefined
    }

    setIsExpanded(true)
    if (!adminObserveMode) {
      loadFriendsList().catch(() => {})
    }

    const roomIdFromUrl = getRoomIdFromUrl() || (adminObserveMode ? initialRoomId : null)
    if (!roomIdFromUrl || skipAutoJoinRef.current) {
      return undefined
    }

    let cancelled = false

    async function autoJoinFromLink() {
      setIsBusy(true)
      setPartyError('')
      setJoinFromLinkFailed(false)

      try {
        const joined = await joinWatchRoom(roomIdFromUrl)
        if (cancelled) {
          return
        }
        applyRoomToUi(joined, 'Вы присоединились к комнате')
        if (!cancelled) {
          attachRoomSocket(joined.id)
        }
        if (!adminObserveMode) {
          loadFriendsList().catch(() => {})
        }
      } catch (joinError) {
        if (!cancelled) {
          skipAutoJoinRef.current = true
          setJoinFromLinkFailed(true)
          setPartyError(joinError.message || 'Не удалось войти по ссылке')
        }
      } finally {
        if (!cancelled) {
          setIsBusy(false)
        }
      }
    }

    autoJoinFromLink()

    return () => {
      cancelled = true
    }
  }, [animeId, isActive, isLoggedIn, adminObserveMode, initialRoomId])

  useEffect(() => {
    if (!isLoggedIn || !currentUserId) {
      return undefined
    }

    const watchSocket = connectWatchSocket()
    const chatSocket = connectChatSocket()

    function onParticipants(payload) {
      setParticipants(Array.isArray(payload?.users) ? payload.users : [])
    }

    function onWatchPartyChat(payload) {
      if (!adminObserveMode || !room?.id) {
        return
      }
      if (Number(payload?.watchRoomId) !== Number(room.id) || !payload?.message) {
        return
      }
      const mapped = mapAdminObserveChatMessage(payload.message, room)
      setChatMessages((prev) => {
        if (prev.some((item) => item.id === mapped.id)) {
          return prev
        }
        return [...prev, mapped]
      })
    }

    function onRoomClosed(payload) {
      const activeRoomId = room?.id || getRoomIdFromUrl() || initialRoomId
      if (!activeRoomId || Number(payload?.watchRoomId) !== Number(activeRoomId)) {
        return
      }

      if (isVoiceActive) {
        stopVoice()
      }

      resetRoomState()
      setPartyError('')
      setPartyInfo(payload?.message || 'Комната закрыта')
      setJoinFromLinkFailed(!adminObserveMode)
    }

    watchSocket.on('roomParticipants', onParticipants)
    watchSocket.on('watchPartyChat', onWatchPartyChat)
    watchSocket.on('roomClosed', onRoomClosed)

    return () => {
      watchSocket.off('roomParticipants', onParticipants)
      watchSocket.off('watchPartyChat', onWatchPartyChat)
      watchSocket.off('roomClosed', onRoomClosed)
    }
  }, [isLoggedIn, currentUserId, adminObserveMode, room, initialRoomId, isVoiceActive, stopVoice])

  useEffect(() => {
    if (!isLoggedIn || !currentUserId || !partyFriendId) {
      return undefined
    }

    const chatSocket = connectChatSocket()

    function onChatMessage(message) {
      const userId = currentUserIdRef.current
      if (!userId || !partyFriendId) {
        return
      }

      const isPartyMessage =
        (message.senderId === userId && message.receiverId === partyFriendId) ||
        (message.senderId === partyFriendId && message.receiverId === userId)

      if (!isPartyMessage) {
        return
      }

      const mapped = mapChatMessage(message, userId)
      setChatMessages((prev) => {
        if (prev.some((item) => item.id === mapped.id)) {
          return prev
        }
        return [...prev, mapped]
      })
    }

    chatSocket.on('chat:newMessage', onChatMessage)

    return () => {
      chatSocket.off('chat:newMessage', onChatMessage)
    }
  }, [isLoggedIn, currentUserId, partyFriendId])

  useEffect(() => {
    return () => {
      disconnectWatchSocket()
    }
  }, [])

  useEffect(() => {
    if (!isExpanded) {
      setChatMessages([])
      return undefined
    }

    if (adminObserveMode) {
      if (!room?.id) {
        setChatMessages([])
        return undefined
      }

      let cancelled = false

      async function loadAdminChat() {
        setIsChatLoading(true)
        setChatLoadError('')

        try {
          const history = await getAdminWatchRoomChat(room.id)
          if (cancelled) {
            return
          }
          setChatMessages(history.map((item) => mapAdminObserveChatMessage(item, room)))
        } catch (chatError) {
          if (!cancelled) {
            setChatLoadError(chatError.message || 'Не удалось загрузить чат комнаты')
          }
        } finally {
          if (!cancelled) {
            setIsChatLoading(false)
          }
        }
      }

      loadAdminChat()

      return () => {
        cancelled = true
      }
    }

    if (!partyFriendId || !currentUserId) {
      setChatMessages([])
      return undefined
    }

    let cancelled = false

    async function loadChat() {
      setIsChatLoading(true)
      setChatLoadError('')

      try {
        await joinFriendChat(partyFriendId)
        const history = await getChatMessages(partyFriendId)

        if (cancelled) {
          return
        }

        setChatMessages(history.map((item) => mapChatMessage(item, currentUserId)))
      } catch (chatError) {
        if (!cancelled) {
          setChatLoadError(chatError.message || 'Не удалось загрузить чат')
        }
      } finally {
        if (!cancelled) {
          setIsChatLoading(false)
        }
      }
    }

    loadChat()

    return () => {
      cancelled = true
    }
  }, [partyFriendId, currentUserId, isExpanded, adminObserveMode, room])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, isChatLoading])

  function toggleVoice() {
    if (isVoiceActive) {
      stopVoice()
      return
    }
    startVoice()
  }

  if (!isLoggedIn) {
    return (
      <section className="anime-watch-party-section">
        <p className="anime-watch-party-hint">
          <a href="/login">Войдите</a>, чтобы создать комнату совместного просмотра
        </p>
      </section>
    )
  }

  return (
    <section className="anime-watch-party-section">
      <div className="anime-watch-party-head">
        <h3>{adminObserveMode ? 'Наблюдение за комнатой' : 'Совместный просмотр'}</h3>
        <div className="anime-watch-party-head-actions">
          {room ? <span>Комната #{room.id}</span> : null}
          {room ? (
            <button
              type="button"
              className="anime-watch-party-leave-btn"
              onClick={handleLeaveRoom}
              disabled={isBusy}
            >
              {adminObserveMode
                ? 'Завершить наблюдение'
                : isCreator
                  ? 'Закрыть комнату'
                  : 'Выйти из комнаты'}
            </button>
          ) : null}
          <button type="button" className="anime-watch-party-toggle" onClick={handleOpenPanel}>
            {isExpanded ? 'Свернуть панель' : 'Открыть панель'}
          </button>
        </div>
      </div>

      {partyError ? <p className="anime-watch-party-error">{partyError}</p> : null}
      {friendsLoadError ? (
        <p className="anime-watch-party-hint">{friendsLoadError}</p>
      ) : null}
      {joinFromLinkFailed && !room ? (
        <p className="anime-watch-party-hint">
          Комната недоступна. Попросите друга отправить новое приглашение.
        </p>
      ) : null}
      {!room && !joinFromLinkFailed && !episodeId ? (
        <p className="anime-watch-party-hint">Сначала выберите серию на вкладке «Просмотр».</p>
      ) : null}
      {!adminObserveMode && !room && !joinFromLinkFailed && episodeId && !roomIdInUrl ? (
        <button
          type="button"
          className="anime-watch-party-create-btn"
          onClick={handleCreateNewRoom}
          disabled={isBusy}
        >
          {isBusy ? 'Создание…' : 'Создать комнату'}
        </button>
      ) : null}
      {!adminObserveMode && joinFromLinkFailed && episodeId ? (
        <button
          type="button"
          className="anime-watch-party-create-btn"
          onClick={handleCreateNewRoom}
          disabled={isBusy}
        >
          Создать новую комнату
        </button>
      ) : null}
      {adminObserveMode ? (
        <p className="anime-watch-party-hint">
          Вы подключены скрыто: видите видео и переписку участников, но не отображаетесь в их списке.
        </p>
      ) : null}
      {partyInfo ? <p className="anime-watch-party-info">{partyInfo}</p> : null}

      <div className="anime-watch-party-summary">
        <span>
          {adminObserveMode
            ? `Участники комнаты: ${roomMembersForAdmin.filter((item) => item.online).length}/${roomMembersForAdmin.length || 2}`
            : `Участники: ${displayParticipants.length}/2`}
        </span>
        <span>Сообщений: {chatMessages.length}</span>
        <span>
          {adminObserveMode
            ? 'Только просмотр'
            : peerUserId
              ? 'Собеседник в сети'
              : 'Ждём второго участника'}
        </span>
      </div>

      {isExpanded ? (
        <div className="anime-watch-party-grid">
          <div className="anime-watch-party-block">
            <h4>Участники</h4>
            <div className="anime-watch-party-participants">
              {adminObserveMode ? (
                roomMembersForAdmin.length === 0 ? (
                  <p className="anime-watch-party-hint">В комнате пока нет участников</p>
                ) : (
                  roomMembersForAdmin.map((item) => (
                    <div key={item.id} className="anime-watch-party-participant-item">
                      {item.login}
                      {item.online ? ' (в сети)' : ' (не в сети)'}
                    </div>
                  ))
                )
              ) : displayParticipants.length === 0 ? (
                <p className="anime-watch-party-hint">Пока никто не подключился к комнате</p>
              ) : (
                displayParticipants.map((item) => (
                  <div key={item.id} className="anime-watch-party-participant-item">
                    {item.login}
                    {item.id === currentUserId ? ' (вы)' : ''}
                    {item.offline ? ' (подключается…)' : ''}
                  </div>
                ))
              )}
            </div>

            {!adminObserveMode ? (
            <div className="anime-watch-party-voice">
              <h4>Голосовая связь</h4>
              <button
                type="button"
                className={`anime-watch-party-voice-btn${isVoiceActive ? ' is-active' : ''}`}
                onClick={toggleVoice}
                disabled={!peerUserId || isBusy}
              >
                {isVoiceActive ? 'Выключить микрофон' : 'Включить микрофон'}
              </button>
              {!peerUserId ? (
                <p className="anime-watch-party-hint">Микрофон доступен, когда в комнате 2 участника</p>
              ) : null}
              {voiceError ? <p className="anime-watch-party-error">{voiceError}</p> : null}
              <audio ref={remoteAudioRef} autoPlay playsInline className="anime-watch-party-remote-audio" />
            </div>
            ) : null}

            {showInviteFriends ? (
              <>
                <h4>Пригласить друга</h4>
                {!room ? (
                  <p className="anime-watch-party-hint">
                    Создайте комнату кнопкой выше, затем выберите друга из списка.
                  </p>
                ) : null}
                <input
                  type="text"
                  placeholder="Поиск среди друзей"
                  value={friendsQuery}
                  onChange={(event) => setFriendsQuery(event.target.value)}
                />
                <div className="anime-watch-party-friends">
                  {filteredFriends.length === 0 ? (
                    <p className="anime-watch-party-hint">
                      Нет друзей для приглашения. Добавьте друзей на странице «Друзья».
                    </p>
                  ) : (
                    filteredFriends.map((friend) => (
                      <div key={friend.id} className="anime-watch-party-friend-item">
                        <div>
                          <strong>{friend.login}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleInviteFriend(friend)}
                          disabled={isBusy || !canInvite}
                        >
                          Пригласить
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : null}
            {room && !canInvite && room.guest ? (
              <p className="anime-watch-party-hint">
                Приглашён: <strong>{room.guest.login}</strong>. Ожидаем подключения по уведомлению.
              </p>
            ) : null}
            {room && !canInvite && !room.guest && !isCreator ? (
              <p className="anime-watch-party-hint">
                Вы подключены как гость. Приглашать других может только создатель комнаты.
              </p>
            ) : null}

            {!adminObserveMode && room?.link ? (
              <button type="button" className="anime-watch-party-link-btn" onClick={copyRoomLink}>
                Скопировать ссылку на комнату
              </button>
            ) : null}
          </div>

          <div className="anime-watch-party-block">
            <h4>{adminObserveMode ? 'Чат участников' : 'Чат с другом'}</h4>
            {!adminObserveMode && !partyFriendId ? (
              <p className="anime-watch-party-hint">
                Сначала пригласите друга в комнату. Переписка сохраняется в общем чате.
              </p>
            ) : null}
            {adminObserveMode && !room?.guest ? (
              <p className="anime-watch-party-hint">
                Второй участник ещё не присоединился — сообщений пока нет.
              </p>
            ) : null}
            <div className="anime-watch-party-messages">
              {chatLoadError ? <p className="anime-watch-party-hint">{chatLoadError}</p> : null}
              {isChatLoading ? <p className="anime-watch-party-hint">Загрузка сообщений...</p> : null}
              {chatMessages.map((message) => (
                <div
                  key={message.id}
                  className={`anime-watch-party-bubble ${message.fromMe ? 'me' : 'friend'}`}
                >
                  {adminObserveMode && message.senderLabel ? (
                    <strong className="anime-watch-party-sender">{message.senderLabel}: </strong>
                  ) : null}
                  {message.text}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            {!adminObserveMode ? (
              <form className="anime-watch-party-form" onSubmit={handleSendMessage}>
                <input
                  type="text"
                  placeholder={partyFriendId ? 'Напишите сообщение' : 'Сначала пригласите друга'}
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                  disabled={!partyFriendId || isChatLoading}
                />
                <button type="submit" disabled={!partyFriendId || isChatLoading}>
                  Отправить
                </button>
              </form>
            ) : (
              <p className="anime-watch-party-hint">Отправка сообщений в режиме наблюдения недоступна.</p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  )
}

export default WatchPartyPanel
