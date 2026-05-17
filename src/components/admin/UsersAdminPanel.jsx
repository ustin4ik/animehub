import { useEffect, useState } from 'react'
import './adminTools.css'
import { deleteUser, getAdminUsers, resetUserWatchProgress, updateUserRole } from '../../api/adminApi'
import AdminAlerts from './AdminAlerts'

const PRESENCE_REFRESH_MS = 12000

function UsersAdminPanel() {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [users, setUsers] = useState([])
  const [userSearch, setUserSearch] = useState('')
  const [isRefreshing, setIsRefreshing] = useState(false)

  function showError(message) {
    setError(message)
    setSuccess('')
  }

  function showSuccess(message) {
    setSuccess(message)
    setError('')
  }

  async function loadUsers() {
    setIsRefreshing(true)
    try {
      setUsers(await getAdminUsers())
    } finally {
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadUsers().catch((loadError) => {
      showError(loadError.message || 'Ошибка загрузки пользователей')
    })

    const timer = setInterval(() => {
      loadUsers().catch(() => {})
    }, PRESENCE_REFRESH_MS)

    return () => clearInterval(timer)
  }, [])

  function handleObserveRoom(presence) {
    if (!presence?.roomId || !presence?.animeId) {
      return
    }
    window.location.href = `/catalog/${presence.animeId}?room=${presence.roomId}`
  }

  async function handleRoleChange(userId, role) {
    try {
      await updateUserRole(userId, role)
      showSuccess('Роль обновлена')
      await loadUsers()
    } catch (roleError) {
      showError(roleError.message || 'Не удалось сменить роль')
    }
  }

  async function handleResetProgress(userId, login) {
    if (
      !window.confirm(
        `Сбросить прогресс просмотра у «${login}»? Тир-лист останется, но добавлять можно будет только после повторного просмотра.`,
      )
    ) {
      return
    }

    try {
      await resetUserWatchProgress(userId)
      showSuccess('Прогресс просмотра сброшен')
    } catch (resetError) {
      showError(resetError.message || 'Не удалось сбросить прогресс')
    }
  }

  async function handleDeleteUser(userId) {
    if (!window.confirm('Удалить пользователя?')) {
      return
    }
    try {
      await deleteUser(userId)
      showSuccess('Пользователь удалён')
      await loadUsers()
    } catch (deleteError) {
      showError(deleteError.message || 'Не удалось удалить')
    }
  }

  const filteredUsers = users.filter((user) => {
    const q = userSearch.trim().toLowerCase()
    if (!q) {
      return true
    }
    return (
      user.login?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="admin-embedded-block">
      <h2 className="admin-block-title">Управление пользователями</h2>
      <article className="admin-panel">
        <AdminAlerts error={error} success={success} />
        <div className="admin-toolbar">
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => loadUsers().catch((e) => showError(e.message))}
            disabled={isRefreshing}
          >
            {isRefreshing ? 'Обновление…' : 'Обновить список'}
          </button>
          <label className="admin-search-inline">
            Поиск
            <input
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Логин или почта"
            />
          </label>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Логин</th>
                <th>Почта</th>
                <th>Роль</th>
                <th>Комната</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const presence = user.watchPresence
                const isInRoomNow = Boolean(presence?.online && presence?.roomId)
                const canObserve = isInRoomNow

                return (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>
                    <a href={`/user/${user.id}`}>{user.login}</a>
                    {isInRoomNow ? (
                      <span className="admin-room-badge" title="Сейчас в комнате совместного просмотра">
                        ●
                      </span>
                    ) : null}
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <select
                      className="admin-inline-select"
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value)}
                      disabled={user.role === 'admin'}
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>
                    {isInRoomNow ? (
                      <span className="admin-room-status">В эфире · комната #{presence.roomId}</span>
                    ) : (
                      <span className="admin-room-status-muted">—</span>
                    )}
                    {canObserve && user.role !== 'admin' ? (
                      <button
                        type="button"
                        className="admin-btn admin-btn-observe"
                        onClick={() => handleObserveRoom(presence)}
                      >
                        Наблюдать
                      </button>
                    ) : null}
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <a className="admin-btn admin-btn-secondary" href={`/user/${user.id}`}>
                        Профиль
                      </a>
                      {user.role !== 'admin' ? (
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => handleResetProgress(user.id, user.login)}
                        >
                          Сброс прогресса
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger"
                        onClick={() => handleDeleteUser(user.id)}
                      >
                        Удалить
                      </button>
                    </div>
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  )
}

export default UsersAdminPanel
