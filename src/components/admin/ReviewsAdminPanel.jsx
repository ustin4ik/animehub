import { useEffect, useState } from 'react'
import './adminTools.css'
import { deleteReview, getAdminReviews } from '../../api/adminApi'
import AdminAlerts from './AdminAlerts'

function ReviewsAdminPanel() {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [reviews, setReviews] = useState([])

  function showError(message) {
    setError(message)
    setSuccess('')
  }

  function showSuccess(message) {
    setSuccess(message)
    setError('')
  }

  async function loadReviews() {
    setReviews(await getAdminReviews())
  }

  useEffect(() => {
    loadReviews().catch((loadError) => {
      showError(loadError.message || 'Ошибка загрузки отзывов')
    })
  }, [])

  async function handleDeleteReview(reviewId) {
    if (!window.confirm('Удалить отзыв?')) {
      return
    }
    try {
      await deleteReview(reviewId)
      showSuccess('Отзыв удалён')
      await loadReviews()
    } catch (deleteError) {
      showError(deleteError.message || 'Не удалось удалить отзыв')
    }
  }

  return (
    <div className="admin-embedded-block">
      <h2 className="admin-block-title">Отзывы пользователей</h2>
      <article className="admin-panel">
        <AdminAlerts error={error} success={success} />
        <div className="admin-toolbar">
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => loadReviews().catch((e) => showError(e.message))}
          >
            Обновить
          </button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Пользователь</th>
                <th>Аниме</th>
                <th>Оценка</th>
                <th>Текст</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {reviews.length === 0 ? (
                <tr>
                  <td colSpan={6} className="admin-hint">
                    Отзывов нет
                  </td>
                </tr>
              ) : null}
              {reviews.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>
                    {item.User?.id ? (
                      <a href={`/user/${item.User.id}`}>{item.User.login}</a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{item.Anime?.title || '—'}</td>
                  <td>{item.rating}</td>
                  <td>{(item.text || '—').slice(0, 80)}</td>
                  <td>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger"
                      onClick={() => handleDeleteReview(item.id)}
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  )
}

export default ReviewsAdminPanel
