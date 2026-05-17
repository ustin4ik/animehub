const sequelize = require('./database')
const User = require('./models/User')
const Profile = require('./models/Profile')
const Friend = require('./models/Friend')
const Anime = require('./models/Anime')
const Genre = require('./models/Genre')
const AnimeGenre = require('./models/AnimeGenre')
const Episode = require('./models/Episode')
const EpisodeRating = require('./models/EpisodeRating')
const Card = require('./models/Card')
const UserEpisodeWatch = require('./models/UserEpisodeWatch')
const Review = require('./models/Review')
const ToplistItem = require('./models/ToplistItem')
const SupportMessage = require('./models/SupportMessage')
const WatchRoom = require('./models/WatchRoom')
const AdminLog = require('./models/AdminLog')
const Notification = require('./models/Notification')
const ChatMessage = require('./models/ChatMessage')
const UserTierList = require('./models/UserTierList')
const UserTierListEntry = require('./models/UserTierListEntry')

async function initDatabase() {
  await sequelize.sync({ force: false })
}

module.exports = {
  sequelize,
  User,
  Profile,
  Friend,
  Anime,
  Genre,
  AnimeGenre,
  Episode,
  EpisodeRating,
  Card,
  UserEpisodeWatch,
  Review,
  ToplistItem,
  SupportMessage,
  WatchRoom,
  AdminLog,
  Notification,
  ChatMessage,
  UserTierList,
  UserTierListEntry,
  initDatabase,
}
