require('dotenv').config()
const { Op } = require('sequelize')
const {
  sequelize,
  User,
  Profile,
  Friend,
  Card,
  Review,
  ToplistItem,
  SupportMessage,
  WatchRoom,
  AdminLog,
} = require('../database')

const loginOrEmail = process.argv[2]

if (!loginOrEmail) {
  console.log('Использование: node scripts/reset-user.js <login или email>')
  process.exit(1)
}

async function main() {
  const user = await User.findOne({
    where: {
      [Op.or]: [{ login: loginOrEmail }, { email: loginOrEmail }],
    },
  })

  if (!user) {
    console.log('Пользователь не найден')
    await sequelize.close()
    process.exit(0)
  }

  const userId = user.id

  await sequelize.transaction(async (transaction) => {
    await Profile.destroy({ where: { userId }, transaction })
    await Friend.destroy({
      where: { [Op.or]: [{ userId }, { friendId: userId }] },
      transaction,
    })
    await Card.destroy({ where: { userId }, transaction })
    await Review.destroy({ where: { userId }, transaction })
    await ToplistItem.destroy({ where: { userId }, transaction })
    await SupportMessage.destroy({ where: { userId }, transaction })
    await WatchRoom.destroy({ where: { creatorId: userId }, transaction })
    await AdminLog.destroy({ where: { adminId: userId }, transaction })
    await user.destroy({ transaction })
  })

  console.log(`Пользователь ${loginOrEmail} удалён. Можно зарегистрироваться снова.`)
  await sequelize.close()
}

main().catch(async (error) => {
  console.error(error)
  await sequelize.close()
  process.exit(1)
})
