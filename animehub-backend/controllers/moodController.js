const { ALLOWED_MOODS } = require('../constants/moods')

function getMoods(req, res) {
  return res.json(ALLOWED_MOODS)
}

module.exports = {
  getMoods,
}
