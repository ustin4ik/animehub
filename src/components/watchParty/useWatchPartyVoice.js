import { useEffect, useRef, useState } from 'react'
import { connectWatchSocket, emitVoiceSignal } from '../../api/watchSocket'

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }]

function useWatchPartyVoice({ enabled, currentUserId, peerUserId, isInitiator }) {
  const [voiceError, setVoiceError] = useState('')
  const [isVoiceActive, setIsVoiceActive] = useState(false)
  const peerRef = useRef(null)
  const localStreamRef = useRef(null)
  const remoteAudioRef = useRef(null)

  function closePeer() {
    if (peerRef.current) {
      peerRef.current.onicecandidate = null
      peerRef.current.ontrack = null
      peerRef.current.close()
      peerRef.current = null
    }
  }

  function stopLocalStream() {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop())
      localStreamRef.current = null
    }
  }

  function stopVoice() {
    closePeer()
    stopLocalStream()
    setIsVoiceActive(false)
  }

  async function createPeerConnection() {
    const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS })
    peerRef.current = peer

    peer.onicecandidate = (event) => {
      if (!event.candidate || !peerUserId) {
        return
      }
      emitVoiceSignal('ice', event.candidate)
    }

    peer.ontrack = (event) => {
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = event.streams[0]
      }
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        peer.addTrack(track, localStreamRef.current)
      })
    }

    return peer
  }

  async function startVoice() {
    if (!currentUserId || !peerUserId) {
      setVoiceError('Дождитесь второго участника')
      return
    }

    setVoiceError('')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      localStreamRef.current = stream
      setIsVoiceActive(true)

      if (isInitiator) {
        const peer = await createPeerConnection()
        const offer = await peer.createOffer()
        await peer.setLocalDescription(offer)
        emitVoiceSignal('offer', offer)
      }
    } catch (mediaError) {
      setVoiceError('Не удалось получить доступ к микрофону')
      stopVoice()
    }
  }

  useEffect(() => {
    if (!enabled || !peerUserId) {
      stopVoice()
      return undefined
    }

    const activeSocket = connectWatchSocket()

    async function handleVoiceSignal(payload) {
      if (!payload || payload.fromUserId === currentUserId) {
        return
      }

      try {
        if (payload.type === 'offer') {
          if (!localStreamRef.current) {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
            localStreamRef.current = stream
            setIsVoiceActive(true)
          }

          const peer = await createPeerConnection()
          await peer.setRemoteDescription(payload.data)
          const answer = await peer.createAnswer()
          await peer.setLocalDescription(answer)
          emitVoiceSignal('answer', answer)
        }

        if (payload.type === 'answer' && peerRef.current) {
          await peerRef.current.setRemoteDescription(payload.data)
        }

        if (payload.type === 'ice' && peerRef.current && payload.data) {
          await peerRef.current.addIceCandidate(payload.data)
        }
      } catch (signalError) {
        setVoiceError('Ошибка голосового соединения')
      }
    }

    activeSocket.on('voiceSignal', handleVoiceSignal)

    return () => {
      activeSocket.off('voiceSignal', handleVoiceSignal)
      stopVoice()
    }
  }, [enabled, currentUserId, peerUserId, isInitiator])

  return {
    voiceError,
    isVoiceActive,
    remoteAudioRef,
    startVoice,
    stopVoice,
  }
}

export default useWatchPartyVoice
