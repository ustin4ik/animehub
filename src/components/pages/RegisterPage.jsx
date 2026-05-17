import { useState } from 'react'
import './AuthPage.css'
import { register } from '../../api/authApi'
import { connectChatSocket } from '../../api/chatSocket'
import { startNotificationCenter } from '../../services/notificationCenter'

function RegisterPage() {
  const [login, setLogin] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordRepeat, setPasswordRepeat] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const trimmedLogin = login.trim()
    const trimmedEmail = email.trim()

    if (!trimmedLogin || !trimmedEmail || !password) {
      setError('Заполните все поля')
      return
    }

    if (password !== passwordRepeat) {
      setError('Пароли не совпадают')
      return
    }

    if (password.length < 6) {
      setError('Пароль должен быть не короче 6 символов')
      return
    }

    setIsLoading(true)

    try {
      await register({
        login: trimmedLogin,
        email: trimmedEmail,
        password,
      })
      startNotificationCenter()
      connectChatSocket()
      window.location.href = '/profile'
    } catch (requestError) {
      const message = requestError.message || 'Не удалось создать аккаунт'
      if (message.includes('занят')) {
        setError(`${message}. Войдите или используйте другой логин/email.`)
      } else {
        setError(message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="auth-page content-wrap">
      <article className="auth-card">
        <h1>Регистрация</h1>
        <p className="auth-subtitle">
          Создайте аккаунт AnimeHub, чтобы отслеживать прогресс, получать
          карточки и общаться с друзьями.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Никнейм
            <input
              type="text"
              placeholder="Ваш ник"
              value={login}
              onChange={(event) => setLogin(event.target.value)}
              autoComplete="username"
              disabled={isLoading}
            />
          </label>
          <label>
            Email
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              disabled={isLoading}
            />
          </label>
          <label>
            Пароль
            <input
              type="password"
              placeholder="Придумайте пароль"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              disabled={isLoading}
            />
          </label>
          <label>
            Повтор пароля
            <input
              type="password"
              placeholder="Повторите пароль"
              value={passwordRepeat}
              onChange={(event) => setPasswordRepeat(event.target.value)}
              autoComplete="new-password"
              disabled={isLoading}
            />
          </label>

          {error ? <p className="auth-error">{error}</p> : null}

          <button type="submit" disabled={isLoading}>
            {isLoading ? 'Создание…' : 'Создать аккаунт'}
          </button>
        </form>

        <div className="auth-links">
          <a href="/login">Уже есть аккаунт? Войти</a>
        </div>
      </article>
    </section>
  )
}

export default RegisterPage
