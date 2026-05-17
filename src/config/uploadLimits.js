export const MAX_VIDEO_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024
export const MAX_AVATAR_UPLOAD_BYTES = 2 * 1024 * 1024

export const AVATAR_FILE_ACCEPT =
  'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'

export function formatFileSize(bytes) {
  const gb = 1024 * 1024 * 1024
  const mb = 1024 * 1024
  if (bytes >= gb) {
    const value = bytes / gb
    return `${Number.isInteger(value) ? value : value.toFixed(1)} ГБ`
  }
  if (bytes >= mb) {
    const value = bytes / mb
    return `${Number.isInteger(value) ? value : value.toFixed(0)} МБ`
  }
  return `${bytes} байт`
}

export function isVideoFileWithinLimit(file) {
  return file && file.size <= MAX_VIDEO_UPLOAD_BYTES
}

export function getVideoFileSizeErrorMessage() {
  return `Файл слишком большой. Максимум: ${formatFileSize(MAX_VIDEO_UPLOAD_BYTES)} (mp4, webm, mkv).`
}

export function isAvatarFileWithinLimit(file) {
  return file && file.size <= MAX_AVATAR_UPLOAD_BYTES
}

export function getAvatarFileSizeErrorMessage() {
  return `Файл слишком большой. Максимум: ${formatFileSize(MAX_AVATAR_UPLOAD_BYTES)} (jpg, png, webp).`
}
