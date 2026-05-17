const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')
const Episode = require('./Episode')

const Card = sequelize.define(
  'Card',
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
    imageUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    quote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    receivedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    isMountedOnProfile: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    profileX: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    profileY: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    profileRotation: {
      type: DataTypes.FLOAT,
      allowNull: true,
      defaultValue: 0,
    },
    profileZ: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 1,
    },
    profileScale: {
      type: DataTypes.FLOAT,
      allowNull: true,
      defaultValue: 1,
    },
  },
  {
    timestamps: false,
    indexes: [{ unique: true, fields: ['userId', 'episodeId'] }],
  },
)

Card.belongsTo(User, { foreignKey: 'userId' })
Card.belongsTo(Episode, { foreignKey: 'episodeId' })
User.hasMany(Card, { foreignKey: 'userId' })
Episode.hasMany(Card, { foreignKey: 'episodeId' })

module.exports = Card
