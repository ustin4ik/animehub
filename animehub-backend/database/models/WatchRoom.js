const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const Anime = require('./Anime')
const Episode = require('./Episode')
const User = require('./User')

const WatchRoom = sequelize.define(
  'WatchRoom',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    animeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Anime,
        key: 'id',
      },
    },
    episodeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Episode,
        key: 'id',
      },
    },
    creatorId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: 'id',
      },
    },
    guestId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: User,
        key: 'id',
      },
    },
    currentTime: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    isPlaying: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    timestamps: false,
  },
)

WatchRoom.belongsTo(Anime, { foreignKey: 'animeId' })
WatchRoom.belongsTo(Episode, { foreignKey: 'episodeId' })
WatchRoom.belongsTo(User, { as: 'creator', foreignKey: 'creatorId' })
WatchRoom.belongsTo(User, { as: 'guest', foreignKey: 'guestId' })
Anime.hasMany(WatchRoom, { foreignKey: 'animeId' })
User.hasMany(WatchRoom, { as: 'CreatedRooms', foreignKey: 'creatorId' })

module.exports = WatchRoom
