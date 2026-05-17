import { useEffect } from 'react'
import './App.css'
import { getToken } from './api/tokenStorage'
import { connectChatSocket } from './api/chatSocket'
import { startNotificationCenter, stopNotificationCenter } from './services/notificationCenter'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import HomePage from './components/pages/HomePage'
import CatalogPage from './components/pages/CatalogPage'
import AnimeDetailsPage from './components/pages/AnimeDetailsPage'
import ProfilePage from './components/pages/ProfilePage'
import UserProfilePage from './components/pages/UserProfilePage'
import FriendsPage from './components/pages/FriendsPage'
import SupportPage from './components/pages/SupportPage'
import LoginPage from './components/pages/LoginPage'
import RegisterPage from './components/pages/RegisterPage'
import UserNotifications from './components/UserNotifications'
import ErrorBoundary from './components/ErrorBoundary'

function getRoomIdFromSearch() {
  const roomId = Number(new URLSearchParams(window.location.search).get('room'))
  return Number.isFinite(roomId) && roomId > 0 ? roomId : null
}

function App() {
  useEffect(() => {
    if (getToken()) {
      startNotificationCenter()
      connectChatSocket()
    } else {
      stopNotificationCenter()
    }

    function onStorage(event) {
      if (event.key === 'animehub_token' || event.key === null) {
        if (getToken()) {
          startNotificationCenter()
          connectChatSocket()
        } else {
          stopNotificationCenter()
        }
      }
    }

    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const path = window.location.pathname
  const catalogPrefix = '/catalog/'
  const isAnimeDetailsPage = path.startsWith(catalogPrefix) && path.length > catalogPrefix.length
  const userProfileMatch = path.match(/^\/user\/(\d+)\/?$/)

  let page = <HomePage />
  if (isAnimeDetailsPage) {
    const idSegment = decodeURIComponent(path.slice(catalogPrefix.length))
    const animeId = Number(idSegment)
    page = Number.isFinite(animeId) && animeId > 0 ? (
      <AnimeDetailsPage animeId={animeId} initialRoomId={getRoomIdFromSearch()} />
    ) : (
      <AnimeDetailsPage animeId={null} />
    )
  } else if (path === '/catalog') {
    page = <CatalogPage />
  } else if (userProfileMatch) {
    page = <UserProfilePage userId={Number(userProfileMatch[1])} />
  } else if (path === '/profile') {
    page = <ProfilePage />
  } else if (path === '/friends') {
    page = <FriendsPage />
  } else if (path === '/login') {
    page = <LoginPage />
  } else if (path === '/register') {
    page = <RegisterPage />
  } else if (path === '/support') {
    page = <SupportPage />
  } else if (path === '/admin') {
    window.location.replace('/catalog')
    page = null
  }

  return (
    <div className="page">
      <Header />
      <main>
        <ErrorBoundary>{page}</ErrorBoundary>
      </main>
      <Footer />
      <UserNotifications />
    </div>
  )
}

export default App
