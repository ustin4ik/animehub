function EpisodeEditorPanel({
  header,
  episodeForm,
  setEpisodeForm,
  editingEpisodeId,
  episodeAnimeId,
  videoUploading,
  cardUploading,
  videoFileInputRef,
  cardFileInputRef,
  onClose,
  onSubmit,
  onVideoFile,
  onCardFile,
  formatFileSize,
  maxVideoBytes,
  getVideoLinkHelp,
  isPlayableInHtml5Video,
  resolveMediaUrl,
}) {
  const hasVideo = Boolean(episodeForm.videoUrl?.trim())
  const hasCard = Boolean(episodeForm.cardImageUrl)
  const isSaved = Boolean(editingEpisodeId)

  return (
    <div id="catalog-episode-editor" className="admin-episode-editor">
      <div className="admin-episode-editor-header">
        <div>
          <h3 className="admin-episode-editor-title">{header.title}</h3>
          <p className="admin-hint admin-episode-editor-subtitle">{header.subtitle}</p>
        </div>
        <button type="button" className="admin-btn admin-btn-secondary admin-btn-compact" onClick={onClose}>
          Закрыть
        </button>
      </div>

      <ul className="admin-episode-status" aria-label="Статус серии">
        <li className={isSaved ? 'admin-episode-status-item admin-episode-status-item-ok' : ''}>
          В каталоге: {isSaved ? 'да' : 'сохраните серию'}
        </li>
        <li className={hasVideo ? 'admin-episode-status-item admin-episode-status-item-ok' : ''}>
          Видео: {hasVideo ? 'добавлено' : 'нужно'}
        </li>
        <li className={hasCard ? 'admin-episode-status-item admin-episode-status-item-ok' : ''}>
          Карточка: {hasCard ? 'загружена' : 'по желанию'}
        </li>
      </ul>

      <form
        id="catalog-episode-fields-form"
        className="admin-form admin-episode-editor-form"
        noValidate
        onSubmit={onSubmit}
      >
        <section className="admin-episode-step">
          <h4 className="admin-episode-step-title">
            <span className="admin-episode-step-num">1</span>
            Основное
          </h4>
          <div className="admin-form-grid">
            <label>
              № серии *
              <input
                type="number"
                min="1"
                step="1"
                value={episodeForm.number}
                onChange={(e) => setEpisodeForm((p) => ({ ...p, number: e.target.value }))}
              />
            </label>
            <label>
              Название серии
              <input
                value={episodeForm.title}
                onChange={(e) => setEpisodeForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Необязательно"
              />
            </label>
          </div>
        </section>

        <section className="admin-episode-step">
          <h4 className="admin-episode-step-title">
            <span className="admin-episode-step-num">2</span>
            Видео
          </h4>
          <p className="admin-hint">Загрузите файл или вставьте прямую ссылку на mp4 / webm / mkv.</p>
          <div className="admin-card-upload-row">
            <input
              ref={videoFileInputRef}
              type="file"
              className="admin-file-input-hidden"
              accept="video/mp4,video/webm,video/x-matroska,.mp4,.webm,.mkv"
              onChange={onVideoFile}
            />
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              disabled={videoUploading}
              onClick={() => videoFileInputRef.current?.click()}
            >
              {videoUploading ? 'Загрузка…' : 'Выбрать видеофайл'}
            </button>
            <span className="admin-hint">до {formatFileSize(maxVideoBytes)}</span>
          </div>
          {videoUploading ? (
            <p className="admin-hint">Загрузка видео… Крупные файлы могут занять несколько минут.</p>
          ) : null}
          <label>
            URL видео
            <input
              value={episodeForm.videoUrl}
              onChange={(e) => setEpisodeForm((p) => ({ ...p, videoUrl: e.target.value }))}
              placeholder="/uploads/videos/....mkv"
            />
          </label>
          {episodeForm.videoUrl.trim() && getVideoLinkHelp(episodeForm.videoUrl) ? (
            <p className="admin-hint admin-hint-warning">{getVideoLinkHelp(episodeForm.videoUrl)}</p>
          ) : null}
          {episodeForm.videoUrl.trim() && isPlayableInHtml5Video(episodeForm.videoUrl) ? (
            <video
              className="admin-episode-video-preview"
              key={resolveMediaUrl(episodeForm.videoUrl)}
              src={resolveMediaUrl(episodeForm.videoUrl)}
              controls
              playsInline
              preload="metadata"
            />
          ) : null}
        </section>

        <section className={`admin-episode-step${isSaved ? '' : ' admin-episode-step-muted'}`}>
          <h4 className="admin-episode-step-title">
            <span className="admin-episode-step-num">3</span>
            Карточка для зрителей
          </h4>
          {!isSaved ? (
            <p className="admin-hint admin-hint-warning">
              Сначала сохраните серию (кнопка внизу) — затем станет доступна загрузка изображения.
              Карточку получают после просмотра от 70%.
            </p>
          ) : (
            <p className="admin-hint">
              Награда за просмотр от 70%. Поля можно менять и перезагружать картинку.
            </p>
          )}
          <div className="admin-form-grid">
            <label>
              Название на карточке
              <input
                value={episodeForm.cardTitle}
                onChange={(e) => setEpisodeForm((p) => ({ ...p, cardTitle: e.target.value }))}
                placeholder="Если пусто — из названия серии"
              />
            </label>
            <label>
              Цитата
              <input
                value={episodeForm.cardQuote}
                onChange={(e) => setEpisodeForm((p) => ({ ...p, cardQuote: e.target.value }))}
                placeholder="Необязательно"
              />
            </label>
          </div>
          <div className="admin-card-upload-row">
            <input
              ref={cardFileInputRef}
              type="file"
              className="admin-file-input-hidden"
              accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
              onChange={onCardFile}
            />
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              disabled={cardUploading || !isSaved}
              onClick={() => cardFileInputRef.current?.click()}
            >
              {cardUploading ? 'Загрузка…' : 'Загрузить изображение'}
            </button>
          </div>
          {cardUploading ? <p className="admin-hint">Загрузка карточки…</p> : null}
          {episodeForm.cardImageUrl ? (
            <img
              className="admin-episode-card-preview"
              src={resolveMediaUrl(episodeForm.cardImageUrl)}
              alt="Превью карточки"
            />
          ) : null}
        </section>

        <footer className="admin-episode-editor-footer">
          <button
            type="submit"
            className="admin-btn admin-btn-save-episode"
            disabled={!episodeAnimeId || videoUploading}
          >
            {editingEpisodeId ? 'Сохранить изменения' : 'Сохранить серию'}
          </button>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
            Отмена
          </button>
          {videoUploading ? (
            <p className="admin-hint admin-hint-save-wait">
              Дождитесь окончания загрузки видео, затем сохраните.
            </p>
          ) : null}
        </footer>
      </form>
    </div>
  )
}

export default EpisodeEditorPanel
