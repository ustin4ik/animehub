const PROGRESS_AWARD_THRESHOLD = 0.7
const REAL_TIME_FACTOR = 0.9
const CLIENT_STOP_SENDING_PROGRESS = 0.7

function getEpisodeDurationSeconds(episode) {
  const duration = Number(episode?.duration)
  if (!Number.isFinite(duration) || duration <= 0) {
    return null
  }
  return duration
}

function calculateProgress(currentTime, durationSeconds) {
  if (!durationSeconds || durationSeconds <= 0) {
    return 0
  }
  const progress = Number(currentTime) / durationSeconds
  return Math.min(1, Math.max(0, progress))
}

function getElapsedSeconds(watchRecord) {
  const startedAt = watchRecord?.startedAt ? new Date(watchRecord.startedAt).getTime() : Date.now()
  return (Date.now() - startedAt) / 1000
}

function isWatchEligibleForCard(watchRecord, episode, durationOverride) {
  const durationSeconds =
    Number(durationOverride) > 0 ? Number(durationOverride) : getEpisodeDurationSeconds(episode)
  if (!durationSeconds || !watchRecord) {
    return false
  }

  const progress = Number(watchRecord.lastProgress)
  if (!Number.isFinite(progress) || progress < PROGRESS_AWARD_THRESHOLD) {
    return false
  }

  const elapsedSeconds = getElapsedSeconds(watchRecord)
  const requiredSeconds = durationSeconds * REAL_TIME_FACTOR * PROGRESS_AWARD_THRESHOLD
  return elapsedSeconds >= requiredSeconds
}

module.exports = {
  PROGRESS_AWARD_THRESHOLD,
  REAL_TIME_FACTOR,
  CLIENT_STOP_SENDING_PROGRESS,
  getEpisodeDurationSeconds,
  calculateProgress,
  getElapsedSeconds,
  isWatchEligibleForCard,
}
