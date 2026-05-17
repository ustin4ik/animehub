import './Footer.css'
import { getToken } from '../../api/tokenStorage'
import { useIsAdmin } from '../../hooks/useIsAdmin'

function Footer() {
  const isLoggedIn = Boolean(getToken())
  const { isAdminUser, checked: adminChecked } = useIsAdmin()

  return (
    <footer className="footer content-wrap">
      <div>
        <h4>О нас</h4>
        <a href="#">О проекте</a>
        <a href="#">Команда</a>
        <a href="#">Партнеры</a>
      </div>
      <div>
        <h4>Аккаунт</h4>
        <a href="/profile">Профиль</a>
        <a href="/login">Вход</a>
        <a href="/register">Регистрация</a>
        {isLoggedIn && adminChecked && !isAdminUser ? (
          <a href="/friends">Друзья и чат</a>
        ) : null}
        {isLoggedIn && adminChecked && isAdminUser ? (
          <a href="/friends">Модерация</a>
        ) : null}
        <a href="#">Избранное</a>
        <a href="#">Настройки</a>
      </div>
      <div>
        <h4>Навигация</h4>
        <a href="/">Главная</a>
        <a href="/catalog">Каталог</a>
        <a href="/profile">Профиль</a>
        {isLoggedIn && adminChecked && !isAdminUser ? <a href="/friends">Друзья</a> : null}
        {isLoggedIn && adminChecked && isAdminUser ? <a href="/friends">Модерация</a> : null}
        <a href="/support">Помощь</a>
      </div>
      <div>
        <h4>Контакты</h4>
        <a href="mailto:Yourwebsite@gmail.com">Yourwebsite@gmail.com</a>
        <a href="tel:+79067884333">Телефон: +7 906 788 43 33</a>
      </div>
    </footer>
  )
}

export default Footer
