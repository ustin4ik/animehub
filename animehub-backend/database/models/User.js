const { DataTypes } = require('sequelize')
const sequelize = require('../database')

const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    login: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.STRING,
      defaultValue: 'user',
    },
  },
  {
    timestamps: true,
  },
)

User.getFullyWatchedAnime = async function getFullyWatchedAnime(userId) {
  const { getFullyWatchedAnimeList } = require('../../utils/tierListService')
  return getFullyWatchedAnimeList(userId)
}

module.exports = User
