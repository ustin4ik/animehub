const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')
const Episode = require('./Episode')

const UserEpisodeWatch = sequelize.define(
  'UserEpisodeWatch',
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
    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    lastProgress: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    lastUpdate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    timestamps: false,
    indexes: [{ unique: true, fields: ['userId', 'episodeId'] }],
  },
)

UserEpisodeWatch.belongsTo(User, { foreignKey: 'userId' })
UserEpisodeWatch.belongsTo(Episode, { foreignKey: 'episodeId' })
User.hasMany(UserEpisodeWatch, { foreignKey: 'userId' })
Episode.hasMany(UserEpisodeWatch, { foreignKey: 'episodeId' })

module.exports = UserEpisodeWatch
