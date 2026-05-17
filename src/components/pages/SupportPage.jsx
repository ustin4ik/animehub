import { useEffect } from 'react'

import './SupportPage.css'

import { useIsAdmin } from '../../hooks/useIsAdmin'

import UserSupportPanel from './UserSupportPanel'

import WatchRoomsAdminPanel from '../admin/WatchRoomsAdminPanel'
import UsersAdminPanel from '../admin/UsersAdminPanel'

import ReviewsAdminPanel from '../admin/ReviewsAdminPanel'

import SupportAdminPanel from '../admin/SupportAdminPanel'



function SupportPage() {

  const { isAdminUser, checked: adminChecked } = useIsAdmin()



  useEffect(() => {

    if (adminChecked && isAdminUser) {

      document.title = 'Модерация — AnimeHub'

    }

  }, [adminChecked, isAdminUser])



  if (!adminChecked) {

    return (

      <section className="support-page content-wrap">

        <p className="support-hint">Загрузка...</p>

      </section>

    )

  }



  if (isAdminUser) {

    return (

      <section className="support-page content-wrap">

        <div className="support-hero-card">

          <h1>Модерация и поддержка</h1>

          <p>

            Управление пользователями, отзывами и обращениями. Пользователи в комнате совместного

            просмотра отмечены значком — вы можете подключиться скрыто, без уведомления участников.

          </p>

        </div>

        <WatchRoomsAdminPanel />

        <UsersAdminPanel />

        <ReviewsAdminPanel />

        <SupportAdminPanel />

      </section>

    )

  }



  return (

    <section className="support-page content-wrap">

      <div className="support-hero-card">

        <h1>Центр поддержки AnimeHub</h1>

        <p>

          Мы на связи 24/7. Выберите удобный способ связи, изучите популярные вопросы или

          оставьте обращение, и мы вернёмся с ответом в ближайшее время.

        </p>

        <div className="support-tags">

          <span>Техподдержка</span>

          <span>Помощь с аккаунтом</span>

          <span>Предложения по платформе</span>

        </div>

      </div>



      <div className="support-grid">

        <article className="support-panel">

          <h2>Быстрые контакты</h2>

          <ul className="support-contact-list">

            <li>

              <strong>Email:</strong> support@animehub.ru

            </li>

            <li>

              <strong>Telegram:</strong> @animehub_help

            </li>

            <li>

              <strong>Время ответа:</strong> 10–30 минут

            </li>

          </ul>

        </article>



        <article className="support-panel">

          <h2>FAQ</h2>

          <div className="support-faq-list">

            <div className="support-faq-item">

              <h3>Как восстановить доступ к аккаунту?</h3>

              <p>

                Перейдите в профиль, нажмите «Восстановить пароль» и следуйте инструкции из

                письма на вашу почту.

              </p>

            </div>

            <div className="support-faq-item">

              <h3>Почему не сохраняется прогресс просмотра?</h3>

              <p>

                Проверьте подключение к интернету и авторизацию. Если проблема осталась,

                отправьте тикет через форму ниже.

              </p>

            </div>

            <div className="support-faq-item">

              <h3>Как предложить новое аниме в каталог?</h3>

              <p>

                Заполните обращение с темой «Каталог», укажите название, год и ссылку на

                источник.

              </p>

            </div>

          </div>

        </article>

      </div>



      <UserSupportPanel />

    </section>

  )

}



export default SupportPage

