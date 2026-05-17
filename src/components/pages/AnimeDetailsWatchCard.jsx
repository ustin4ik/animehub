import { useCallback, useEffect, useRef, useState } from 'react'
import { getWatchRoom } from '../../api/watchApi'
import { resolveMediaUrl } from '../../config/env'
import { getEpisodeDisplayTitle } from '../../utils/episodeFormat'
import { getVideoLinkHelp, isPlayableInHtml5Video } from '../../utils/videoUrl'
import WatchPartyPanel from '../watchParty/WatchPartyPanel'
import '../watchParty/WatchPartyPanel.css'
import useWatchPartySync from '../watchParty/useWatchPartySync'
import useEpisodeWatchProgress from '../watchParty/useEpisodeWatchProgress'
import { getToken } from '../../api/tokenStorage'

function getRoomIdFromUrl() {
  const roomId = Number(new URLSearchParams(window.location.search).get('room'))
  return Number.isFinite(roomId) && roomId > 0 ? roomId : null
}

function AnimeDetailsWatchCard({
  anime,
  activePanel,
  setActivePanel,
  selectedEpisodeId,
  setSelectedEpisodeId,
  currentUserId,
  currentUserLogin,
  initialRoomId,
  adminObserveMode = false,
  trackWatchProgress = true,
  watchSidebarSection,
}) {
  const [watchPartyRoom, setWatchPartyRoom] = useState(null)
  const [roomLeaveAction, setRoomLeaveAction] = useState(null)
  const [videoElement, setVideoElement] = useState(null)
  const videoRef = useRef(null)

  const selectedEpisode =
    anime.episodeList.find((item) => item.id === selectedEpisodeId) || null
  const watchPanelTitle = getEpisodeDisplayTitle(selectedEpisode)
  const rawVideoUrl = selectedEpisode?.videoUrl || ''
  const canPlayVideo = isPlayableInHtml5Video(rawVideoUrl)
  const videoSrc = canPlayVideo && rawVideoUrl ? resolveMediaUrl(rawVideoUrl) : null
  const videoLinkHelp = getVideoLinkHelp(rawVideoUrl)
  const isInWatchParty = Boolean(watchPartyRoom?.id)
  const roomIdFromUrl = getRoomIdFromUrl()
  const showWatchPartyPanel =
    activePanel === 'party' ||
    isInWatchParty ||
    (adminObserveMode && Boolean(initialRoomId || roomIdFromUrl))

  const { isHost: isSyncHost, needsPlayUnlock, unlockPlayback } = useWatchPartySync({
    videoElement,
    watchRoom: watchPartyRoom,
    currentUserId,
    enabled: isInWatchParty && Boolean(videoSrc),
  })
  const isVideoHost = adminObserveMode ? false : isSyncHost
  const showSyncPlayOverlay =
    isInWatchParty && !isVideoHost && Boolean(videoSrc) && needsPlayUnlock

  const isLoggedIn = Boolean(getToken())
  const shouldTrackProgress =
    trackWatchProgress && isLoggedIn && !adminObserveMode && Boolean(selectedEpisodeId) && Boolean(videoSrc)

  const { cardAwarded, cardNotice } = useEpisodeWatchProgress({
    episodeId: selectedEpisodeId,
    videoElement,
    enabled: shouldTrackProgress,
  })

  const showVideoPlayer = true

  const handleWatchPartyRoomChange = useCallback((nextRoom) => {
    setWatchPartyRoom((prev) => {
      const prevId = prev?.id ?? null
      const nextId = nextRoom?.id ?? null
      const prevGuestId = prev?.guest?.id ?? null
      const nextGuestId = nextRoom?.guest?.id ?? null

      if (prevId === nextId && prevGuestId === nextGuestId) {
        return prev
      }

      return nextRoom
    })
  }, [])

  useEffect(() => {
    if (!watchPartyRoom?.episodeId) {
      return
    }

    if (watchPartyRoom.episodeId !== selectedEpisodeId) {
      setSelectedEpisodeId(watchPartyRoom.episodeId)
    }
  }, [watchPartyRoom?.episodeId, selectedEpisodeId, setSelectedEpisodeId])

  useEffect(() => {
    if (!initialRoomId || !anime.episodeList.length) {
      return undefined
    }

    let cancelled = false

    async function preloadRoomEpisode() {
      try {
        const room = await getWatchRoom(initialRoomId)
        if (cancelled || !room?.episodeId) {
          return
        }

        if (room.episodeId !== selectedEpisodeId) {
          setSelectedEpisodeId(room.episodeId)
        }
      } catch {
        // панель комнаты подключится отдельно
      }
    }

    preloadRoomEpisode()

    return () => {
      cancelled = true
    }
  }, [initialRoomId, anime.episodeList, selectedEpisodeId, setSelectedEpisodeId])

  function handleVideoRef(node) {
    videoRef.current = node
    setVideoElement(node)
  }

  return (
    <article className="anime-watch-card">
      <div className="anime-panel-tabs">
        <button
          type="button"
          className={activePanel === 'watch' ? 'is-active' : ''}
          onClick={() => setActivePanel('watch')}
        >
          Просмотр
        </button>
        <button
          type="button"
          className={activePanel === 'party' ? 'is-active' : ''}
          onClick={() => setActivePanel('party')}
        >
          Комната
        </button>
      </div>

      {showVideoPlayer ? (
        <>
          <div className="anime-watch-title-row">
            <h2>{watchPanelTitle}</h2>
            {isInWatchParty && roomLeaveAction && !adminObserveMode ? (
              <button
                type="button"
                className="anime-watch-party-leave-btn anime-watch-party-leave-btn-inline"
                onClick={() => roomLeaveAction.leave()}
                disabled={roomLeaveAction.isBusy}
              >
                {roomLeaveAction.isCreator ? 'Закрыть комнату' : 'Выйти из комнаты'}
              </button>
            ) : null}
          </div>
          {isInWatchParty && !isVideoHost ? (
            <p className="anime-watch-sync-hint">
              {adminObserveMode
                ? 'Режим наблюдения: видео синхронизируется с создателем комнаты'
                : 'Воспроизведением управляет создатель комнаты'}
            </p>
          ) : null}
          {cardNotice ? <p className="anime-watch-card-notice">{cardNotice}</p> : null}
          {cardAwarded && !cardNotice ? (
            <p className="anime-watch-card-notice">Карточка за эту серию уже в вашей коллекции.</p>
          ) : null}
          <div className={`anime-watch-window${isInWatchParty && !isVideoHost ? ' is-guest-sync' : ''}`}>
            {videoSrc ? (
              <>
                <video
                  ref={handleVideoRef}
                  className="anime-watch-video"
                  key={`${selectedEpisodeId}-${videoSrc}`}
                  src={videoSrc}
                  controls={!isInWatchParty || isVideoHost}
                  playsInline
                  preload="metadata"
                />
                {showSyncPlayOverlay ? (
                  <button
                    type="button"
                    className="anime-watch-sync-play-btn"
                    onClick={unlockPlayback}
                  >
                    Запустить синхронизацию
                  </button>
                ) : null}
              </>
            ) : (
              <div className="anime-watch-screen anime-watch-screen-message">
                {isInWatchParty && !selectedEpisodeId
                  ? 'Загрузка серии комнаты…'
                  : anime.episodeList.length === 0
                    ? 'Серии ещё не добавлены'
                    : videoLinkHelp || 'У выбранной серии нет видео'}
              </div>
            )}
          </div>
        </>
      ) : null}

      {activePanel === 'watch' ? watchSidebarSection : null}

      {showWatchPartyPanel ? (
        <WatchPartyPanel
          animeId={anime.id}
          episodeId={selectedEpisodeId}
          currentUserId={currentUserId}
          currentUserLogin={currentUserLogin}
          initialRoomId={initialRoomId}
          isActive={activePanel === 'party' || adminObserveMode || Boolean(watchPartyRoom?.id)}
          adminObserveMode={adminObserveMode}
          onRoomChange={handleWatchPartyRoomChange}
          onLeaveActionChange={setRoomLeaveAction}
        />
      ) : null}
    </article>
  )
}

export default AnimeDetailsWatchCard
