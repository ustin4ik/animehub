import { useEffect, useRef, useState } from 'react'
import './adminTools.css'
import { getCatalogAnimes, getAnimeEpisodes, getAnimeById } from '../../api/animeApi'
import {
  getAdminGenres,
  createAnime,
  updateAnime,
  deleteAnime,
  createEpisode,
  updateEpisode,
  deleteEpisode,
  uploadAdminPoster,
  uploadAdminVideo,
  uploadAdminEpisodeCardTemplate,
} from '../../api/adminApi'
import AdminAlerts from './AdminAlerts'
import AdminCollapsibleSection from './AdminCollapsibleSection'
import AnimeEditorForm from './AnimeEditorForm'
import EpisodeEditorPanel from './EpisodeEditorPanel'
import { normalizeMediaInput, resolveMediaUrl } from '../../config/env'
import { getVideoLinkHelp, isPlayableInHtml5Video } from '../../utils/videoUrl'
import {
  formatFileSize,
  getVideoFileSizeErrorMessage,
  isVideoFileWithinLimit,
  MAX_VIDEO_UPLOAD_BYTES,
} from '../../config/uploadLimits'
import {
  EMPTY_ANIME_FORM,
  EMPTY_EPISODE_FORM,
  formatGenres,
  getAnimeGenreIds,
  isSameEpisodeId,
  normalizeEpisodeId,
  normalizeGenreIds,
  normalizeMoodTags,
  buildAnimeFormFromItem,
  buildEpisodeFormFromEpisode,
} from './adminHelpers'
import { getMoods } from '../../api/moodApi'
import { formatReleaseStatus, normalizeReleaseStatusForForm } from '../../constants/releaseStatus'

function CatalogAdminPanel({ onUpdated, reloadKey = 0 }) {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [animeList, setAnimeList] = useState([])
  const [animeForm, setAnimeForm] = useState(EMPTY_ANIME_FORM)
  const [editingAnimeId, setEditingAnimeId] = useState(null)
  const [catalogSearch, setCatalogSearch] = useState('')

  const [episodeAnimeId, setEpisodeAnimeId] = useState('')
  const [episodes, setEpisodes] = useState([])
  const [episodeForm, setEpisodeForm] = useState(EMPTY_EPISODE_FORM)
  const [editingEpisodeId, setEditingEpisodeId] = useState(null)

  const [genres, setGenres] = useState([])
  const [availableMoods, setAvailableMoods] = useState([])
  const [posterUploading, setPosterUploading] = useState(false)
  const [videoUploading, setVideoUploading] = useState(false)
  const [cardUploading, setCardUploading] = useState(false)
  const cardFileInputRef = useRef(null)
  const videoFileInputRef = useRef(null)
  const [episodeEditorOpen, setEpisodeEditorOpen] = useState(false)
  const [animeSectionOpen, setAnimeSectionOpen] = useState(false)
  const [titlesSectionOpen, setTitlesSectionOpen] = useState(false)
  const [episodesSectionOpen, setEpisodesSectionOpen] = useState(false)

  function showError(message) {
    setError(message)
    setSuccess('')
  }

  function showSuccess(message) {
    setSuccess(message)
    setError('')
  }

  async function loadEpisodes(animeId) {
    if (!animeId) {
      setEpisodes([])
      return []
    }
    const list = await getAnimeEpisodes(Number(animeId))
    setEpisodes(Array.isArray(list) ? list : [])
    return list
  }

  async function loadData() {
    const list = await getCatalogAnimes()
    setAnimeList(list)
    const [genreList, moodList] = await Promise.all([getAdminGenres(), getMoods()])
    setGenres(genreList)
    setAvailableMoods(Array.isArray(moodList) ? moodList : [])
    if (list.length > 0 && !episodeAnimeId) {
      setEpisodeAnimeId(String(list[0].id))
    }
    if (episodeAnimeId) {
      await loadEpisodes(episodeAnimeId)
    }
  }

  useEffect(() => {
    loadData().catch((loadError) => {
      showError(loadError.message || 'Ошибка загрузки')
    })
  }, [reloadKey])

  useEffect(() => {
    if (!episodeAnimeId) {
      setEpisodes([])
      return undefined
    }

    let cancelled = false
    setEpisodes([])

    loadEpisodes(episodeAnimeId).catch(() => {
      if (!cancelled) {
        setEpisodes([])
      }
    })

    return () => {
      cancelled = true
    }
  }, [episodeAnimeId])

  function resetAnimeForm() {
    setAnimeForm(EMPTY_ANIME_FORM)
    setEditingAnimeId(null)
  }

  function scrollToForm() {
    const formBlock = document.getElementById('catalog-admin-form')
    if (formBlock) {
      formBlock.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function openCreateAnime() {
    resetAnimeForm()
    setAnimeSectionOpen(true)
    scrollToForm()
  }

  function openEditAnime(item) {
    setEditingAnimeId(item.id)
    setEpisodeAnimeId(String(item.id))
    setAnimeForm(buildAnimeFormFromItem(item))
    setAnimeSectionOpen(true)
    scrollToForm()
  }

  function openEpisodesForAnime(animeId) {
    setEpisodeAnimeId(String(animeId))
    setEpisodesSectionOpen(true)
    scrollToEpisodeForm()
  }

  async function notifyUpdated() {
    await loadData()
    if (onUpdated) {
      onUpdated()
    }
  }

  async function handleSaveAnime(event) {
    event.preventDefault()
    const payload = {
      title: animeForm.title.trim(),
      description: animeForm.description.trim() || null,
      releaseYear: animeForm.releaseYear ? Number(animeForm.releaseYear) : null,
      posterUrl: normalizeMediaInput(animeForm.posterUrl) || null,
      status: normalizeReleaseStatusForForm(animeForm.status),
      moodTags: normalizeMoodTags(animeForm.moodTags),
      genreIds: normalizeGenreIds(animeForm.genreIds),
    }
    try {
      let savedAnime = null
      if (editingAnimeId) {
        savedAnime = await updateAnime(editingAnimeId, payload)
        showSuccess('Тайтл обновлён')
      } else {
        savedAnime = await createAnime(payload)
        showSuccess('Тайтл добавлен в каталог')
      }
      await notifyUpdated()

      if (savedAnime?.id) {
        const freshAnime = await getAnimeById(savedAnime.id)
        const itemForForm = freshAnime?.id ? freshAnime : savedAnime
        setEditingAnimeId(itemForForm.id)
        setEpisodeAnimeId(String(itemForForm.id))
        setAnimeForm(buildAnimeFormFromItem(itemForForm))
      }
    } catch (saveError) {
      showError(saveError.message || 'Не удалось сохранить')
    }
  }

  async function handleDeleteAnime(id) {
    if (!window.confirm('Удалить тайтл и все связанные данные?')) {
      return
    }
    try {
      await deleteAnime(id)
      showSuccess('Тайтл удалён')
      if (editingAnimeId === id) {
        resetAnimeForm()
      }
      await notifyUpdated()
    } catch (deleteError) {
      showError(deleteError.message || 'Не удалось удалить')
    }
  }

  async function handlePosterFile(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    setPosterUploading(true)
    try {
      const result = await uploadAdminPoster(file)
      setAnimeForm((prev) => ({ ...prev, posterUrl: result.url }))
      showSuccess('Постер загружен')
    } catch (uploadError) {
      showError(uploadError.message || 'Не удалось загрузить постер')
    } finally {
      setPosterUploading(false)
      event.target.value = ''
    }
  }

  async function handleCardTemplateFile(event) {
    const file = event.target.files?.[0]
    const episodeId = normalizeEpisodeId(editingEpisodeId)

    if (!file) {
      return
    }

    if (!episodeId) {
      showError('Сначала сохраните серию, затем загрузите карточку')
      event.target.value = ''
      return
    }

    setCardUploading(true)
    try {
      const result = await uploadAdminEpisodeCardTemplate(episodeId, file, {
        cardTitle: episodeForm.cardTitle.trim() || undefined,
        cardQuote: episodeForm.cardQuote.trim() || undefined,
      })
      setEpisodeForm((prev) => ({
        ...prev,
        cardImageUrl: result.cardImageUrl || prev.cardImageUrl,
      }))
      showSuccess('Шаблон карточки загружен')
      await loadEpisodes(episodeAnimeId)
    } catch (uploadError) {
      showError(uploadError.message || 'Не удалось загрузить карточку')
    } finally {
      setCardUploading(false)
      event.target.value = ''
    }
  }

  async function handleVideoFile(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    if (!isVideoFileWithinLimit(file)) {
      showError(getVideoFileSizeErrorMessage())
      event.target.value = ''
      return
    }
    setVideoUploading(true)
    try {
      const result = await uploadAdminVideo(file)
      setEpisodeForm((prev) => ({ ...prev, videoUrl: result.url }))
      showSuccess('Видео загружено')
    } catch (uploadError) {
      showError(uploadError.message || 'Не удалось загрузить видео')
    } finally {
      setVideoUploading(false)
      event.target.value = ''
    }
  }

  function scrollToEpisodeEditor() {
    const block = document.getElementById('catalog-episode-editor')
    if (block) {
      block.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function resetEpisodeForm() {
    setEpisodeForm(EMPTY_EPISODE_FORM)
    setEditingEpisodeId(null)
    setEpisodeEditorOpen(false)
  }

  function openCreateEpisode() {
    setEpisodeForm(EMPTY_EPISODE_FORM)
    setEditingEpisodeId(null)
    setEpisodeEditorOpen(true)
    setEpisodesSectionOpen(true)
    scrollToEpisodeEditor()
  }

  function openEditEpisode(episode) {
    const episodeId = normalizeEpisodeId(episode.id)
    if (!episodeId) {
      showError('Не удалось открыть серию для редактирования')
      return
    }

    if (episode.animeId != null) {
      setEpisodeAnimeId(String(episode.animeId))
    }

    setEpisodesSectionOpen(true)
    setEditingEpisodeId(episodeId)
    setEpisodeEditorOpen(true)
    setEpisodeForm(buildEpisodeFormFromEpisode(episode))
    scrollToEpisodeEditor()
  }

  function getEpisodeEditorHeader() {
    if (!editingEpisodeId) {
      return { title: 'Новая серия', subtitle: 'Заполните поля и сохраните — затем можно загрузить карточку' }
    }

    const episode = episodes.find((item) => isSameEpisodeId(item.id, editingEpisodeId))
    const numberLabel = episode?.number != null ? `№${episode.number}` : `#${editingEpisodeId}`
    const namePart = episode?.title ? ` «${episode.title}»` : ''
    return {
      title: `Редактирование · ${numberLabel}${namePart}`,
      subtitle: `ID ${editingEpisodeId} · изменения применяются после «Сохранить серию»`,
    }
  }

  async function handleSaveEpisode(event) {
    event.preventDefault()
    if (!episodeAnimeId) {
      showError('Выберите тайтл')
      return
    }
    const episodeNumber = Number(episodeForm.number)
    if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
      showError('Укажите номер серии (целое число от 1)')
      return
    }

    const episodeIdToEdit = normalizeEpisodeId(editingEpisodeId)
    const editingEpisode = episodeIdToEdit
      ? episodes.find((item) => isSameEpisodeId(item.id, episodeIdToEdit))
      : null
    const normalizedVideoUrl = episodeForm.videoUrl.trim()
      ? normalizeMediaInput(episodeForm.videoUrl)
      : editingEpisode?.videoUrl || null

    if (!normalizedVideoUrl) {
      showError('Загрузите видеофайл или укажите URL')
      return
    }
    if (!isPlayableInHtml5Video(normalizedVideoUrl)) {
      showError(
        'Ссылка VK/YouTube и других соцсетей не подходит. Загрузите файл mp4/webm/mkv через поле «Видеофайл».',
      )
      return
    }

    const payload = {
      number: episodeNumber,
      title: episodeForm.title.trim() || null,
      videoUrl: normalizedVideoUrl,
      cardTitle: episodeForm.cardTitle.trim() || null,
      cardQuote: episodeForm.cardQuote.trim() || null,
    }

    try {
      let savedEpisode = null
      if (episodeIdToEdit) {
        savedEpisode = await updateEpisode(episodeIdToEdit, payload)
        showSuccess('Серия обновлена')
      } else {
        savedEpisode = await createEpisode(Number(episodeAnimeId), payload)
        showSuccess('Серия добавлена')
      }

      if (savedEpisode?.id) {
        setEpisodes((prev) => {
          const savedId = normalizeEpisodeId(savedEpisode.id)
          const hasEpisode = prev.some((item) => isSameEpisodeId(item.id, savedId))
          if (hasEpisode) {
            return prev.map((item) =>
              isSameEpisodeId(item.id, savedId) ? { ...item, ...savedEpisode } : item,
            )
          }
          return [...prev, savedEpisode].sort((a, b) => Number(a.number) - Number(b.number))
        })
      }

      await loadEpisodes(episodeAnimeId)

      if (savedEpisode?.id) {
        const savedId = normalizeEpisodeId(savedEpisode.id)
        setEditingEpisodeId(savedId)
        setEpisodeEditorOpen(true)
        setEpisodeForm(buildEpisodeFormFromEpisode(savedEpisode))
      }

      scrollToEpisodeEditor()
      await notifyUpdated()
    } catch (saveError) {
      showError(saveError.message || 'Не удалось сохранить серию')
    }
  }

  function formatEpisodeRating(value) {
    const rating = Number(value)
    if (!Number.isFinite(rating) || rating <= 0) {
      return '—'
    }
    return `★ ${rating}`
  }

  async function handleDeleteEpisode(id) {
    if (!window.confirm('Удалить серию?')) {
      return
    }
    try {
      await deleteEpisode(id)
      showSuccess('Серия удалена')
      if (isSameEpisodeId(editingEpisodeId, id)) {
        resetEpisodeForm()
      }
      await loadEpisodes(episodeAnimeId)
    } catch (deleteError) {
      showError(deleteError.message || 'Не удалось удалить серию')
    }
  }

  const filteredCatalog = animeList.filter((item) => {
    const q = catalogSearch.trim().toLowerCase()
    if (!q) {
      return true
    }
    return (
      item.title?.toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="admin-embedded-block">
      <h2 className="admin-block-title">Управление каталогом</h2>
      <article className="admin-panel">
        <AdminAlerts error={error} success={success} />

        <AdminCollapsibleSection
          title={editingAnimeId ? 'Редактирование тайтла' : 'Добавить тайтл'}
          sectionId="catalog-admin-form"
          isOpen={animeSectionOpen}
          onOpenChange={setAnimeSectionOpen}
        >
          <div className="admin-catalog-create">
            <p className="admin-hint">
              {editingAnimeId
                ? 'Измените поля и нажмите «Сохранить».'
                : 'Новый тайтл сразу появится в каталоге ниже.'}
            </p>
            <AnimeEditorForm
              form={animeForm}
              setForm={setAnimeForm}
              editingId={editingAnimeId}
              genres={genres}
              availableMoods={availableMoods}
              onSubmit={handleSaveAnime}
              onCancel={resetAnimeForm}
              onDelete={() => handleDeleteAnime(editingAnimeId)}
              onPosterFile={handlePosterFile}
              posterUploading={posterUploading}
            />
          </div>
        </AdminCollapsibleSection>

        <AdminCollapsibleSection
          title={`Тайтлы (${filteredCatalog.length})`}
          sectionId="catalog-titles-list"
          isOpen={titlesSectionOpen}
          onOpenChange={setTitlesSectionOpen}
        >
          <div className="admin-toolbar">
          <button type="button" className="admin-btn admin-btn-secondary" onClick={openCreateAnime}>
            Новый тайтл
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => loadData().catch((e) => showError(e.message))}
          >
            Обновить
          </button>
          <label className="admin-search-inline">
            Поиск
            <input
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Название или описание"
            />
          </label>
        </div>

          <div className="admin-catalog-list">
          {filteredCatalog.length === 0 ? (
            <p className="admin-hint">Пока нет тайтлов — добавьте через форму выше.</p>
          ) : null}
          {filteredCatalog.map((item) => (
            <div key={item.id} className="admin-catalog-card">
              <div className="admin-catalog-card-head">
                <strong>
                  #{item.id} {item.title}
                </strong>
                <span>
                  {formatReleaseStatus(item.status)} · {item.releaseYear || '—'} · рейтинг тайтла:{' '}
                  {formatEpisodeRating(item.rating)}
                </span>
                <span>Жанры: {formatGenres(item)}</span>
              </div>
              <p className="admin-catalog-desc">{(item.description || 'Без описания').slice(0, 200)}</p>
              <div className="admin-row-actions">
                <button type="button" className="admin-btn" onClick={() => openEditAnime(item)}>
                  Редактировать
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => openEpisodesForAnime(item.id)}
                >
                  Серии
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger"
                  onClick={() => handleDeleteAnime(item.id)}
                >
                  Удалить
                </button>
              </div>
            </div>
          ))}
          </div>
        </AdminCollapsibleSection>

        <AdminCollapsibleSection
          title="Серии тайтла"
          sectionId="catalog-episodes-section"
          isOpen={episodesSectionOpen}
          onOpenChange={setEpisodesSectionOpen}
        >
          <div className="admin-subpanel admin-episodes-layout">
            <div className="admin-episodes-toolbar">
              <div className="admin-select-row admin-episodes-select">
                <label>
                  Тайтл
                  <select
                    value={episodeAnimeId}
                    onChange={(e) => {
                      setEpisodeAnimeId(e.target.value)
                      resetEpisodeForm()
                    }}
                  >
                    <option value="">Выберите тайтл</option>
                    {animeList.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <button
                type="button"
                className="admin-btn"
                disabled={!episodeAnimeId}
                onClick={openCreateEpisode}
              >
                + Новая серия
              </button>
            </div>

            {!episodeAnimeId ? (
              <p className="admin-hint">Выберите тайтл, чтобы увидеть список серий.</p>
            ) : null}

            {episodeAnimeId ? (
              <div className="admin-episodes-list-block">
                <p className="admin-episodes-list-caption">
                  {episodes.length > 0
                    ? `${episodes.length} серий · нажмите строку или «Изменить»`
                    : 'Серий пока нет — создайте первую'}
                </p>
                <div className="admin-table-wrap">
                  <table className="admin-table admin-episodes-table">
                    <thead>
                      <tr>
                        <th>№</th>
                        <th>Название</th>
                        <th>Видео</th>
                        <th>Карточка</th>
                        <th>Рейтинг</th>
                        <th aria-label="Действия" />
                      </tr>
                    </thead>
                    <tbody>
                      {episodes.map((ep) => {
                        const isActive = isSameEpisodeId(editingEpisodeId, ep.id) && episodeEditorOpen
                        return (
                          <tr
                            key={ep.id}
                            className={[
                              'admin-episode-table-row',
                              isActive ? 'admin-table-row-editing' : '',
                              'admin-episode-table-row-clickable',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            onClick={() => openEditEpisode(ep)}
                          >
                            <td>{ep.number}</td>
                            <td>{ep.title || '—'}</td>
                            <td>
                              <span
                                className={
                                  ep.videoUrl
                                    ? 'admin-episode-badge admin-episode-badge-ok'
                                    : 'admin-episode-badge'
                                }
                              >
                                {ep.videoUrl ? 'есть' : 'нет'}
                              </span>
                            </td>
                            <td>
                              <span
                                className={
                                  ep.cardImageUrl
                                    ? 'admin-episode-badge admin-episode-badge-ok'
                                    : 'admin-episode-badge'
                                }
                              >
                                {ep.cardImageUrl ? 'есть' : 'нет'}
                              </span>
                            </td>
                            <td>{formatEpisodeRating(ep.averageRating)}</td>
                            <td className="admin-episode-table-actions" onClick={(e) => e.stopPropagation()}>
                              <div className="admin-row-actions">
                                <button
                                  type="button"
                                  className="admin-btn admin-btn-secondary admin-btn-compact"
                                  onClick={() => openEditEpisode(ep)}
                                >
                                  Изменить
                                </button>
                                <button
                                  type="button"
                                  className="admin-btn admin-btn-danger admin-btn-compact"
                                  onClick={() => handleDeleteEpisode(ep.id)}
                                >
                                  Удалить
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {episodeEditorOpen && episodeAnimeId ? (
              <EpisodeEditorPanel
                header={getEpisodeEditorHeader()}
                episodeForm={episodeForm}
                setEpisodeForm={setEpisodeForm}
                editingEpisodeId={editingEpisodeId}
                episodeAnimeId={episodeAnimeId}
                videoUploading={videoUploading}
                cardUploading={cardUploading}
                videoFileInputRef={videoFileInputRef}
                cardFileInputRef={cardFileInputRef}
                onClose={resetEpisodeForm}
                onSubmit={handleSaveEpisode}
                onVideoFile={handleVideoFile}
                onCardFile={handleCardTemplateFile}
                formatFileSize={formatFileSize}
                maxVideoBytes={MAX_VIDEO_UPLOAD_BYTES}
                getVideoLinkHelp={getVideoLinkHelp}
                isPlayableInHtml5Video={isPlayableInHtml5Video}
                resolveMediaUrl={resolveMediaUrl}
              />
            ) : episodeAnimeId && episodes.length > 0 ? (
              <p className="admin-hint admin-episodes-pick-hint">
                Выберите серию в таблице или нажмите «+ Новая серия».
              </p>
            ) : null}
          </div>
        </AdminCollapsibleSection>

      </article>
    </div>
  )
}

export default CatalogAdminPanel
