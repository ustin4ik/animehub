import { useEffect, useRef, useState } from 'react'
import { connectChatSocket } from '../../api/chatSocket'
import { getToken } from '../../api/tokenStorage'
import {
  getEpisodeWatchProgress,
  updateEpisodeWatchProgress,
} from '../../api/watchProgressApi'
import { pushLocalNotification } from '../../utils/pushLocalNotification'

const PROGRESS_INTERVAL_MS = 12000
const PROGRESS_AWARD_THRESHOLD = 0.7

function getVideoDuration(video) {
  const duration = Number(video?.duration)
  if (!Number.isFinite(duration) || duration <= 0) {
    return null
  }
  return duration
}

export default function useEpisodeWatchProgress({
  episodeId,
  videoElement,
  enabled,
}) {
  const [cardAwarded, setCardAwarded] = useState(false)
  const [cardNotice, setCardNotice] = useState('')
  const shouldSendRef = useRef(true)
  const lastSentAtRef = useRef(0)

  useEffect(() => {
    if (!enabled || !episodeId || !getToken()) {
      return undefined
    }

    let cancelled = false

    async function loadSavedProgress() {
      try {
        const data = await getEpisodeWatchProgress(episodeId)
        if (cancelled) {
          return
        }

        if (data.hasCard) {
          setCardAwarded(true)
        }

        shouldSendRef.current = Boolean(data.shouldSendProgress)

        if (videoElement && data.currentTime > 0 && Number.isFinite(data.currentTime)) {
          const applySeek = () => {
            if (videoElement.readyState >= 1) {
              const maxTime = getVideoDuration(videoElement)
              const nextTime = maxTime
                ? Math.min(data.currentTime, maxTime - 0.5)
                : data.currentTime
              if (nextTime > 0) {
                videoElement.currentTime = nextTime
              }
              return
            }
            videoElement.addEventListener('loadedmetadata', applySeek, { once: true })
          }
          applySeek()
        }
      } catch {
        // прогресс необязателен для просмотра
      }
    }

    loadSavedProgress()

    return () => {
      cancelled = true
    }
  }, [enabled, episodeId, videoElement])

  useEffect(() => {
    if (!enabled || !getToken()) {
      return undefined
    }
    connectChatSocket()
    return undefined
  }, [enabled])

  useEffect(() => {
    if (!enabled || !episodeId || !videoElement || !getToken()) {
      return undefined
    }

    async function sendProgress(force = false) {
      if (!shouldSendRef.current && !force) {
        return
      }

      const duration = getVideoDuration(videoElement)
      const currentTime = Number(videoElement.currentTime)

      if (!duration || !Number.isFinite(currentTime) || currentTime < 0) {
        return
      }

      const progress = currentTime / duration
      if (!force && progress >= PROGRESS_AWARD_THRESHOLD) {
        shouldSendRef.current = false
      }

      const now = Date.now()
      if (!force && now - lastSentAtRef.current < PROGRESS_INTERVAL_MS - 500) {
        return
      }

      lastSentAtRef.current = now

      try {
        const result = await updateEpisodeWatchProgress({
          episodeId,
          currentTime,
          duration,
        })

        if (result.shouldSendProgress === false) {
          shouldSendRef.current = false
        }

        if (result.hasCard) {
          setCardAwarded(true)
        }

        if (result.newlyAwarded || result.awarded) {
          setCardNotice('Вы получили карточку за просмотр серии!')
          const cardTitle = result.card?.title
          pushLocalNotification(
            result.notification || {
              type: 'card_awarded',
              message: cardTitle
                ? `Вы получили карточку «${cardTitle}»`
                : 'Вы получили карточку за просмотр серии!',
              actionUrl: `${window.location.origin}/profile`,
            },
          )
          if (result.card) {
            window.dispatchEvent(
              new CustomEvent('animehub:card-awarded', { detail: result.card }),
            )
          }
        }
      } catch {
        // не блокируем просмотр при сбое сети
      }
    }

    function handleMetadataLoaded() {
      sendProgress(true)
    }

    function handleTimeUpdate() {
      const duration = getVideoDuration(videoElement)
      if (!duration) {
        return
      }

      const progress = videoElement.currentTime / duration
      if (progress >= PROGRESS_AWARD_THRESHOLD) {
        shouldSendRef.current = false
        sendProgress(true)
        return
      }

      const now = Date.now()
      if (now - lastSentAtRef.current >= PROGRESS_INTERVAL_MS) {
        sendProgress(false)
      }
    }

    function handleEnded() {
      sendProgress(true)
    }

    videoElement.addEventListener('loadedmetadata', handleMetadataLoaded)
    videoElement.addEventListener('timeupdate', handleTimeUpdate)
    videoElement.addEventListener('ended', handleEnded)

    const intervalId = window.setInterval(() => {
      sendProgress(false)
    }, PROGRESS_INTERVAL_MS)

    return () => {
      videoElement.removeEventListener('loadedmetadata', handleMetadataLoaded)
      videoElement.removeEventListener('timeupdate', handleTimeUpdate)
      videoElement.removeEventListener('ended', handleEnded)
      window.clearInterval(intervalId)
    }
  }, [enabled, episodeId, videoElement])

  useEffect(() => {
    if (!enabled) {
      setCardAwarded(false)
      setCardNotice('')
      shouldSendRef.current = true
      lastSentAtRef.current = 0
    }
  }, [enabled, episodeId])

  return {
    cardAwarded,
    cardNotice,
  }
}
