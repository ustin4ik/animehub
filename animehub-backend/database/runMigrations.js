const sequelize = require('./database')

async function getTableColumns(tableName) {
  const [rows] = await sequelize.query(`PRAGMA table_info(${tableName});`)
  return rows.map((row) => row.name)
}

async function addColumnIfMissing(tableName, columnName, columnDefinition) {
  const columns = await getTableColumns(tableName)
  if (columns.includes(columnName)) {
    return
  }
  await sequelize.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition};`)
  console.log(`Миграция: ${tableName}.${columnName} добавлена`)
}

async function runMigrations() {
  await addColumnIfMissing('SupportMessages', 'adminReply', 'TEXT')
  await addColumnIfMissing('WatchRooms', 'episodeId', 'INTEGER')
  await addColumnIfMissing('Animes', 'moodTags', "TEXT DEFAULT '[]'")
  await addColumnIfMissing('Episodes', 'averageRating', 'REAL DEFAULT 0')
  await addColumnIfMissing('WatchRooms', 'guestId', 'INTEGER')
  await addColumnIfMissing('Notifications', 'actionUrl', 'TEXT')
  await addColumnIfMissing('WatchRooms', 'isPlaying', 'INTEGER DEFAULT 0')
  await addColumnIfMissing('Cards', 'imageUrl', 'TEXT')
  await addColumnIfMissing('Cards', 'title', 'TEXT')
  await addColumnIfMissing('Cards', 'quote', 'TEXT')
  await addColumnIfMissing('Episodes', 'duration', 'REAL')
  await addColumnIfMissing('Episodes', 'cardImageUrl', 'TEXT')
  await addColumnIfMissing('Episodes', 'cardTitle', 'TEXT')
  await addColumnIfMissing('Episodes', 'cardQuote', 'TEXT')
  await addColumnIfMissing('Cards', 'isMountedOnProfile', 'INTEGER DEFAULT 0')
  await addColumnIfMissing('Cards', 'profileX', 'REAL')
  await addColumnIfMissing('Cards', 'profileY', 'REAL')
  await addColumnIfMissing('Cards', 'profileRotation', 'REAL DEFAULT 0')
  await addColumnIfMissing('Cards', 'profileZ', 'INTEGER DEFAULT 1')
  await addColumnIfMissing('Cards', 'profileScale', 'REAL DEFAULT 1')

  const { purgeAdminRatingsAndRecalculate } = require('../utils/purgeAdminRatings')
  await purgeAdminRatingsAndRecalculate()

  const { purgeAdminFriendships } = require('../utils/purgeAdminFriendships')
  const friendshipCleanup = await purgeAdminFriendships()
  if (friendshipCleanup.friendshipsRemoved > 0 || friendshipCleanup.chatMessagesRemoved > 0) {
    console.log(
      `Очистка связей с админом: друзья — ${friendshipCleanup.friendshipsRemoved}, чат — ${friendshipCleanup.chatMessagesRemoved}`,
    )
  }
}

module.exports = { runMigrations }
