function isAdminRole(role) {
  return role === 'admin'
}

function canUseFriendship(senderRole, targetRole) {
  if (isAdminRole(senderRole) || isAdminRole(targetRole)) {
    return false
  }
  return true
}

module.exports = {
  isAdminRole,
  canUseFriendship,
}
