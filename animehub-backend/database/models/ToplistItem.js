const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')
const Anime = require('./Anime')

const ToplistItem = sequelize.define(
  'ToplistItem',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: 'id',
      },
    },
    animeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Anime,
        key: 'id',
      },
    },
    position: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
        max: 10,
      },
    },
  },
  {
    timestamps: true,
    indexes: [
      { unique: true, fields: ['userId', 'animeId'] },
      { unique: true, fields: ['userId', 'position'] },
    ],
  },
)

ToplistItem.belongsTo(User, { foreignKey: 'userId' })
ToplistItem.belongsTo(Anime, { foreignKey: 'animeId' })
User.hasMany(ToplistItem, { foreignKey: 'userId' })
Anime.hasMany(ToplistItem, { foreignKey: 'animeId' })

module.exports = ToplistItem
