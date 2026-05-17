import { useEffect, useState } from 'react'

import './Header.css'

import logoSword from '../../assets/logo-sword.png'

import { getToken } from '../../api/tokenStorage'

import { logout } from '../../api/authApi'

import { useIsAdmin } from '../../hooks/useIsAdmin'



function Header() {

  const [isLoggedIn, setIsLoggedIn] = useState(false)

  const { isAdminUser, checked: adminChecked } = useIsAdmin()



  useEffect(() => {

    const token = getToken()

    setIsLoggedIn(Boolean(token))

  }, [])



  function handleLogout() {

    logout()

  }



  return (

    <header className="top-bar">

      <a className="brand" href="/">

        <img src={logoSword} alt="AnimeHub logo" />

        <span>ANIMEHUB</span>

      </a>



      <nav className="top-nav" aria-label="Главная навигация">

        <a href="/">Главная</a>

        <a href="/catalog">Каталог</a>

        <a href="/profile">Профиль</a>

        {isLoggedIn && adminChecked && !isAdminUser ? (

          <a href="/friends">Друзья</a>

        ) : null}

        {isLoggedIn && adminChecked && isAdminUser ? (

          <a href="/friends">Модерация</a>

        ) : null}

        <a href="/support">Помощь</a>

        {isLoggedIn ? (

          <button type="button" className="top-nav-logout" onClick={handleLogout}>

            Выйти

          </button>

        ) : (

          <a href="/login">Вход</a>

        )}

      </nav>



      <div className="top-mark">4</div>

    </header>

  )

}



export default Header


