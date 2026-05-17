import { useEffect, useRef, useState } from 'react'
import {
  connectWatchSocket,
  emitWatchPause,
  emitWatchPlay,
  emitWatchSeek,
} from '../../api/watchSocket'

function applyTime(video, time) {
  if (time === undefined || time === null || Number.isNaN(Number(time))) {
    return false
  }

  const nextTime = Math.max(0, Number(time))
  if (Math.abs(video.currentTime - nextTime) <= 0.35) {
    return false
  }

  video.currentTime = nextTime
  return true
}

function applyPlaybackState(video, isPlaying) {
  if (isPlaying) {
    return video.play().catch(() => false)
  }
  video.pause()
  return Promise.resolve(true)
}

function whenVideoReady(video, callback) {
  if (video.readyState >= 1) {
    callback()
    return
  }

  video.addEventListener('loadedmetadata', callback, { once: true })
}

export default function useWatchPartySync({ videoElement, watchRoom, currentUserId, enabled }) {
  const isApplyingRemoteRef = useRef(false)
  const hostSeekTimerRef = useRef(null)
  const [needsPlayUnlock, setNeedsPlayUnlock] = useState(false)
  const isHost =
    Boolean(watchRoom?.creator?.id) &&
    Number(watchRoom.creator.id) === Number(currentUserId)

  useEffect(() => {
    if (!enabled || !watchRoom?.id || !videoElement) {
      return undefined
    }

    const video = videoElement
    const watchSocket = connectWatchSocket()

    function beginRemoteApply() {
      isApplyingRemoteRef.current = true
    }

    function endRemoteApply() {
      window.setTimeout(() => {
        isApplyingRemoteRef.current = false
      }, 200)
    }

    function syncRemotePlayback(currentTime, isPlaying) {
      whenVideoReady(video, () => {
        beginRemoteApply()

        const didSeek = applyTime(video, currentTime)

        function finishSync() {
          applyPlaybackState(video, isPlaying).then((played) => {
            if (isPlaying && played === false) {
              setNeedsPlayUnlock(true)
            } else {
              setNeedsPlayUnlock(false)
            }
            endRemoteApply()
          })
        }

        if (!didSeek) {
          finishSync()
          return
        }

        let finished = false

        function finish() {
          if (finished) {
            return
          }
          finished = true
          video.removeEventListener('seeked', finish)
          finishSync()
        }

        video.addEventListener('seeked', finish)
        window.setTimeout(finish, 600)
      })
    }

    function onRoomState(state) {
      if (Number(state?.watchRoomId) !== Number(watchRoom.id)) {
        return
      }

      syncRemotePlayback(state.currentTime, Boolean(state.isPlaying))
    }

    function onPlay(payload) {
      if (isHost || Number(payload?.fromUserId) === Number(currentUserId)) {
        return
      }

      syncRemotePlayback(payload.currentTime, true)
    }

    function onPause(payload) {
      if (isHost || Number(payload?.fromUserId) === Number(currentUserId)) {
        return
      }

      syncRemotePlayback(payload.currentTime, false)
    }

    function onSeek(payload) {
      if (isHost || Number(payload?.fromUserId) === Number(currentUserId)) {
        return
      }

      syncRemotePlayback(payload.currentTime, Boolean(payload.isPlaying))
    }

    function onHostPlay() {
      if (!isHost || isApplyingRemoteRef.current) {
        return
      }
      emitWatchPlay({ currentTime: video.currentTime })
    }

    function onHostPause() {
      if (!isHost || isApplyingRemoteRef.current) {
        return
      }
      emitWatchPause({ currentTime: video.currentTime })
    }

    function onHostSeeked() {
      if (!isHost || isApplyingRemoteRef.current) {
        return
      }

      if (hostSeekTimerRef.current) {
        clearTimeout(hostSeekTimerRef.current)
      }

      hostSeekTimerRef.current = window.setTimeout(() => {
        emitWatchSeek({
          currentTime: video.currentTime,
          isPlaying: !video.paused,
        })
      }, 250)
    }

    watchSocket.on('roomState', onRoomState)
    watchSocket.on('play', onPlay)
    watchSocket.on('pause', onPause)
    watchSocket.on('seek', onSeek)

    if (isHost) {
      video.addEventListener('play', onHostPlay)
      video.addEventListener('pause', onHostPause)
      video.addEventListener('seeked', onHostSeeked)
    } else {
      syncRemotePlayback(watchRoom.currentTime, Boolean(watchRoom.isPlaying))
    }

    return () => {
      setNeedsPlayUnlock(false)

      if (hostSeekTimerRef.current) {
        clearTimeout(hostSeekTimerRef.current)
      }

      watchSocket.off('roomState', onRoomState)
      watchSocket.off('play', onPlay)
      watchSocket.off('pause', onPause)
      watchSocket.off('seek', onSeek)

      if (isHost) {
        video.removeEventListener('play', onHostPlay)
        video.removeEventListener('pause', onHostPause)
        video.removeEventListener('seeked', onHostSeeked)
      }
    }
  }, [
    enabled,
    watchRoom?.id,
    watchRoom?.creator?.id,
    watchRoom?.currentTime,
    watchRoom?.isPlaying,
    currentUserId,
    isHost,
    videoElement,
  ])

  function unlockPlayback() {
    if (!videoElement || !watchRoom) {
      return
    }

    whenVideoReady(videoElement, () => {
      applyTime(videoElement, watchRoom.currentTime)
      applyPlaybackState(videoElement, Boolean(watchRoom.isPlaying)).then((played) => {
        if (played !== false) {
          setNeedsPlayUnlock(false)
        }
      })
    })
  }

  return { isHost, needsPlayUnlock, unlockPlayback }
}
