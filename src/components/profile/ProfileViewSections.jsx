import { useState } from 'react'
import ProfileShortcutIcon from '../icons/ProfileShortcutIcon'
import ProfileFriendsSection from './ProfileFriendsSection'
import TierListPanel from '../tierList/TierListPanel'

function ProfileViewSections({ userId, friends }) {
  const [activePanel, setActivePanel] = useState(null)

  function toggleProfileSection(panelId) {
    setActivePanel((current) => (current === panelId ? null : panelId))
  }

  return (
    <div className="profile-card profile-shortcuts-card">
      <h3 className="profile-rating-title">Разделы профиля</h3>
      <div className="profile-shortcuts profile-shortcuts--duo">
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
          <span className="profile-shortcut-desc">Список друзей пользователя</span>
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

      {activePanel === 'friends' ? (
        <ProfileFriendsSection friends={friends} title="Друзья" variant="public" />
      ) : null}

      {activePanel === 'tierlist' ? (
        <div className="profile-section-body">
          <TierListPanel mode="view" userId={userId} />
        </div>
      ) : null}
    </div>
  )
}

export default ProfileViewSections
