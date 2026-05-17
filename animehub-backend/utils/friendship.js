const { Op } = require('sequelize')
const { Friend } = require('../database')

async function areFriends(userId, friendId) {
  const friendship = await Friend.findOne({
    where: {
      status: 'accepted',
      [Op.or]: [
        { userId, friendId },
        { userId: friendId, friendId: userId },
      ],
    },
  })

  return Boolean(friendship)
}

function getChatRoomKey(userId, friendId) {
  const ids = [Number(userId), Number(friendId)].sort((a, b) => a - b)
  return `chat:${ids[0]}:${ids[1]}`
}

module.exports = {
  areFriends,
  getChatRoomKey,
}
