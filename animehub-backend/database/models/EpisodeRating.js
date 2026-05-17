const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')
const Episode = require('./Episode')

const EpisodeRating = sequelize.define(
  'EpisodeRating',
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
    episodeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Episode,
        key: 'id',
      },
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
        max: 5,
      },
    },
  },
  {
    timestamps: true,
    updatedAt: false,
    indexes: [
      { unique: true, fields: ['userId', 'episodeId'] },
      { fields: ['episodeId'] },
    ],
  },
)

EpisodeRating.belongsTo(User, { foreignKey: 'userId' })
EpisodeRating.belongsTo(Episode, { foreignKey: 'episodeId' })
User.hasMany(EpisodeRating, { foreignKey: 'userId' })
Episode.hasMany(EpisodeRating, { foreignKey: 'episodeId' })

module.exports = EpisodeRating
