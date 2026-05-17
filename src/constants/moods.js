export const MOOD_OPTIONS = [
  { key: 'весёлое', emoji: '😄', hint: 'Лёгкие и жизнерадостные истории поднимут настроение.' },
  { key: 'грустное', emoji: '😢', hint: 'Трогательные и сдержанные сюжеты для спокойного вечера.' },
  { key: 'вдохновляющее', emoji: '✨', hint: 'Истории о мечте, росте и преодолении трудностей.' },
  { key: 'романтичное', emoji: '💕', hint: 'Чувственные линии и тёплые отношения между героями.' },
  { key: 'страшное', emoji: '👻', hint: 'Напряжение, мистика и атмосфера тревоги.' },
  { key: 'эпичное', emoji: '⚔️', hint: 'Масштабные битвы и судьбоносные события.' },
  { key: 'расслабляющее', emoji: '🌿', hint: 'Спокойный темп без лишнего напряжения.' },
  { key: 'трогательное', emoji: '🥹', hint: 'Эмоциональные моменты, к которым хочется вернуться.' },
  { key: 'загадочное', emoji: '🔮', hint: 'Интриги, секреты и неожиданные повороты.' },
  { key: 'приключенческое', emoji: '🧭', hint: 'Путешествия, открытия и дух исследования.' },
]

const ALLOWED_MOOD_KEYS = MOOD_OPTIONS.map((item) => item.key)

export function getMoodOption(key) {
  return MOOD_OPTIONS.find((item) => item.key === key) || null
}

export function parseAnimeMoodTags(value) {
  if (!value) {
    return []
  }

  let list = value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) {
      return []
    }
    try {
      const parsed = JSON.parse(trimmed)
      list = Array.isArray(parsed) ? parsed : trimmed.split(',')
    } catch {
      list = trimmed.split(',')
    }
  }

  if (!Array.isArray(list)) {
    return []
  }

  const normalized = list.map((item) => String(item).trim()).filter(Boolean)
  return [...new Set(normalized.filter((mood) => ALLOWED_MOOD_KEYS.includes(mood)))]
}
