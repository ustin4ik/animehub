import { useEffect, useState } from 'react'
import './adminTools.css'
import {
  deleteSupportMessage,
  getAllSupportMessages,
  replyToSupportMessage,
} from '../../api/supportApi'
import AdminAlerts from './AdminAlerts'

function SupportAdminPanel() {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [supportTickets, setSupportTickets] = useState([])
  const [supportReplies, setSupportReplies] = useState({})
  const [mailFilter, setMailFilter] = useState('all')

  function showError(message) {
    setError(message)
    setSuccess('')
  }

  function showSuccess(message) {
    setSuccess(message)
    setError('')
  }

  async function loadTickets() {
    setSupportTickets(await getAllSupportMessages())
  }

  useEffect(() => {
    loadTickets().catch((loadError) => {
      showError(loadError.message || 'Ошибка загрузки обращений')
    })
  }, [])

  async function handleSupportReply(ticketId) {
    const reply = (supportReplies[ticketId] || '').trim()
    if (!reply) {
      showError('Введите ответ')
      return
    }
    try {
      await replyToSupportMessage(ticketId, reply)
      showSuccess('Ответ отправлен')
      setSupportReplies((prev) => ({ ...prev, [ticketId]: '' }))
      await loadTickets()
    } catch (replyError) {
      showError(replyError.message || 'Не удалось ответить')
    }
  }

  async function handleDeleteMail(ticketId) {
    if (!window.confirm('Удалить обращение?')) {
      return
    }
    try {
      await deleteSupportMessage(ticketId)
      showSuccess('Обращение удалено')
      await loadTickets()
    } catch (deleteError) {
      showError(deleteError.message || 'Не удалось удалить')
    }
  }

  const filteredMail = supportTickets.filter((ticket) => {
    if (mailFilter === 'new') {
      return ticket.status === 'new'
    }
    if (mailFilter === 'resolved') {
      return ticket.status === 'resolved'
    }
    return true
  })

  return (
    <div className="admin-embedded-block">
      <h2 className="admin-block-title">Обращения пользователей</h2>
      <article className="admin-panel">
        <AdminAlerts error={error} success={success} />
        <div className="admin-toolbar">
          <button
            type="button"
            className={`admin-tab ${mailFilter === 'all' ? 'active' : ''}`}
            onClick={() => setMailFilter('all')}
          >
            Все
          </button>
          <button
            type="button"
            className={`admin-tab ${mailFilter === 'new' ? 'active' : ''}`}
            onClick={() => setMailFilter('new')}
          >
            Новые
          </button>
          <button
            type="button"
            className={`admin-tab ${mailFilter === 'resolved' ? 'active' : ''}`}
            onClick={() => setMailFilter('resolved')}
          >
            Отвеченные
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => loadTickets().catch((e) => showError(e.message))}
          >
            Обновить
          </button>
        </div>
        {filteredMail.length === 0 ? <p className="admin-hint">Писем нет</p> : null}
        {filteredMail.map((ticket) => (
          <div key={ticket.id} className="admin-mail-card">
            <p>
              <strong>#{ticket.id}</strong> · {ticket.status} ·{' '}
              <a href={`/user/${ticket.User?.id}`}>{ticket.User?.login}</a>
            </p>
            <p>
              <strong>Почта:</strong> {ticket.User?.email}
            </p>
            <p>
              <strong>Тема:</strong> {ticket.subject}
            </p>
            <p className="admin-mail-text">{ticket.message}</p>
            {ticket.adminReply ? (
              <p className="admin-hint">
                <strong>Ответ:</strong> {ticket.adminReply}
              </p>
            ) : null}
            <div className="admin-row-actions">
              {ticket.status !== 'resolved' ? (
                <>
                  <textarea
                    className="admin-mail-reply"
                    placeholder="Текст ответа"
                    value={supportReplies[ticket.id] || ''}
                    onChange={(e) =>
                      setSupportReplies((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                    }
                  />
                  <button type="button" className="admin-btn" onClick={() => handleSupportReply(ticket.id)}>
                    Ответить
                  </button>
                </>
              ) : null}
              <button
                type="button"
                className="admin-btn admin-btn-danger"
                onClick={() => handleDeleteMail(ticket.id)}
              >
                Удалить
              </button>
            </div>
          </div>
        ))}
      </article>
    </div>
  )
}

export default SupportAdminPanel
