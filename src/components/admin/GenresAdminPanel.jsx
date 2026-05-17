import { useEffect, useState } from 'react'
import './adminTools.css'
import { createGenre, deleteGenre, getAdminGenres, updateGenre } from '../../api/adminApi'
import AdminAlerts from './AdminAlerts'
import AdminCollapsibleSection from './AdminCollapsibleSection'

function GenresAdminPanel({ onUpdated }) {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [genres, setGenres] = useState([])
  const [genreName, setGenreName] = useState('')
  const [editingGenreId, setEditingGenreId] = useState(null)
  const [editingGenreName, setEditingGenreName] = useState('')
  const [sectionOpen, setSectionOpen] = useState(false)

  function showError(message) {
    setError(message)
    setSuccess('')
  }

  function showSuccess(message) {
    setSuccess(message)
    setError('')
  }

  async function loadGenres() {
    setGenres(await getAdminGenres())
  }

  useEffect(() => {
    loadGenres().catch((loadError) => {
      showError(loadError.message || 'Ошибка загрузки жанров')
    })
  }, [])

  async function handleCreateGenre(event) {
    event.preventDefault()
    try {
      await createGenre(genreName.trim())
      showSuccess('Жанр добавлен')
      setGenreName('')
      await loadGenres()
      if (onUpdated) {
        onUpdated()
      }
    } catch (createError) {
      showError(createError.message || 'Не удалось добавить жанр')
    }
  }

  async function handleSaveGenre(event) {
    event.preventDefault()
    if (!editingGenreId) {
      return
    }
    try {
      await updateGenre(editingGenreId, editingGenreName.trim())
      showSuccess('Жанр сохранён')
      setEditingGenreId(null)
      setEditingGenreName('')
      await loadGenres()
      if (onUpdated) {
        onUpdated()
      }
    } catch (saveError) {
      showError(saveError.message || 'Не удалось сохранить жанр')
    }
  }

  async function handleDeleteGenre(id) {
    if (!window.confirm('Удалить жанр?')) {
      return
    }
    try {
      await deleteGenre(id)
      showSuccess('Жанр удалён')
      if (editingGenreId === id) {
        setEditingGenreId(null)
      }
      await loadGenres()
      if (onUpdated) {
        onUpdated()
      }
    } catch (deleteError) {
      showError(deleteError.message || 'Не удалось удалить жанр')
    }
  }

  return (
    <div className="admin-embedded-block">
      <article className="admin-panel">
        <AdminAlerts error={error} success={success} />
        <AdminCollapsibleSection
          title="Управление жанрами"
          sectionId="admin-genres-section"
          isOpen={sectionOpen}
          onOpenChange={setSectionOpen}
        >
        <div className="admin-toolbar">
          <form className="admin-toolbar-form" onSubmit={handleCreateGenre}>
            <input
              value={genreName}
              onChange={(e) => setGenreName(e.target.value)}
              placeholder="Название нового жанра"
              required
            />
            <button type="submit" className="admin-btn">
              + Добавить жанр
            </button>
          </form>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => loadGenres().catch((e) => showError(e.message))}
          >
            Обновить
          </button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Название</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {genres.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>
                    {editingGenreId === item.id ? (
                      <form
                        className="admin-inline-form"
                        onSubmit={(e) => {
                          e.preventDefault()
                          handleSaveGenre(e)
                        }}
                      >
                        <input
                          value={editingGenreName}
                          onChange={(e) => setEditingGenreName(e.target.value)}
                          required
                        />
                        <button type="submit" className="admin-btn">
                          Сохранить
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => setEditingGenreId(null)}
                        >
                          Отмена
                        </button>
                      </form>
                    ) : (
                      item.name
                    )}
                  </td>
                  <td>
                    {editingGenreId !== item.id ? (
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => {
                            setEditingGenreId(item.id)
                            setEditingGenreName(item.name)
                          }}
                        >
                          Редактировать
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger"
                          onClick={() => handleDeleteGenre(item.id)}
                        >
                          Удалить
                        </button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </AdminCollapsibleSection>
      </article>
    </div>
  )
}

export default GenresAdminPanel
