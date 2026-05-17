function formatStatValue(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }
  return value
}

function formatAverageRating(value) {
  if (value === null || value === undefined) {
    return '—'
  }
  return String(value)
}

function ProfileStatsFields({ login, statusText, stats, adminInfo, title = 'Показатели' }) {
  return (
    <div className="profile-fields">
      <div className="profile-field-row profile-field-title">{title}</div>
      <div className="profile-field-row">
        <span>Никнейм</span>
        <strong>{login || '—'}</strong>
      </div>
      <div className="profile-field-row">
        <span>Статус</span>
        <strong>{statusText || '—'}</strong>
      </div>
      <div className="profile-field-row">
        <span>Всего просмотрено серий</span>
        <strong>{formatStatValue(stats?.episodesWatched)}</strong>
      </div>
      <div className="profile-field-row">
        <span>Всего полностью просмотрено аниме</span>
        <strong>{formatStatValue(stats?.fullyWatchedAnime)}</strong>
      </div>
      <div className="profile-field-row">
        <span>Всего карточек получено</span>
        <strong>{formatStatValue(stats?.cardsReceived)}</strong>
      </div>
      <div className="profile-field-row">
        <span>Всего друзей</span>
        <strong>{formatStatValue(stats?.friendsCount)}</strong>
      </div>
      <div className="profile-field-row">
        <span>Активность</span>
        <strong>{formatStatValue(stats?.activity)}</strong>
      </div>
      <div className="profile-field-row">
        <span>Средний коэффициент проставленных оценок</span>
        <strong>{formatAverageRating(stats?.averageRating)}</strong>
      </div>
      {adminInfo ? (
        <>
          <div className="profile-field-row profile-field-title">Данные администратора</div>
          <div className="profile-field-row">
            <span>Почта</span>
            <strong>{adminInfo.email || '—'}</strong>
          </div>
          <div className="profile-field-row">
            <span>Дата регистрации</span>
            <strong>{adminInfo.createdAtLabel || '—'}</strong>
          </div>
          <div className="profile-field-row">
            <span>Роль</span>
            <strong>{adminInfo.role || '—'}</strong>
          </div>
        </>
      ) : null}
    </div>
  )
}

export default ProfileStatsFields
