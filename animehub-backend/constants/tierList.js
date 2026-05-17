const TIER_LEVELS = ['S', 'A', 'B', 'C', 'D', 'E', 'F']

const TIER_SET = new Set(TIER_LEVELS)

function isValidTier(value) {
  return TIER_SET.has(value)
}

module.exports = {
  TIER_LEVELS,
  TIER_SET,
  isValidTier,
}
