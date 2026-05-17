export const CARD_WIDTH = 120
export const CARD_HEIGHT = 74
export const MIN_CARD_SCALE = 0.5
export const MAX_CARD_SCALE = 2

export function normalizeCardScale(value) {
  const scale = Number(value)
  if (!Number.isFinite(scale) || scale <= 0) {
    return 1
  }
  return Math.min(MAX_CARD_SCALE, Math.max(MIN_CARD_SCALE, scale))
}

export function getCardPixelSize(scale) {
  const safeScale = normalizeCardScale(scale)
  return {
    width: CARD_WIDTH * safeScale,
    height: CARD_HEIGHT * safeScale,
  }
}

export function isCardMountedOnProfile(card) {
  return card?.isMountedOnProfile === true || card?.isMountedOnProfile === 1
}
