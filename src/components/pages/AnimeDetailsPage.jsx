import { useEffect, useMemo, useState } from 'react'
import './AnimeDetailsPage.css'
import { getAnimeById } from '../../api/animeApi'
import { createReview, deleteReview, updateReview } from '../../api/reviewApi'
import { clearEpisodeRating, getMyEpisodeRating, rateEpisode } from '../../api/episodeRatingApi'
import { getCurrentUserProfile } from '../../api/userApi'
import { getToken } from '../../api/tokenStorage'
import { resolveMediaUrl } from '../../config/env'
import RatingStars from '../RatingStars'
import { getEpisodeDisplayTitle } from '../../utils/episodeFormat'
import { mapAnimeDetails } from '../../utils/animeFormat'
import { isAdmin } from '../../utils/auth'
import { useIsAdmin } from '../../hooks/useIsAdmin'
import AnimeDetailsWatchCard from './AnimeDetailsWatchCard'

function formatDisplayRating(value) {
  const rating = Number(value)
  if (!Number.isFinite(rating) || rating <= 0) {
    return '—'
  }
  return `★ ${rating}`
}

function formatEpisodeButtonLabel(episode) {
  return getEpisodeDisplayTitle(episode)
}

function AnimeDetailsPage({ animeId, initialRoomId = null }) {
  const [anime, setAnime] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [activePanel, setActivePanel] = useState(initialRoomId ? 'party' : 'watch')
  const [selectedEpisodeId, setSelectedEpisodeId] = useState(null)
  const [ratingsPanelOpen, setRatingsPanelOpen] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [currentUserId, setCurrentUserId] = useState(null)
  const [episodeUserRating, setEpisodeUserRating] = useState(0)
  const [episodeRatingSaving, setEpisodeRatingSaving] = useState(false)
  const [ratingNotice, setRatingNotice] = useState('')
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewNotice, setReviewNotice] = useState('')
  const isLoggedIn = Boolean(getToken())
  const { isAdminUser: isAdminFromHook, checked: adminRoleChecked } = useIsAdmin()
  const isAdminUser = adminRoleChecked ? isAdminFromHook : isAdmin(currentUser)
  const canRate = isLoggedIn && !isAdminUser
  const adminObserveMode = isAdminUser

  useEffect(() => {
    if (initialRoomId) {
      setActivePanel('party')
    }
  }, [initialRoomId])

  useEffect(() => {
    if (!animeId) {
      setAnime(null)
      setLoadError('Некорректный идентификатор аниме')
      setIsLoading(false)
      return undefined
    }

    let isMounted = true

    async function loadAnime() {
      setIsLoading(true)
      setLoadError('')
      try {
        const data = await getAnimeById(animeId)
        if (!isMounted) {
          return
        }
        setAnime(mapAnimeDetails(data))
      } catch (requestError) {
        if (isMounted) {
          setAnime(null)
          setLoadError(requestError.message || 'Не удалось загрузить аниме')
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadAnime()

    return () => {
      isMounted = false
    }
  }, [animeId])

  useEffect(() => {
    if (anime?.episodeList?.length > 0) {
      setSelectedEpisodeId((prev) => prev || anime.episodeList[0].id)
    } else {
      setSelectedEpisodeId(null)
    }
  }, [anime])

  useEffect(() => {
    if (!isLoggedIn) {
      setCurrentUser(null)
      setCurrentUserId(null)
      return undefined
    }

    let cancelled = false

    getCurrentUserProfile()
      .then((profile) => {
        if (!cancelled) {
          setCurrentUser(profile)
          setCurrentUserId(profile?.id ?? null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCurrentUser(null)
          setCurrentUserId(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [isLoggedIn])

  useEffect(() => {
    if (!selectedEpisodeId || !isLoggedIn) {
      setEpisodeUserRating(0)
      return undefined
    }

    let cancelled = false

    getMyEpisodeRating(selectedEpisodeId)
      .then((data) => {
        if (!cancelled) {
          setEpisodeUserRating(data?.rating || 0)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEpisodeUserRating(0)
        }
      })

    return () => {
      cancelled = true
    }
  }, [selectedEpisodeId, isLoggedIn])

  const selectedEpisode = anime?.episodeList?.find((item) => item.id === selectedEpisodeId) || null

  const myReview = useMemo(() => {
    if (!anime?.reviews?.length || !currentUserId) {
      return null
    }
    return anime.reviews.find((item) => item.userId === currentUserId) || null
  }, [anime, currentUserId])

  const titleUserRating = myReview?.rating || 0
  const selectedEpisodeAverage = Number(selectedEpisode?.averageRating) || 0
  const selectedEpisodeLabel = selectedEpisode
    ? selectedEpisode.title?.trim() || `Серия ${selectedEpisode.number ?? selectedEpisode.id}`
    : ''

  const posterStyle = anime?.posterUrl
    ? { backgroundImage: `url(${resolveMediaUrl(anime.posterUrl)})` }
    : undefined

  function updateEpisodeAverageInList(episodeId, averageRating) {
    setAnime((prev) => {
      if (!prev) {
        return prev
      }
      return {
        ...prev,
        episodeList: prev.episodeList.map((item) =>
          item.id === episodeId ? { ...item, averageRating } : item,
        ),
      }
    })
  }

  async function reloadAnimeData() {
    if (!anime?.id) {
      return
    }
    const data = await getAnimeById(anime.id)
    setAnime(mapAnimeDetails(data))
  }

  async function handleEpisodeRate(nextRating) {
    if (!selectedEpisodeId) {
      return
    }
    if (!canRate) {
      if (!isLoggedIn) {
        window.location.href = '/login'
      }
      return
    }

    const shouldClear = !nextRating || nextRating === episodeUserRating

    setEpisodeRatingSaving(true)
    setRatingNotice('')
    try {
      if (shouldClear) {
        const result = await clearEpisodeRating(selectedEpisodeId)
        setEpisodeUserRating(0)
        updateEpisodeAverageInList(selectedEpisodeId, result.averageRating)
        setRatingNotice('Оценка серии снята')
      } else {
        const result = await rateEpisode(selectedEpisodeId, nextRating)
        setEpisodeUserRating(result.userRating)
        updateEpisodeAverageInList(selectedEpisodeId, result.averageRating)
        setRatingNotice('Ваша оценка серии сохранена')
      }
    } catch (rateError) {
      setRatingNotice(rateError.message || 'Не удалось сохранить оценку')
    } finally {
      setEpisodeRatingSaving(false)
    }
  }

  async function handleTitleRate(nextRating) {
    if (!anime?.id) {
      return
    }
    if (!canRate) {
      if (!isLoggedIn) {
        window.location.href = '/login'
      }
      return
    }

    const shouldClear = !nextRating || nextRating === titleUserRating

    setEpisodeRatingSaving(true)
    setRatingNotice('')
    try {
      if (shouldClear) {
        if (myReview) {
          await deleteReview(myReview.id)
        }
        await reloadAnimeData()
        setRatingNotice('Ваша оценка тайтла снята')
      } else if (myReview) {
        await updateReview(myReview.id, { rating: nextRating })
        await reloadAnimeData()
        setRatingNotice('Оценка тайтла сохранена')
      } else {
        await createReview({
          animeId: anime.id,
          rating: nextRating,
          text: null,
        })
        await reloadAnimeData()
        setRatingNotice('Оценка тайтла сохранена')
      }
    } catch (rateError) {
      setRatingNotice(rateError.message || 'Не удалось сохранить оценку тайтла')
    } finally {
      setEpisodeRatingSaving(false)
    }
  }

  function openReviewForm() {
    if (!canRate && !isLoggedIn) {
      window.location.href = '/login'
      return
    }
    if (isAdminUser) {
      return
    }

    if (myReview) {
      setReviewRating(myReview.rating)
      setReviewText(myReview.text || '')
    } else {
      setReviewRating(5)
      setReviewText('')
    }
    setShowReviewForm(true)
    setReviewNotice('')
  }

  async function handleReviewSubmit(event) {
    event.preventDefault()
    if (!anime?.id || !canRate) {
      if (!isLoggedIn) {
        window.location.href = '/login'
      }
      return
    }

    setReviewSubmitting(true)
    setReviewNotice('')
    try {
      const payload = {
        rating: reviewRating,
        text: reviewText.trim() || null,
      }

      if (myReview) {
        await updateReview(myReview.id, payload)
      } else {
        await createReview({
          animeId: anime.id,
          ...payload,
        })
      }

      await reloadAnimeData()
      setShowReviewForm(false)
      setReviewNotice(myReview ? 'Отзыв обновлён' : 'Отзыв добавлен')
    } catch (submitError) {
      setReviewNotice(submitError.message || 'Не удалось сохранить отзыв')
    } finally {
      setReviewSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <section className="anime-details-page content-wrap">
        <a className="anime-back-link" href="/catalog">
          ← Назад в каталог
        </a>
        <p className="anime-details-status">Загрузка...</p>
      </section>
    )
  }

  if (loadError || !anime) {
    return (
      <section className="anime-details-page content-wrap">
        <a className="anime-back-link" href="/catalog">
          ← Назад в каталог
        </a>
        <p className="anime-details-status">{loadError || 'Аниме не найдено'}</p>
      </section>
    )
  }

  return (
    <section className="anime-details-page content-wrap">
      <a className="anime-back-link" href="/catalog">
        ← Назад в каталог
      </a>

      <div className="anime-details-grid">
        <article className="anime-info-card">
          <div className="anime-mini-poster" style={posterStyle} />
          <h1>{anime.title}</h1>
          <p>{anime.genre}</p>
          <div className="anime-info-meta">
            <span>Год: {anime.year}</span>
            <span>
              Рейтинг тайтла: {formatDisplayRating(anime.rating)}
              {anime.reviewsCount > 0 ? ` · ${anime.reviewsCount} отз.` : ''}
            </span>
            <span>{anime.episodes}</span>
          </div>
          <p className="anime-synopsis">{anime.synopsis}</p>

          <section className={`anime-ratings-panel${ratingsPanelOpen ? ' is-open' : ''}`}>
            <button
              type="button"
              className="anime-ratings-panel-trigger"
              onClick={() => setRatingsPanelOpen((prev) => !prev)}
              aria-expanded={ratingsPanelOpen}
            >
              <span>Оценки</span>
              <span aria-hidden="true">{ratingsPanelOpen ? '▾' : '▸'}</span>
            </button>
            {ratingsPanelOpen ? (
              <div className="anime-ratings-panel-body">
                <div className="anime-rating-stat-block">
                  <p className="anime-rating-stat-title">Рейтинг тайтла</p>
                  <p className="anime-rating-stat-value">{formatDisplayRating(anime.rating)}</p>
                  <p className="anime-rating-stat-meta">
                    {anime.reviewsCount > 0
                      ? `На основе ${anime.reviewsCount} отзывов`
                      : 'Пока нет отзывов с оценкой'}
                  </p>
                </div>

                {selectedEpisode ? (
                  <div className="anime-rating-stat-block">
                    <p className="anime-rating-stat-title">Серия: {selectedEpisodeLabel}</p>
                    <p className="anime-rating-stat-value">
                      {formatDisplayRating(selectedEpisodeAverage)}
                    </p>
                    <p className="anime-rating-stat-meta">
                      {selectedEpisodeAverage > 0
                        ? 'Средняя оценка выбранной серии'
                        : 'Серия ещё не оценена'}
                    </p>
                  </div>
                ) : null}

                {isAdminUser ? (
                  <p className="anime-rating-hint">
                    Администратор видит только статистику и не может ставить оценки.
                  </p>
                ) : null}

                {!isAdminUser ? (
                  <>
                    <div className="anime-episode-rate-block">
                      <RatingStars
                        value={titleUserRating}
                        onChange={handleTitleRate}
                        disabled={episodeRatingSaving || !canRate}
                        allowToggle={canRate}
                        label="Ваша оценка тайтла"
                      />
                      {!isLoggedIn ? (
                        <p className="anime-rating-hint">
                          <a href="/login">Войдите</a>, чтобы оценить тайтл
                        </p>
                      ) : null}
                    </div>

                    {selectedEpisode ? (
                      <div className="anime-episode-rate-block">
                        <RatingStars
                          value={episodeUserRating}
                          onChange={handleEpisodeRate}
                          disabled={episodeRatingSaving || !canRate}
                          allowToggle={canRate}
                          label={`Ваша оценка: ${selectedEpisodeLabel}`}
                        />
                        {!isLoggedIn ? (
                          <p className="anime-rating-hint">
                            <a href="/login">Войдите</a>, чтобы оценить серию
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </>
                ) : null}

                {ratingNotice ? <p className="anime-rating-notice">{ratingNotice}</p> : null}
              </div>
            ) : null}
          </section>
        </article>

        <AnimeDetailsWatchCard
          anime={anime}
          activePanel={activePanel}
          setActivePanel={setActivePanel}
          selectedEpisodeId={selectedEpisodeId}
          setSelectedEpisodeId={setSelectedEpisodeId}
          currentUserId={currentUserId}
          currentUserLogin={currentUser?.login}
          initialRoomId={initialRoomId}
          adminObserveMode={adminObserveMode}
          watchSidebarSection={
            <>
              <div className="anime-watch-controls">
                <label className="anime-voice-select-label">
                  Озвучка:
                  <select className="anime-voice-select" defaultValue="anilibria">
                    <option value="anilibria">AniLibria</option>
                    <option value="studio-band">Studio Band</option>
                    <option value="jam-club">Jam Club</option>
                    <option value="subtitles">Субтитры</option>
                  </select>
                </label>
              </div>

              <div className="anime-episodes-list">
                {anime.episodeList.length === 0 ? (
                  <p className="anime-details-status">Серии ещё не добавлены</p>
                ) : (
                  anime.episodeList.map((episode) => (
                    <button
                      type="button"
                      key={episode.id}
                      className={selectedEpisodeId === episode.id ? 'is-active' : ''}
                      onClick={() => setSelectedEpisodeId(episode.id)}
                    >
                      {formatEpisodeButtonLabel(episode)}
                    </button>
                  ))
                )}
              </div>


            </>
          }
        />
      </div>

      <article className="anime-reviews-card">
        <div className="anime-reviews-header">
          <h2>Отзывы</h2>
          {!isAdminUser ? (
            <button type="button" className="anime-review-add-button" onClick={openReviewForm}>
              {myReview ? 'Изменить отзыв' : 'Оставить отзыв'}
            </button>
          ) : null}
        </div>

        {reviewNotice ? <p className="anime-rating-notice">{reviewNotice}</p> : null}

        {showReviewForm ? (
          <form className="anime-review-form" onSubmit={handleReviewSubmit}>
            <RatingStars
              value={reviewRating}
              onChange={setReviewRating}
              disabled={reviewSubmitting}
              label="Оценка аниме"
            />
            <label className="anime-review-form-label">
              Текст отзыва
              <textarea
                className="anime-review-textarea"
                rows={4}
                placeholder="Поделитесь впечатлениями (необязательно)"
                value={reviewText}
                onChange={(event) => setReviewText(event.target.value)}
                disabled={reviewSubmitting}
              />
            </label>
            <div className="anime-review-form-actions">
              <button type="submit" className="anime-review-submit" disabled={reviewSubmitting}>
                {reviewSubmitting
                  ? 'Сохранение...'
                  : myReview
                    ? 'Сохранить изменения'
                    : 'Отправить отзыв'}
              </button>
              <button
                type="button"
                className="anime-review-cancel"
                onClick={() => setShowReviewForm(false)}
                disabled={reviewSubmitting}
              >
                Отмена
              </button>
            </div>
          </form>
        ) : null}

        {anime.reviews.length === 0 ? (
          <p className="anime-details-status">Отзывов пока нет. Будьте первым!</p>
        ) : (
          anime.reviews.map((review) => (
            <div key={review.id} className="anime-review-item">
              <div className="anime-review-item-head">
                <strong>{review.author}</strong>
                <span className="anime-review-stars">★ {review.rating}</span>
              </div>
              {review.text ? (
                <p>{review.text}</p>
              ) : (
                <p className="anime-review-empty-text">Без текста</p>
              )}
            </div>
          ))
        )}
      </article>
    </section>
  )
}

export default AnimeDetailsPage
