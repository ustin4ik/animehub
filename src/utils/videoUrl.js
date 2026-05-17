const PLATFORM_HOSTS = [
  { pattern: /(^|\.)vk\.com|vkvideo\.ru|vk\.ru/i, name: 'ВКонтакте' },
  { pattern: /youtube\.com|youtu\.be/i, name: 'YouTube' },
  { pattern: /rutube\.ru/i, name: 'Rutube' },
  { pattern: /dzen\.ru|zen\.yandex/i, name: 'Дзен' },
  { pattern: /tiktok\.com/i, name: 'TikTok' },
  { pattern: /instagram\.com/i, name: 'Instagram' },
]

export function detectVideoLinkType(url) {
  if (!url || !String(url).trim()) {
    return 'empty'
  }

  const value = String(url).trim()

  if (value.includes('/uploads/videos/')) {
    return 'uploaded'
  }

  if (/\.(mp4|webm|mkv)(\?|#|$)/i.test(value)) {
    return 'direct'
  }

  for (const platform of PLATFORM_HOSTS) {
    if (platform.pattern.test(value)) {
      return 'platform'
    }
  }

  if (value.startsWith('http://') || value.startsWith('https://')) {
    return 'external'
  }

  return 'relative'
}

export function isPlayableInHtml5Video(url) {
  const type = detectVideoLinkType(url)
  return type === 'uploaded' || type === 'direct' || type === 'relative'
}

export function getVideoLinkHelp(url) {
  const type = detectVideoLinkType(url)

  if (type === 'empty') {
    return 'Видео не указано.'
  }

  if (type === 'platform') {
    return (
      'Это ссылка на страницу соцсети (VK Shorts, YouTube и т.п.), а не на файл видео. ' +
      'Такие ссылки нельзя вставить в обычный плеер: сайт не отдаёт прямой .mp4. ' +
      'Загрузите файл через поле «Видеофайл» в админке (mp4, webm или mkv).'
    )
  }

  if (type === 'external') {
    return (
      'Внешняя ссылка, скорее всего, не ведёт напрямую к файлу .mp4/.webm/.mkv. ' +
      'Скопируйте прямую ссылку на видеофайл или загрузите файл через админку.'
    )
  }

  return null
}
