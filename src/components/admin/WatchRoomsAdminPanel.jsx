import { useEffect, useState } from 'react'
import './adminTools.css'
import { getAdminWatchRooms } from '../../api/adminApi'

const REFRESH_MS = 8000

function WatchRoomsAdminPanel() {
  const [rooms, setRooms] = useState([])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  async function loadRooms() {
    setIsLoading(true)
    try {
      const list = await getAdminWatchRooms()
      setRooms(Array.isArray(list) ? list : [])
      setError('')
    } catch (loadError) {
      setError(loadError.message || 'Не удалось загрузить комнаты')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadRooms()
    const timer = setInterval(() => {
      loadRooms().catch(() => {})
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [])

  function handleObserve(room) {
    if (!room?.animeId || !room?.id) {
      return
    }
    window.location.href = `/catalog/${room.animeId}?room=${room.id}`
  }

  return (
    <div className="admin-embedded-block">
      <h2 className="admin-block-title">Комнаты в прямом эфире</h2>
      <article className="admin-panel">
        {error ? <p className="admin-alert-error">{error}</p> : null}
        <div className="admin-toolbar">
          <button type="button" className="admin-btn admin-btn-secondary" onClick={loadRooms}>
            Обновить
          </button>
          <span className="admin-room-status-muted">
            {isLoading ? 'Загрузка…' : `В эфире: ${rooms.length}`}
          </span>
        </div>

        <p className="admin-room-status-muted">
          Показываются только комнаты, где сейчас есть участники. После выхода всех комната удаляется
          автоматически.
        </p>

        {isLoading && rooms.length === 0 ? (
          <p className="admin-room-status-muted">Загрузка…</p>
        ) : null}

        {!isLoading && rooms.length === 0 ? (
          <p className="admin-room-status-muted">Сейчас нет активных комнат в прямом эфире.</p>
        ) : null}

        {rooms.length > 0 ? (
          <div className="admin-watch-rooms-list">
            {rooms.map((room) => (
              <div key={room.id} className="admin-watch-room-card is-live">
                <div>
                  <strong>Комната #{room.id}</strong>
                  <span className="admin-room-live-tag"> LIVE</span>
                </div>
                <p>
                  {room.animeTitle} · создатель: {room.creator?.login || '—'}
                  {room.guest ? ` · гость: ${room.guest.login}` : ''}
                </p>
                <p className="admin-room-status">В сети: {room.onlineCount}</p>
                <button type="button" className="admin-btn admin-btn-observe" onClick={() => handleObserve(room)}>
                  Наблюдать
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </article>
    </div>
  )
}

export default WatchRoomsAdminPanel
