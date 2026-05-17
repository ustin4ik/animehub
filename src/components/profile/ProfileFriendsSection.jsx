import { resolveMediaUrl } from '../../config/env'

const FRIENDS_PREVIEW_LIMIT = 12

function formatFriendsCount(count) {
  if (count === 0) {
    return 'Пока никого нет'
  }
  if (count === 1) {
    return '1 друг'
  }
  if (count < 5) {
    return `${count} друга`
  }
  return `${count} друзей`
}

function ProfileFriendsSection({ friends, title = 'Друзья', variant = 'public' }) {
  const friendsList = Array.isArray(friends) ? friends : []
  const isOwn = variant === 'own'

  return (
    <div className="profile-section-body profile-friends-section">
      <div className="profile-friends-head">
        <div>
          <h4 className="profile-section-subtitle">{title}</h4>
          <p className="profile-friends-count">{formatFriendsCount(friendsList.length)}</p>
        </div>
        {isOwn ? (
          <div className="profile-friends-actions">
            <a href="/friends" className="profile-friends-link profile-friends-link-secondary">
              Все друзья
            </a>
            <a href="/friends" className="profile-friends-link">
              Чат
            </a>
          </div>
        ) : null}
      </div>

      {friendsList.length === 0 ? (
        <p className="profile-hint">
          {isOwn ? (
            <>
              Найдите пользователей на странице{' '}
              <a href="/friends" className="profile-friends-inline-link">
                «Друзья»
              </a>
              .
            </>
          ) : (
            'У пользователя пока нет друзей.'
          )}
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
            isOwn ? (
              <a href="/friends" className="profile-friend-chip profile-friend-chip-more">
                <span className="profile-friend-chip-avatar" aria-hidden="true">
                  +{friendsList.length - FRIENDS_PREVIEW_LIMIT}
                </span>
                <span className="profile-friend-chip-name">Ещё</span>
              </a>
            ) : (
              <span className="profile-friend-chip profile-friend-chip-more profile-friend-chip-static">
                <span className="profile-friend-chip-avatar" aria-hidden="true">
                  +{friendsList.length - FRIENDS_PREVIEW_LIMIT}
                </span>
                <span className="profile-friend-chip-name">Ещё</span>
              </span>
            )
          ) : null}
        </div>
      )}
    </div>
  )
}

export default ProfileFriendsSection
