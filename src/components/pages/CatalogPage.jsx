import { useCallback, useEffect, useState } from 'react'
import './CatalogPage.css'
import { getCatalogAnimes, getCatalogGenres } from '../../api/animeApi'
import { getMoods } from '../../api/moodApi'
import { MOOD_OPTIONS, getMoodOption } from '../../constants/moods'
import { RELEASE_STATUS_FILTERS } from '../../constants/releaseStatus'
import { useIsAdmin } from '../../hooks/useIsAdmin'
import { resolveMediaUrl } from '../../config/env'
import { mapCatalogCard } from '../../utils/animeFormat'
import { filterCatalogCards } from '../../utils/catalogFilters'
import CatalogAdminPanel from '../admin/CatalogAdminPanel'
import GenresAdminPanel from '../admin/GenresAdminPanel'

const ALL_GENRES_LABEL = 'Все'

function CatalogPage() {
  const [animeCards, setAnimeCards] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [dbGenres, setDbGenres] = useState([])
  const [availableMoods, setAvailableMoods] = useState([])
  const [selectedGenre, setSelectedGenre] = useState(ALL_GENRES_LABEL)
  const [selectedMoodFilter, setSelectedMoodFilter] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const { isAdminUser, checked: adminChecked } = useIsAdmin()

  const moodScaleOptions = MOOD_OPTIONS.filter((item) => availableMoods.includes(item.key))
  const activeMoodOption = selectedMoodFilter ? getMoodOption(selectedMoodFilter) : null

  const handleCatalogUpdated = useCallback(() => {
    setReloadKey((value) => value + 1)
  }, [])

  useEffect(() => {
    if (selectedMoodFilter && !availableMoods.includes(selectedMoodFilter)) {
      setSelectedMoodFilter(null)
    }
  }, [availableMoods, selectedMoodFilter])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim())
    }, 350)

    return () => {
      window.clearTimeout(timer)
    }
  }, [searchInput])

  useEffect(() => {
    let isMounted = true

    async function loadCatalog() {
      setIsLoading(true)
      setError('')
      try {
        const [genresData, moodsData] = await Promise.all([getCatalogGenres(), getMoods()])
        if (!isMounted) {
          return
        }

        const genreList = Array.isArray(genresData) ? genresData : []
        setDbGenres(genreList)
        setAvailableMoods(Array.isArray(moodsData) ? moodsData : [])

        const catalogParams = {}
        if (selectedMoodFilter) {
          catalogParams.mood = selectedMoodFilter
        }
        if (selectedGenre !== ALL_GENRES_LABEL) {
          const genre = genreList.find((item) => item.name === selectedGenre)
          if (genre?.id) {
            catalogParams.genreIds = genre.id
          }
        }
        if (statusFilter !== 'all') {
          catalogParams.status = statusFilter
        }
        if (searchQuery) {
          catalogParams.search = searchQuery
        }

        const animeData = await getCatalogAnimes(catalogParams)
        if (!isMounted) {
          return
        }

        const list = Array.isArray(animeData) ? animeData : animeData?.items
        const cards = Array.isArray(list) ? list.map(mapCatalogCard) : []
        const filtered = filterCatalogCards(cards, {
          selectedGenre,
          selectedMood: selectedMoodFilter,
          allGenresLabel: ALL_GENRES_LABEL,
        })
        setAnimeCards(filtered)

        setSelectedGenre((current) => {
          if (current === ALL_GENRES_LABEL) {
            return ALL_GENRES_LABEL
          }
          if (current && genreList.some((genre) => genre.name === current)) {
            return current
          }
          return ALL_GENRES_LABEL
        })
      } catch (requestError) {
        if (isMounted) {
          setError(requestError.message || 'Не удалось загрузить каталог')
          setAnimeCards([])
          setDbGenres([])
          setAvailableMoods([])
          setSelectedGenre(ALL_GENRES_LABEL)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadCatalog()

    return () => {
      isMounted = false
    }
  }, [reloadKey, selectedMoodFilter, selectedGenre, statusFilter, searchQuery])

  const hasActiveFilters =
    selectedMoodFilter !== null ||
    selectedGenre !== ALL_GENRES_LABEL ||
    statusFilter !== 'all' ||
    searchQuery.length > 0

  function getMoodLabel() {
    if (!selectedMoodFilter) {
      return 'любое'
    }
    return selectedMoodFilter
  }

  function getMoodHint() {
    if (!activeMoodOption && selectedGenre === ALL_GENRES_LABEL) {
      return 'Выберите эмоцию и/или жанр — покажем только тайтлы, где совпадают все фильтры.'
    }
    if (!activeMoodOption) {
      return 'Выберите эмоцию на шкале. Жанр и статус уже учтены в подборке.'
    }
    if (selectedGenre !== ALL_GENRES_LABEL) {
      return `${activeMoodOption.hint} Показаны тайтлы с настроением «${activeMoodOption.key}» и жанром «${selectedGenre}».`
    }
    return activeMoodOption.hint
  }

  return (
    <section className="catalog-page content-wrap">
      {adminChecked && isAdminUser ? (
        <>
          <CatalogAdminPanel onUpdated={handleCatalogUpdated} reloadKey={reloadKey} />
          <GenresAdminPanel onUpdated={handleCatalogUpdated} />
        </>
      ) : null}

      <div className="catalog-toolbar">
        <div className="catalog-toolbar-search-row">
          <label className="catalog-search">
            <span className="catalog-search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Поиск по названию, жанру или описанию"
              aria-label="Поиск по каталогу"
            />
          </label>
        </div>

        <div className="catalog-toolbar-section">
          <p className="catalog-toolbar-label">Статус выхода</p>
          <div className="catalog-chip-track" role="tablist" aria-label="Статус выхода">
            {RELEASE_STATUS_FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === item.id}
                className={`catalog-chip${statusFilter === item.id ? ' is-active' : ''}`}
                onClick={() => setStatusFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {dbGenres.length > 0 ? (
          <div className="catalog-toolbar-section catalog-toolbar-section--genres">
            <p className="catalog-toolbar-label">Подборка по жанру</p>
            <div className="catalog-chip-track catalog-chip-track--wrap" role="tablist" aria-label="Жанры">
              <button
                type="button"
                role="tab"
                aria-selected={selectedGenre === ALL_GENRES_LABEL}
                className={`catalog-chip${selectedGenre === ALL_GENRES_LABEL ? ' is-active' : ''}`}
                onClick={() => setSelectedGenre(ALL_GENRES_LABEL)}
              >
                {ALL_GENRES_LABEL}
              </button>
              {dbGenres.map((genre) => (
                <button
                  type="button"
                  key={genre.id}
                  role="tab"
                  aria-selected={selectedGenre === genre.name}
                  className={`catalog-chip${selectedGenre === genre.name ? ' is-active' : ''}`}
                  onClick={() => setSelectedGenre(genre.name)}
                >
                  {genre.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {moodScaleOptions.length > 0 ? (
        <div className="catalog-mood-card">
          <div className="catalog-toolbar-section">
            <p className="catalog-toolbar-label">Настроение · {getMoodLabel()}</p>
            <div className="catalog-mood-scale" role="listbox" aria-label="Фильтр по настроению">
              <button
                type="button"
                className={`catalog-mood-scale-item${!selectedMoodFilter ? ' is-active' : ''}`}
                onClick={() => setSelectedMoodFilter(null)}
                role="option"
                aria-selected={!selectedMoodFilter}
              >
                <span className="catalog-mood-scale-emoji" aria-hidden="true">
                  🎭
                </span>
                <span className="catalog-mood-scale-label">любое</span>
              </button>
              {moodScaleOptions.map((mood) => (
                <button
                  type="button"
                  key={mood.key}
                  className={`catalog-mood-scale-item${selectedMoodFilter === mood.key ? ' is-active' : ''}`}
                  onClick={() => setSelectedMoodFilter(mood.key)}
                  role="option"
                  aria-selected={selectedMoodFilter === mood.key}
                >
                  <span className="catalog-mood-scale-emoji" aria-hidden="true">
                    {mood.emoji}
                  </span>
                  <span className="catalog-mood-scale-label">{mood.key}</span>
                </button>
              ))}
            </div>
            <p className="catalog-mood-scale-hint">{getMoodHint()}</p>
          </div>

        </div>
      ) : null}

      {animeCards.length > 0 ? (
        <p className="catalog-pick-heading">Подборка под ваше настроение</p>
      ) : null}

      {isLoading ? <p className="catalog-status">Загрузка каталога...</p> : null}
      {error ? <p className="catalog-status catalog-status-error">{error}</p> : null}
      {!isLoading && !error && animeCards.length === 0 ? (
        <p className="catalog-status">
          {hasActiveFilters
            ? searchQuery
              ? `По запросу «${searchQuery}» ничего не найдено. Измените поиск или фильтры.`
              : 'Нет тайтлов с выбранными фильтрами. Измените настройки или добавьте теги в админке.'
            : 'Каталог пуст. Тайтлы появятся после добавления в базу данных.'}
        </p>
      ) : null}

      <div className="catalog-grid">
        {animeCards.map((item) => (
          <article className="catalog-card" key={item.id}>
            <div
              className="catalog-card-poster"
              style={
                item.posterUrl
                  ? { backgroundImage: `url(${resolveMediaUrl(item.posterUrl)})` }
                  : undefined
              }
            />
            <h3>{item.title}</h3>
            <p>{item.genre}</p>
            {item.moodTags.length > 0 ? <p className="catalog-card-moods">{item.moodsLabel}</p> : null}
            <div className="catalog-card-meta">
              <div className="catalog-card-meta-info">
                <span>{item.year}</span>
                <span className="catalog-card-rating" title="Рейтинг тайтла">
                  {item.ratingLabel}
                </span>
              </div>
              <a className="catalog-link-button" href={`/catalog/${item.id}`}>
                Подробнее
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default CatalogPage
