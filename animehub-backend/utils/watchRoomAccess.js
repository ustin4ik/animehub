const { isAdminRole } = require('./adminFriendship')

function userCanAccessRoom(room, userId, userRole) {
  if (!room || !userId) {
    return false
  }

  if (isAdminRole(userRole)) {
    return true
  }

  return room.creatorId === userId || room.guestId === userId
}

function userIsRoomMember(room, userId) {
  if (!room || !userId) {
    return false
  }

  return room.creatorId === userId || room.guestId === userId
}

function getRoomKey(watchRoomId) {
  return `watch-${watchRoomId}`
}

module.exports = {
  userCanAccessRoom,
  userIsRoomMember,
  getRoomKey,
}
