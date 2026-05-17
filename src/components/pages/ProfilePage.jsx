import { useEffect, useRef, useState } from 'react'
import './ProfilePage.css'
import { getToken } from '../../api/tokenStorage'
import { logout } from '../../api/authApi'
import { getCurrentUserProfile, updateCurrentUserProfile } from '../../api/userApi'
import { uploadAvatar } from '../../api/uploadApi'
import {
  AVATAR_FILE_ACCEPT,
  getAvatarFileSizeErrorMessage,
  isAvatarFileWithinLimit,
} from '../../config/uploadLimits'
import { getFriends } from '../../api/friendApi'
import { getMyCards, updateCardProfileLayout, unmountAllProfileCards } from '../../api/cardApi'
import { useIsAdmin } from '../../hooks/useIsAdmin'
import { isAdmin } from '../../utils/auth'
import ProfileShortcutIcon from '../icons/ProfileShortcutIcon'
import TierListPanel from '../tierList/TierListPanel'
import ProfileStatsFields from '../profile/ProfileStatsFields'
import { resolveMediaUrl } from '../../config/env'

const FRIENDS_PREVIEW_LIMIT = 12

function formatDate(value) {
  if (!value) {
    return '—'
  }
  return new Date(value).toLocaleDateString('ru-RU')
}

const CARD_WIDTH = 120
const CARD_HEIGHT = 74
const OUTSIDE_MARGIN = 24
const MIN_CARD_SCALE = 0.5
const MAX_CARD_SCALE = 2

function normalizeCardScale(value) {
  const scale = Number(value)
  if (!Number.isFinite(scale) || scale <= 0) {
    return 1
  }
  return Math.min(MAX_CARD_SCALE, Math.max(MIN_CARD_SCALE, scale))
}

function getCardPixelSize(scale) {
  const safeScale = normalizeCardScale(scale)
  return {
    width: CARD_WIDTH * safeScale,
    height: CARD_HEIGHT * safeScale,
  }
}

function ProfilePage() {
  const { isAdminUser } = useIsAdmin()
  const boardRef = useRef(null)
  const [zCounter, setZCounter] = useState(3)
  const [userCards, setUserCards] = useState([])
  const [dragState, setDragState] = useState(null)
  const [activePanel, setActivePanel] = useState(null)
  const [user, setUser] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isAvatarUploading, setIsAvatarUploading] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saveMessage, setSaveMessage] = useState('')
  const [editForm, setEditForm] = useState({
    avatarUrl: '',
    statusText: '',
  })
  const [friendsList, setFriendsList] = useState([])
  const [selectedCardId, setSelectedCardId] = useState(null)
  const scaleSaveTimerRef = useRef(null)

  useEffect(() => {
    async function loadProfile() {
      if (!getToken()) {
        window.location.href = '/login'
        return
      }

      setIsLoading(true)
      setLoadError('')

      try {
        const data = await getCurrentUserProfile()
        setUser(data)
        setEditForm({
          avatarUrl: data.profile?.avatarUrl || '',
          statusText: data.profile?.statusText || '',
        })

        if (!isAdmin(data)) {
          try {
            const friends = await getFriends()
            setFriendsList(friends)
          } catch {
            setFriendsList([])
          }

          try {
            const cards = await getMyCards()
            setUserCards(Array.isArray(cards) ? cards : [])
          } catch {
            setUserCards([])
          }
        } else {
          setFriendsList([])
          setUserCards([])
        }
      } catch (error) {
        setLoadError(error.message || 'Не удалось загрузить профиль')
      } finally {
        setIsLoading(false)
      }
    }

    loadProfile()
  }, [])

  useEffect(() => {
    if (isAdminUser) {
      return undefined
    }

    function onCardAwarded(event) {
      const card = event.detail
      if (!card?.id) {
        return
      }
      setUserCards((prev) => {
        if (prev.some((item) => item.id === card.id)) {
          return prev
        }
        return [{ ...card, isMountedOnProfile: false }, ...prev]
      })
      setActivePanel('cards')
    }

    window.addEventListener('animehub:card-awarded', onCardAwarded)
    return () => window.removeEventListener('animehub:card-awarded', onCardAwarded)
  }, [isAdminUser])

  useEffect(() => {
    if (isAdminUser) {
      return undefined
    }

    async function reloadCards() {
      try {
        const cards = await getMyCards()
        setUserCards(Array.isArray(cards) ? cards : [])
      } catch {
        // ignore
      }
    }

    function handleCardAwarded() {
      reloadCards()
    }

    window.addEventListener('animehub:card-awarded', handleCardAwarded)
    return () => {
      window.removeEventListener('animehub:card-awarded', handleCardAwarded)
      if (scaleSaveTimerRef.current) {
        window.clearTimeout(scaleSaveTimerRef.current)
      }
    }
  }, [isAdminUser])

  useEffect(() => {
    if (!dragState) {
      return undefined
    }

    function handleMouseMove(event) {
      const board = boardRef.current
      if (!board) {
        return
      }

      const rect = board.getBoundingClientRect()
      const draggedCard = dragState.card
      const cardSize = getCardPixelSize(draggedCard.profileScale)
      const minX = -OUTSIDE_MARGIN
      const maxX = rect.width - cardSize.width + OUTSIDE_MARGIN
      const minY = -OUTSIDE_MARGIN
      const maxY = rect.height - cardSize.height + OUTSIDE_MARGIN

      const nextX = Math.min(
        maxX,
        Math.max(minX, event.clientX - rect.left - dragState.offsetX),
      )
      const nextY = Math.min(
        maxY,
        Math.max(minY, event.clientY - rect.top - dragState.offsetY),
      )

      setUserCards((prev) =>
        prev.map((item) =>
          item.id === dragState.id
            ? { ...item, profileX: nextX, profileY: nextY }
            : item,
        ),
      )
    }

    function handleMouseUp() {
      const activeDrag = dragState
      if (activeDrag) {
        setUserCards((prev) => {
          const dragged = prev.find((item) => item.id === activeDrag.id)
          if (dragged) {
            updateCardProfileLayout(dragged.id, {
              profileX: dragged.profileX,
              profileY: dragged.profileY,
              profileRotation: dragged.profileRotation,
              profileZ: dragged.profileZ,
              profileScale: normalizeCardScale(dragged.profileScale),
              isMountedOnProfile: true,
            }).catch(() => {})
          }
          return prev
        })
      }
      setDragState(null)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [dragState])

  const inventoryCards = userCards.filter((card) => !card.isMountedOnProfile)
  const mountedCards = userCards.filter((card) => card.isMountedOnProfile)
  const selectedMountedCard = mountedCards.find((card) => card.id === selectedCardId) || null

  function toggleProfileSection(sectionId) {
    setActivePanel((prev) => (prev === sectionId ? null : sectionId))
  }

  function scheduleCardScaleSave(cardId, scale) {
    if (scaleSaveTimerRef.current) {
      window.clearTimeout(scaleSaveTimerRef.current)
    }

    scaleSaveTimerRef.current = window.setTimeout(() => {
      updateCardProfileLayout(cardId, {
        profileScale: normalizeCardScale(scale),
        isMountedOnProfile: true,
      }).catch(() => {})
    }, 350)
  }

  function handleCardScaleChange(cardId, nextScale) {
    const safeScale = normalizeCardScale(nextScale)
    setUserCards((prev) =>
      prev.map((item) => (item.id === cardId ? { ...item, profileScale: safeScale } : item)),
    )
    scheduleCardScaleSave(cardId, safeScale)
  }

  async function mountCardOnProfile(card) {
    const board = boardRef.current
    const boardRect = board ? board.getBoundingClientRect() : { width: 600, height: 500 }
    const nextZ = zCounter + 1
    const x = Math.max(12, boardRect.width / 2 - CARD_WIDTH / 2 + (Math.random() * 24 - 12))
    const y = Math.max(12, boardRect.height / 3 + (Math.random() * 24 - 12))
    const rotation = Math.round(Math.random() * 14 - 7)

    try {
      const result = await updateCardProfileLayout(card.id, {
        isMountedOnProfile: true,
        profileX: x,
        profileY: y,
        profileRotation: rotation,
        profileZ: nextZ,
        profileScale: normalizeCardScale(card.profileScale),
      })
      setSelectedCardId(card.id)
      setZCounter(nextZ)
      setUserCards((prev) =>
        prev.map((item) => (item.id === card.id ? result.card : item)),
      )
      setActivePanel('cards')
    } catch (error) {
      setSaveMessage(error.message || 'Не удалось закрепить карточку')
    }
  }

  function startCardDrag(event, id) {
    const board = boardRef.current
    const selected = mountedCards.find((item) => item.id === id)
    if (!board || !selected) {
      return
    }

    event.preventDefault()
    setSelectedCardId(id)
    const rect = board.getBoundingClientRect()
    const offsetX = event.clientX - rect.left - (selected.profileX || 0)
    const offsetY = event.clientY - rect.top - (selected.profileY || 0)
    const nextZ = zCounter + 1

    setZCounter(nextZ)
    setUserCards((prev) =>
      prev.map((item) => (item.id === id ? { ...item, profileZ: nextZ } : item)),
    )
    setDragState({ id, offsetX, offsetY, card: { ...selected, profileZ: nextZ } })
  }

  function handleBoardBackgroundClick(event) {
    if (event.target === boardRef.current) {
      setSelectedCardId(null)
    }
  }

  async function clearMountedCards() {
    try {
      await unmountAllProfileCards()
      setUserCards((prev) =>
        prev.map((item) => ({
          ...item,
          isMountedOnProfile: false,
          profileX: null,
          profileY: null,
          profileRotation: 0,
          profileZ: 1,
          profileScale: 1,
        })),
      )
      setSelectedCardId(null)
    } catch (error) {
      setSaveMessage(error.message || 'Не удалось снять карточки')
    }
  }

  function startEditing() {
    setSaveMessage('')
    setEditForm({
      avatarUrl: user?.profile?.avatarUrl || '',
      statusText: user?.profile?.statusText || '',
    })
    setIsEditing(true)
  }

  function cancelEditing() {
    setIsEditing(false)
    setSaveMessage('')
  }

  async function handleAvatarFile(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    if (!isAvatarFileWithinLimit(file)) {
      setSaveMessage(getAvatarFileSizeErrorMessage())
      event.target.value = ''
      return
    }

    setIsAvatarUploading(true)
    setSaveMessage('')

    try {
      const result = await uploadAvatar(file)
      setEditForm((prev) => ({ ...prev, avatarUrl: result.url }))
      setSaveMessage('Аватар загружен. Нажмите «Сохранить», чтобы применить изменения.')
    } catch (error) {
      setSaveMessage(error.message || 'Не удалось загрузить аватар')
    } finally {
      setIsAvatarUploading(false)
      event.target.value = ''
    }
  }

  async function saveProfile() {
    setIsSaving(true)
    setSaveMessage('')

    try {
      const updatedUser = await updateCurrentUserProfile({
        avatarUrl: editForm.avatarUrl.trim() || null,
        statusText: editForm.statusText.trim() || null,
      })
      setUser((prev) => ({
        ...prev,
        ...updatedUser,
        profile: updatedUser.profile ?? prev?.profile,
        stats: updatedUser.stats ?? prev?.stats,
      }))
      setIsEditing(false)
      setSaveMessage('Профиль сохранён')
    } catch (error) {
      setSaveMessage(error.message || 'Не удалось сохранить')
    } finally {
      setIsSaving(false)
    }
  }

  const profileAvatarUrl = isEditing
    ? editForm.avatarUrl
      ? resolveMediaUrl(editForm.avatarUrl)
      : null
    : user?.profile?.avatarUrl
      ? resolveMediaUrl(user.profile.avatarUrl)
      : null

  return (
    <section className="profile-page content-wrap">
      <div
        className="profile-card profile-card-canvas"
        ref={boardRef}
        onMouseDown={handleBoardBackgroundClick}
      >
        {!isAdminUser && mountedCards.length > 0 ? (
          <div className="profile-cards-layer">
            {mountedCards.map((card) => {
              const cardScale = normalizeCardScale(card.profileScale)
              const cardSize = getCardPixelSize(cardScale)
              const isSelected = selectedCardId === card.id

              return (
                <button
                  type="button"
                  key={card.id}
                  className={`mounted-profile-card${isSelected ? ' is-selected' : ''}`}
                  onMouseDown={(event) => startCardDrag(event, card.id)}
                  style={{
                    width: `${cardSize.width}px`,
                    height: `${cardSize.height}px`,
                    transform: `translate(${card.profileX || 0}px, ${card.profileY || 0}px) rotate(${card.profileRotation || 0}deg)`,
                    zIndex: card.profileZ || 1,
                  }}
                  title={card.title}
                >
                  {card.imageUrl ? (
                    <img src={card.imageUrl} alt="" className="mounted-profile-card-image" />
                  ) : (
                    <strong>{card.title}</strong>
                  )}
                </button>
              )
            })}
          </div>
        ) : null}

        <div className="profile-canvas-content">
        <div className="profile-avatar" aria-hidden={!profileAvatarUrl}>
          {profileAvatarUrl ? (
            <img src={profileAvatarUrl} alt="" className="profile-avatar-image" />
          ) : null}
          {!profileAvatarUrl ? <div className="avatar-head" /> : null}
          {!profileAvatarUrl ? <div className="avatar-body" /> : null}
        </div>
        <p className="profile-name">{user?.login || 'Пользователь'}</p>
        {!isAdminUser && mountedCards.length === 0 ? (
          <p className="profile-canvas-hint">Перетащите карточки из инвентаря в любое место профиля</p>
        ) : null}

        {isLoading ? <p className="profile-hint">Загрузка профиля…</p> : null}
        {loadError ? <p className="profile-error">{loadError}</p> : null}

        {!isEditing && !isAdminUser ? (
          <ProfileStatsFields
            login={user?.login}
            statusText={user?.profile?.statusText}
            stats={user?.stats}
            title="Личные показатели"
          />
        ) : null}

        {isEditing ? (
          <form
            className="profile-edit-form"
            onSubmit={(event) => {
              event.preventDefault()
              saveProfile()
            }}
          >
            <label className="profile-avatar-upload">
              Аватар
              <input
                type="file"
                accept={AVATAR_FILE_ACCEPT}
                onChange={handleAvatarFile}
                disabled={isSaving || isAvatarUploading}
              />
              <span className="profile-avatar-upload-hint">
                JPG, PNG или WebP, до 2 МБ
              </span>
              {isAvatarUploading ? (
                <span className="profile-avatar-upload-status">Загрузка…</span>
              ) : null}
            </label>
            <label>
              Статус
              <input
                type="text"
                value={editForm.statusText}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, statusText: event.target.value }))
                }
                placeholder="Ваш статус"
                disabled={isSaving}
              />
            </label>
          </form>
        ) : null}

        {saveMessage ? <p className="profile-hint">{saveMessage}</p> : null}

        <div className="profile-actions">
          {!isEditing ? (
            <button type="button" className="profile-button" onClick={startEditing}>
              Редактировать
            </button>
          ) : (
            <>
              <button
                type="button"
                className="profile-button"
                onClick={saveProfile}
                disabled={isSaving || isAvatarUploading}
              >
                {isSaving ? 'Сохранение…' : 'Сохранить'}
              </button>
              <button
                type="button"
                className="profile-button profile-button-secondary"
                onClick={cancelEditing}
                disabled={isSaving || isAvatarUploading}
              >
                Отмена
              </button>
            </>
          )}
          <button type="button" className="profile-button profile-button-logout" onClick={logout}>
            Выйти
          </button>
        </div>
        </div>
      </div>

      <div className="profile-card profile-shortcuts-card">
        <h3 className="profile-rating-title">Разделы профиля</h3>
        {isAdminUser ? (
          <div className="profile-shortcuts profile-shortcuts--single">
            <a href="/friends" className="profile-shortcut-tile profile-shortcut-tile--admin">
              <span className="profile-shortcut-icon" aria-hidden="true">
                <ProfileShortcutIcon name="settings" />
              </span>
              <span className="profile-shortcut-label">Модерация</span>
              <span className="profile-shortcut-desc">Комнаты, пользователи, отзывы</span>
            </a>
          </div>
        ) : (
          <>
            <div className="profile-shortcuts profile-shortcuts--trio">
              <button
                type="button"
                className={`profile-shortcut-tile${activePanel === 'cards' ? ' is-open' : ''}`}
                aria-expanded={activePanel === 'cards'}
                onClick={() => toggleProfileSection('cards')}
              >
                <span className="profile-shortcut-icon" aria-hidden="true">
                  <ProfileShortcutIcon name="cards" />
                </span>
                <span className="profile-shortcut-label">Карточки</span>
                <span className="profile-shortcut-desc">Коллекция и оформление профиля</span>
              </button>
              <button
                type="button"
                className={`profile-shortcut-tile${activePanel === 'friends' ? ' is-open' : ''}`}
                aria-expanded={activePanel === 'friends'}
                onClick={() => toggleProfileSection('friends')}
              >
                <span className="profile-shortcut-icon" aria-hidden="true">
                  <ProfileShortcutIcon name="friends" />
                </span>
                <span className="profile-shortcut-label">Друзья</span>
                <span className="profile-shortcut-desc">Список и чат с друзьями</span>
              </button>
              <button
                type="button"
                className={`profile-shortcut-tile${activePanel === 'tierlist' ? ' is-open' : ''}`}
                aria-expanded={activePanel === 'tierlist'}
                onClick={() => toggleProfileSection('tierlist')}
              >
                <span className="profile-shortcut-icon" aria-hidden="true">
                  <ProfileShortcutIcon name="tierlist" />
                </span>
                <span className="profile-shortcut-label">Тир-лист</span>
                <span className="profile-shortcut-desc">Рейтинг просмотренных тайтлов</span>
              </button>
            </div>

            {activePanel === 'cards' ? (
              <div className="profile-section-body">
                <div className="profile-friends-head">
                  <h4 className="profile-section-subtitle">Инвентарь карточек</h4>
                  <span className="profile-friends-link">{inventoryCards.length} шт.</span>
                </div>
                <p className="profile-cards-note">
                  Карточки выдаются за просмотр серий. Нажмите на карточку и разместите её в блоке
                  профиля выше.
                </p>
                {selectedMountedCard ? (
                  <div className="profile-card-scale-control">
                    <label htmlFor="profile-card-scale-range">
                      Размер «{selectedMountedCard.title}»
                    </label>
                    <input
                      id="profile-card-scale-range"
                      type="range"
                      min={Math.round(MIN_CARD_SCALE * 100)}
                      max={Math.round(MAX_CARD_SCALE * 100)}
                      step="5"
                      value={Math.round(normalizeCardScale(selectedMountedCard.profileScale) * 100)}
                      onChange={(event) =>
                        handleCardScaleChange(
                          selectedMountedCard.id,
                          Number(event.target.value) / 100,
                        )
                      }
                    />
                    <span className="profile-card-scale-value">
                      {Math.round(normalizeCardScale(selectedMountedCard.profileScale) * 100)}%
                    </span>
                  </div>
                ) : (
                  <p className="profile-hint">Выберите карточку на профиле, чтобы изменить размер.</p>
                )}
                <div className="profile-cards-inventory">
                  {inventoryCards.length === 0 ? (
                    <p className="profile-hint">Пока нет новых карточек. Смотрите аниме в каталоге.</p>
                  ) : null}
                  {inventoryCards.map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      className="inventory-card"
                      onClick={() => mountCardOnProfile(card)}
                    >
                      {card.imageUrl ? (
                        <img src={card.imageUrl} alt="" className="inventory-card-image" />
                      ) : null}
                      <strong>{card.title}</strong>
                    </button>
                  ))}
                </div>
                <div className="profile-card-actions">
                  <button type="button" className="secondary" onClick={clearMountedCards}>
                    Снять все с профиля
                  </button>
                </div>
              </div>
            ) : null}

                        {activePanel === 'friends' ? (
              <div className="profile-section-body profile-friends-section">
                <div className="profile-friends-head">
                  <div>
                    <h4 className="profile-section-subtitle">Мои друзья</h4>
                    <p className="profile-friends-count">
                      {friendsList.length === 0
                        ? 'Пока никого нет'
                        : `${friendsList.length} ${friendsList.length === 1 ? 'друг' : friendsList.length < 5 ? 'друга' : 'друзей'}`}
                    </p>
                  </div>
                  <div className="profile-friends-actions">
                    <a href="/friends" className="profile-friends-link profile-friends-link-secondary">
                      Все друзья
                    </a>
                    <a href="/friends" className="profile-friends-link">
                      Чат
                    </a>
                  </div>
                </div>

                {friendsList.length === 0 ? (
                  <p className="profile-hint">
                    Найдите пользователей на странице{' '}
                    <a href="/friends" className="profile-friends-inline-link">
                      «Друзья»
                    </a>
                    .
                  </p>
                ) : (
                  <div className="profile-friends-grid">
                    {friendsList.slice(0, FRIENDS_PREVIEW_LIMIT).map((friend) => {
                      const avatarUrl = friend.profile?.avatarUrl
                        ? resolveMediaUrl(friend.profile.avatarUrl)
                        : null

                      return (
                        <a
                          className="profile-friend-chip user-profile-friend-link"
                          href={`/user/${friend.id}`}
                          key={friend.id}
                          title={friend.profile?.statusText || friend.login}
                        >
                          <span className="profile-friend-chip-avatar" aria-hidden="true">
                            {avatarUrl ? (
                              <img src={avatarUrl} alt="" />
                            ) : (
                              <span>{friend.login.slice(0, 1).toUpperCase()}</span>
                            )}
                          </span>
                          <span className="profile-friend-chip-name">{friend.login}</span>
                        </a>
                      )
                    })}
                    {friendsList.length > FRIENDS_PREVIEW_LIMIT ? (
                      <a href="/friends" className="profile-friend-chip profile-friend-chip-more">
                        <span className="profile-friend-chip-avatar" aria-hidden="true">
                          +{friendsList.length - FRIENDS_PREVIEW_LIMIT}
                        </span>
                        <span className="profile-friend-chip-name">Ещё</span>
                      </a>
                    ) : null}
                  </div>
                )}
              </div>
            ) : null}
{activePanel === 'tierlist' ? (
              <div className="profile-section-body">
                <TierListPanel mode="edit" />
              </div>
            ) : null}
          </>
        )}
      </div>

    </section>
  )
}

export default ProfilePage
