import { useState } from 'react'
import './AuthPage.css'
import { login } from '../../api/authApi'
import { connectChatSocket } from '../../api/chatSocket'
import { startNotificationCenter } from '../../services/notificationCenter'

function LoginPage() {
  const [loginOrEmail, setLoginOrEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const identifier = loginOrEmail.trim()

    if (!identifier || !password) {
      setError('Заполните логин/email и пароль')
      return
    }

    setIsLoading(true)

    try {
      const loginPayload = identifier.includes('@')
        ? { email: identifier, password }
        : { login: identifier, password }

      await login(loginPayload)
      startNotificationCenter()
      connectChatSocket()
      window.location.href = '/profile'
    } catch (requestError) {
      setError(requestError.message || 'Не удалось войти')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="auth-page content-wrap">
      <article className="auth-card">
        <h1>Авторизация</h1>
        <p className="auth-subtitle">
          Войдите в аккаунт, чтобы продолжить просмотр, общение и управление
          карточками профиля.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Логин или email
            <input
              type="text"
              placeholder="ustin4ik или you@example.com"
              value={loginOrEmail}
              onChange={(event) => setLoginOrEmail(event.target.value)}
              autoComplete="username"
              disabled={isLoading}
            />
          </label>
          <label>
            Пароль
            <input
              type="password"
              placeholder="Введите пароль"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              disabled={isLoading}
            />
          </label>

          {error ? <p className="auth-error">{error}</p> : null}

          <button type="submit" disabled={isLoading}>
            {isLoading ? 'Вход…' : 'Войти'}
          </button>
        </form>

        <div className="auth-links">
          <a href="/register">Нет аккаунта? Зарегистрироваться</a>
          <a href="#">Забыли пароль?</a>
        </div>
      </article>
    </section>
  )
}

export default LoginPage
