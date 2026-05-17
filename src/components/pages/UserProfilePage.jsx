import { useEffect, useState } from 'react'
import './ProfilePage.css'
import { getToken } from '../../api/tokenStorage'
import { getUserProfile } from '../../api/userApi'
import { sendFriendRequest } from '../../api/friendApi'
import { useIsAdmin } from '../../hooks/useIsAdmin'
import { resolveMediaUrl } from '../../config/env'
import ProfileMountedCardsView from '../profile/ProfileMountedCardsView'
import ProfileViewSections from '../profile/ProfileViewSections'
import ProfileStatsFields from '../profile/ProfileStatsFields'

function formatDate(value) {
  if (!value) {
    return '—'
  }
  return new Date(value).toLocaleDateString('ru-RU')
}

function UserProfilePage({ userId }) {
  const { isAdminUser: viewerIsAdmin } = useIsAdmin()
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionInfo, setActionInfo] = useState('')
  const [actionError, setActionError] = useState('')
  const [isSendingRequest, setIsSendingRequest] = useState(false)

  async function loadUserProfile() {
    setIsLoading(true)
    setLoadError('')

    try {
      const data = await getUserProfile(userId)

      if (data.isOwnProfile) {
        window.location.href = '/profile'
        return
      }

      setUser(data)
    } catch (error) {
      setUser(null)
      setLoadError(error.message || 'Не удалось загрузить профиль')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!userId) {
      setLoadError('Некорректная ссылка на профиль')
      setIsLoading(false)
      return
    }

    loadUserProfile()
  }, [userId])

  async function handleSendFriendRequest() {
    if (!user?.id) {
      return
    }

    setActionError('')
    setActionInfo('')
    setIsSendingRequest(true)

    try {
      await sendFriendRequest(user.id)
      setActionInfo('Заявка в друзья отправлена')
      await loadUserProfile()
    } catch (error) {
      setActionError(error.message || 'Не удалось отправить заявку')
    } finally {
      setIsSendingRequest(false)
    }
  }

  const isLoggedIn = Boolean(getToken())
  const status = user?.friendshipStatus
  const isTargetAdmin = user?.role === 'admin'
  const profileCards = user?.mountedProfileCards ?? user?.cards ?? []
  const avatarUrl = user?.profile?.avatarUrl ? resolveMediaUrl(user.profile.avatarUrl) : null
  const backHref = '/friends'
  const adminInfo =
    viewerIsAdmin && user?.email
      ? {
          email: user.email,
          role: user.role,
          createdAtLabel: formatDate(user.createdAt),
        }
      : null

  return (
    <section className="profile-page content-wrap">
      <div className="profile-card profile-card-canvas">
        {!isTargetAdmin ? <ProfileMountedCardsView cards={profileCards} /> : null}

        <div className="profile-canvas-content">
          <a href={backHref} className="user-profile-back">
            {viewerIsAdmin ? 'Назад к модерации' : 'Назад'}
          </a>

          {isLoading ? <p className="profile-hint">Загрузка профиля…</p> : null}
          {loadError ? <p className="profile-error">{loadError}</p> : null}

          {!isLoading && !loadError && user ? (
            <>
              <div className="profile-avatar" aria-hidden={!avatarUrl}>
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="profile-avatar-image" />
                ) : null}
                {!avatarUrl ? <div className="avatar-head" /> : null}
                {!avatarUrl ? <div className="avatar-body" /> : null}
              </div>

              <p className="profile-name">{user.login}</p>

              <ProfileStatsFields
                login={user.login}
                statusText={user.profile?.statusText}
                stats={user.stats}
                adminInfo={adminInfo}
                title="Профиль пользователя"
              />

              {actionError ? <p className="profile-error">{actionError}</p> : null}
              {actionInfo ? <p className="profile-hint">{actionInfo}</p> : null}

              <div className="user-profile-actions">
                {!isLoggedIn ? (
                  <p className="profile-hint">
                    <a href="/login">Войдите</a>, чтобы добавить в друзья или написать в чат.
                  </p>
                ) : null}

                {isTargetAdmin ? (
                  <span className="user-profile-status-label">Администратор — друзья недоступны</span>
                ) : null}

                {isLoggedIn && status === 'unavailable' ? (
                  <span className="user-profile-status-label">Добавление в друзья недоступно</span>
                ) : null}

                {isLoggedIn && status === 'none' ? (
                  <button
                    type="button"
                    className="profile-button"
                    onClick={handleSendFriendRequest}
                    disabled={isSendingRequest}
                  >
                    {isSendingRequest ? 'Отправка…' : 'Добавить в друзья'}
                  </button>
                ) : null}

                {isLoggedIn && status === 'pending_sent' ? (
                  <span className="user-profile-status-label">Заявка отправлена</span>
                ) : null}

                {isLoggedIn && status === 'pending_received' ? (
                  <a href="/friends" className="profile-button">
                    Ответить на заявку
                  </a>
                ) : null}

                {isLoggedIn && status === 'friend' ? (
                  <a href="/friends" className="profile-button">
                    Написать в чат
                  </a>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {!isLoading && !loadError && user && !isTargetAdmin ? (
        <ProfileViewSections userId={user.id} friends={user.friends} />
      ) : null}
    </section>
  )
}

export default UserProfilePage
