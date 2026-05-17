function forbidAdminRating(req, res) {
  if (req.user?.role === 'admin') {
    return res.status(403).json({ message: 'Администратор не может ставить оценки' })
  }
  return null
}

module.exports = { forbidAdminRating }
