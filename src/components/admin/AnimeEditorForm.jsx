import { useState } from 'react'
import { resolveMediaUrl } from '../../config/env'
import { getMoodOption } from '../../constants/moods'
import { normalizeGenreIds, normalizeMoodTags, toggleMoodTag } from './adminHelpers'

function AnimeEditorForm({
  form,
  setForm,
  editingId,
  genres,
  availableMoods = [],
  onSubmit,
  onCancel,
  onDelete,
  onPosterFile,
  posterUploading,
}) {
  const [genreToAdd, setGenreToAdd] = useState('')
  const posterPreview = resolveMediaUrl(form.posterUrl)

  const selectedGenreIds = normalizeGenreIds(form.genreIds)
  const selectedMoods = normalizeMoodTags(form.moodTags)

  const availableGenres = genres.filter((genre) => !selectedGenreIds.includes(Number(genre.id)))

  function handleMoodToggle(mood) {
    setForm((prev) => ({
      ...prev,
      moodTags: toggleMoodTag(prev.moodTags, mood),
    }))
  }

  function addGenreFromDropdown() {
    const genreId = Number(genreToAdd)
    if (!genreId) {
      return
    }
    setForm((prev) => ({
      ...prev,
      genreIds: normalizeGenreIds([...prev.genreIds, genreId]),
    }))
    setGenreToAdd('')
  }

  function removeGenre(genreId) {
    setForm((prev) => ({
      ...prev,
      genreIds: prev.genreIds.filter((id) => id !== genreId),
    }))
  }

  return (
    <form className="admin-form admin-form-box" onSubmit={onSubmit}>
      <label>
        Название *
        <input
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          required
        />
      </label>
      <label>
        Описание
        <textarea
          rows={4}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
        />
      </label>
      <div className="admin-form-grid">
        <label>
          Год
          <input
            type="number"
            value={form.releaseYear}
            onChange={(e) => setForm((p) => ({ ...p, releaseYear: e.target.value }))}
          />
        </label>
        <label>
          Статус
          <select
            value={form.status}
            onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
          >
            <option value="ongoing">В эфире (онгоинг)</option>
            <option value="movie">Полнометражка (фильм)</option>
            <option value="announced">Скоро выйдет (анонс)</option>
            <option value="released">Полный выход (завершено)</option>
          </select>
        </label>
      </div>

      <label>
        Постер (файл)
        <input type="file" accept="image/*" onChange={onPosterFile} disabled={posterUploading} />
      </label>
      {posterUploading ? <p className="admin-hint">Загрузка постера...</p> : null}
      {posterPreview ? (
        <div
          className="admin-poster-preview"
          style={{ backgroundImage: `url(${posterPreview})` }}
          role="img"
          aria-label="Превью постера"
        />
      ) : null}
      <label>
        URL постера (или загрузите файл выше)
        <input
          value={form.posterUrl}
          onChange={(e) => setForm((p) => ({ ...p, posterUrl: e.target.value }))}
          placeholder="/uploads/posters/... или https://..."
        />
      </label>

      <fieldset className="admin-genre-fieldset">
        <legend>Жанры</legend>
        {genres.length === 0 ? (
          <p className="admin-hint">Сначала создайте жанры в блоке «Управление жанрами» ниже.</p>
        ) : (
          <>
            <div className="admin-genre-dropdown-row">
              <select
                className="admin-inline-select"
                value={genreToAdd}
                onChange={(e) => setGenreToAdd(e.target.value)}
              >
                <option value="">Выберите жанр</option>
                {availableGenres.map((genre) => (
                  <option key={genre.id} value={genre.id}>
                    {genre.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={addGenreFromDropdown}
                disabled={!genreToAdd}
              >
                Добавить
              </button>
            </div>
            {selectedGenreIds.length > 0 ? (
              <div className="admin-selected-genres">
                {selectedGenreIds.map((genreId) => {
                  const genre = genres.find((item) => Number(item.id) === genreId)
                  return (
                    <span key={genreId} className="admin-genre-tag">
                      {genre?.name || `ID ${genreId}`}
                      <button type="button" onClick={() => removeGenre(genreId)} aria-label="Удалить жанр">
                        ×
                      </button>
                    </span>
                  )
                })}
              </div>
            ) : (
              <p className="admin-hint">Жанры не выбраны</p>
            )}
          </>
        )}
      </fieldset>

      <fieldset className="admin-genre-fieldset">
        <legend>Настроения</legend>
        {availableMoods.length === 0 ? (
          <p className="admin-hint">Список настроений недоступен. Проверьте API /api/moods.</p>
        ) : (
          <div className="admin-mood-checkboxes">
            {availableMoods.map((mood) => {
              const moodMeta = getMoodOption(mood)
              return (
                <label key={mood} className="admin-mood-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedMoods.includes(mood)}
                    onChange={() => handleMoodToggle(mood)}
                  />
                  <span className="admin-mood-checkbox-emoji" aria-hidden="true">
                    {moodMeta?.emoji || '🎭'}
                  </span>
                  <span>{mood}</span>
                </label>
              )
            })}
          </div>
        )}
        {selectedMoods.length > 0 ? (
          <p className="admin-hint">Выбрано: {selectedMoods.join(', ')}</p>
        ) : (
          <p className="admin-hint">Настроения не выбраны</p>
        )}
      </fieldset>
      <div className="admin-form-actions">
        <button type="submit" className="admin-btn" disabled={posterUploading}>
          {editingId ? 'Сохранить' : 'Добавить в каталог'}
        </button>
        <button type="button" className="admin-btn admin-btn-secondary" onClick={onCancel}>
          Отмена
        </button>
        {editingId ? (
          <button type="button" className="admin-btn admin-btn-danger" onClick={onDelete}>
            Удалить тайтл
          </button>
        ) : null}
      </div>
    </form>
  )
}

export default AnimeEditorForm
