const { Op } = require('sequelize')
const { User, Friend, ChatMessage } = require('../database')

async function getAdminUserIds() {
  const admins = await User.findAll({
    where: { role: 'admin' },
    attributes: ['id'],
    raw: true,
  })

  return admins.map((item) => item.id)
}

async function purgeAdminFriendships() {
  const adminIds = await getAdminUserIds()

  if (adminIds.length === 0) {
    return { friendshipsRemoved: 0, chatMessagesRemoved: 0 }
  }

  const adminFilter = {
    [Op.or]: [{ userId: { [Op.in]: adminIds } }, { friendId: { [Op.in]: adminIds } }],
  }

  const friendshipsRemoved = await Friend.destroy({ where: adminFilter })

  const chatMessagesRemoved = await ChatMessage.destroy({
    where: {
      [Op.or]: [{ senderId: { [Op.in]: adminIds } }, { receiverId: { [Op.in]: adminIds } }],
    },
  })

  return { friendshipsRemoved, chatMessagesRemoved }
}

module.exports = {
  purgeAdminFriendships,
  getAdminUserIds,
}
