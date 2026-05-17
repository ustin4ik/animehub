const MB = 1024 * 1024
const GB = 1024 * MB

/** Достаточно для полнометражек ~1.5 ГБ с запасом */
const MAX_VIDEO_UPLOAD_BYTES = 2 * GB

const MAX_POSTER_UPLOAD_BYTES = 5 * MB
const MAX_AVATAR_UPLOAD_BYTES = 2 * MB

function formatFileSize(bytes) {
  if (bytes >= GB) {
    const value = bytes / GB
    return `${Number.isInteger(value) ? value : value.toFixed(1)} ГБ`
  }
  if (bytes >= MB) {
    const value = bytes / MB
    return `${Number.isInteger(value) ? value : value.toFixed(0)} МБ`
  }
  return `${bytes} байт`
}

function getVideoFileSizeErrorMessage() {
  return `Файл слишком большой. Максимум для видео: ${formatFileSize(MAX_VIDEO_UPLOAD_BYTES)} (mp4, webm, mkv).`
}

module.exports = {
  MAX_VIDEO_UPLOAD_BYTES,
  MAX_POSTER_UPLOAD_BYTES,
  MAX_AVATAR_UPLOAD_BYTES,
  formatFileSize,
  getVideoFileSizeErrorMessage,
}
