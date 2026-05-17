require('dotenv').config()
const { Op } = require('sequelize')
const { sequelize, User } = require('../database')

const loginOrEmail = process.argv[2]

if (!loginOrEmail) {
  console.log('Использование: node scripts/make-admin.js <логин или email>')
  console.log('Пример: node scripts/make-admin.js ustin4ik')
  process.exit(1)
}

async function main() {
  await sequelize.authenticate()

  const user = await User.findOne({
    where: {
      [Op.or]: [{ login: loginOrEmail }, { email: loginOrEmail }],
    },
  })

  if (!user) {
    console.log(`Пользователь «${loginOrEmail}» не найден. Сначала зарегистрируйтесь на сайте.`)
    process.exit(1)
  }

  user.role = 'admin'
  await user.save()

  console.log(`Готово: ${user.login} (${user.email}) теперь администратор.`)
  console.log('Обновите страницу каталога (/catalog) — панель управления появится вверху.')

  await sequelize.close()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
