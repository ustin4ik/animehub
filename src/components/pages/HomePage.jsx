import './HomePage.css'
import logoCircle from '../../assets/logo-circle.png'
import heroBannerLatest from '../../assets/hero-banner-latest.png'

function HomePage() {
  return (
    <>
      <section className="hero">
        <img className="hero-bg" src={heroBannerLatest} alt="Баннер AnimeHub" />
        <div className="hero-overlay" />
        <div className="hero-content content-wrap">
          <h1>
            AnimeHub - ваша персональная вселенная
            <br />
            аниме
          </h1>
          <p>
            Управляй списками просмотра, отслеживай новинки и обсуждай любимые
            тайтлы с единомышленниками в одном месте
          </p>
        </div>
      </section>

      <section className="logo-zone content-wrap">
        <div className="slider-showcase" aria-hidden="true">
          <div className="slider-card left-back empty">
            <span>Изображение</span>
          </div>
          <div className="slider-card left-front empty">
            <span>Изображение</span>
          </div>
          <div className="slider-card center-top empty">
            <span>Изображение</span>
          </div>
          <div className="slider-card bottom-left-mid empty">
            <span>Изображение</span>
          </div>
          <div className="slider-card center-bottom empty">
            <span>Изображение</span>
          </div>
          <div className="slider-card bottom-right-mid empty">
            <span>Изображение</span>
          </div>
          <div className="slider-card right-front empty">
            <span>Изображение</span>
          </div>
          <div className="slider-card right-back empty">
            <span>Изображение</span>
          </div>
          <div className="slider-logo">
            <img src={logoCircle} alt="Логотип AnimeHub" />
          </div>
        </div>
        <h2>
          AnimeHub - ваша персональная вселенная
          <br />
          аниме
        </h2>
      </section>

      <section className="about content-wrap">
        <div className="about-left">
          <h3>
            Что такое <span>AnimeHub?</span>
          </h3>
          <p>
            AnimeHub - это современная платформа для истинных ценителей
            аниме-культуры. Мы создали пространство, где каждый пользователь
            может не только отслеживать свой прогресс просмотра, но и стать
            частью активного сообщества.
          </p>
          <p>Наши возможности:</p>
          <ul>
            <li>
              Персонализированные списки просмотра с гибкой настройкой статусов
            </li>
            <li>Актуальная информация о новинках и предстоящих релизах</li>
            <li>Система рекомендаций на основе ваших предпочтений</li>
            <li>Социальные функции: комментарии, рецензии, рейтинги, ролтопы</li>
            <li>Удобный каталог с фильтрацией по жанрам, годам и студиям</li>
          </ul>
          <p>
            Присоединяйтесь к тысячам пользователей, которые уже доверили нам
            организацию своего аниме-досуга!
          </p>
          <a href="#" className="about-link">
            Подробнее
          </a>
        </div>

        <div className="about-right">
          <h3>Почему выбирают нас?</h3>
          <p>
            Мы понимаем, как важно иметь надежный инструмент для учета
            просмотренного. AnimeHub помогает не теряться в море контента и
            всегда быть в курсе событий.
          </p>
          <p>Наши преимущества:</p>
          <ul>
            <li>Интуитивно понятный интерфейс</li>
            <li>Быстрый поиск и фильтрация</li>
            <li>Регулярные обновления базы</li>
            <li>Активное сообщество и модерация</li>
          </ul>
          <p>
            Начните использовать AnimeHub прямо сейчас - регистрация займет
            меньше минуты!
          </p>
        </div>
      </section>
    </>
  )
}

export default HomePage
