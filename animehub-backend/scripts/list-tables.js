const { sequelize } = require('../database/index')

async function main() {
  const [rows] = await sequelize.query(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  )

  if (rows.length === 0) {
    console.log('Таблиц пока нет. Запустите: npm run db:sync')
  } else {
    console.log('Таблицы в animehub.sqlite:')
    rows.forEach((row) => console.log(`  - ${row.name}`))
  }

  await sequelize.close()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
