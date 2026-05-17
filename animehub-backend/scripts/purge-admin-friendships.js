require('dotenv').config()
const { sequelize } = require('../database')
const { purgeAdminFriendships, getAdminUserIds } = require('../utils/purgeAdminFriendships')

async function main() {
  const adminIds = await getAdminUserIds()
  console.log(`Найдено админов: ${adminIds.length}`, adminIds.length ? `(id: ${adminIds.join(', ')})` : '')

  const result = await purgeAdminFriendships()
  console.log(`Удалено записей дружбы с админом: ${result.friendshipsRemoved}`)
  console.log(`Удалено сообщений чата с админом: ${result.chatMessagesRemoved}`)

  await sequelize.close()
}

main().catch(async (error) => {
  console.error(error)
  await sequelize.close()
  process.exit(1)
})
