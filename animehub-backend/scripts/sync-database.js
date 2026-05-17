const { initDatabase, sequelize } = require('../database/index')

async function main() {
  await initDatabase()
  console.log('Таблицы созданы')
  await sequelize.close()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
