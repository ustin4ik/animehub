function isTierListPublic(value) {
  return value === true || value === 1 || value === '1'
}

function toTierListPublicValue(value) {
  return isTierListPublic(value)
}

module.exports = {
  isTierListPublic,
  toTierListPublicValue,
}
