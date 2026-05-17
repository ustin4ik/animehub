import { useEffect, useState } from 'react'
import { getToken } from '../../api/tokenStorage'
import { createSupportMessage, getMySupportMessages } from '../../api/supportApi'

function UserSupportPanel() {
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  async function loadMyTickets() {
    if (!getToken()) {
      setTickets([])
      setIsLoading(false)
      return
    }
    const list = await getMySupportMessages()
    setTickets(Array.isArray(list) ? list : [])
    setIsLoading(false)
  }

  useEffect(() => {
    if (!getToken()) {
      window.location.href = '/login'
      return
    }
    loadMyTickets().catch((loadError) => {
      setError(loadError.message || 'Не удалось загрузить обращения')
      setIsLoading(false)
    })
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const subjectMap = {
      account: 'Аккаунт',
      catalog: 'Каталог',
      bug: 'Техническая ошибка',
    }
    const subjectText = subjectMap[subject] || subject

    if (!subjectText || !message.trim()) {
      setError('Выберите тему и введите сообщение')
      return
    }

    setIsSending(true)
    try {
      await createSupportMessage(subjectText, message.trim())
      setSuccess('Обращение отправлено. Мы ответим в ближайшее время.')
      setSubject('')
      setMessage('')
      await loadMyTickets()
    } catch (submitError) {
      setError(submitError.message || 'Не удалось отправить обращение')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <>
      <div className="support-form-panel">
        <h2>Создать обращение</h2>
        {error ? <p className="support-form-error">{error}</p> : null}
        {success ? <p className="support-form-success">{success}</p> : null}
        <form className="support-form" onSubmit={handleSubmit}>
          <label>
            Тема
            <select value={subject} onChange={(e) => setSubject(e.target.value)} required>
              <option value="" disabled>
                Выберите тему
              </option>
              <option value="account">Аккаунт</option>
              <option value="catalog">Каталог</option>
              <option value="bug">Техническая ошибка</option>
            </select>
          </label>
          <label className="support-form-full">
            Сообщение
            <textarea
              rows={4}
              placeholder="Опишите вопрос подробно"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </label>
          <button type="submit" disabled={isSending}>
            {isSending ? 'Отправка...' : 'Отправить обращение'}
          </button>
        </form>
      </div>

      <article className="support-my-tickets-panel">
        <h2>Мои обращения</h2>
        {isLoading ? <p className="support-hint">Загрузка...</p> : null}
        {!isLoading && tickets.length === 0 ? (
          <p className="support-hint">Обращений пока нет</p>
        ) : null}
        <div className="support-my-tickets-list">
          {tickets.map((ticket) => (
            <div key={ticket.id} className="support-my-ticket">
              <p>
                <strong>#{ticket.id}</strong> · {ticket.subject} ·{' '}
                <span className={`support-status support-status-${ticket.status}`}>
                  {ticket.status === 'resolved' ? 'Отвечено' : 'Новое'}
                </span>
              </p>
              <p className="support-my-ticket-text">{ticket.message}</p>
              {ticket.adminReply ? (
                <p className="support-my-reply">
                  <strong>Ответ поддержки:</strong> {ticket.adminReply}
                </p>
              ) : (
                <p className="support-hint">Ожидает ответа администратора</p>
              )}
            </div>
          ))}
        </div>
      </article>
    </>
  )
}

export default UserSupportPanel
