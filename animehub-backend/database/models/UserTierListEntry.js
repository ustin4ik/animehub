const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const UserTierList = require('./UserTierList')
const Anime = require('./Anime')

const UserTierListEntry = sequelize.define(
  'UserTierListEntry',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    tierListId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: UserTierList,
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
    tier: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    position: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    timestamps: true,
    updatedAt: false,
    indexes: [{ unique: true, fields: ['tierListId', 'animeId'] }],
  },
)

UserTierListEntry.belongsTo(UserTierList, { foreignKey: 'tierListId' })
UserTierListEntry.belongsTo(Anime, { foreignKey: 'animeId' })
UserTierList.hasMany(UserTierListEntry, { foreignKey: 'tierListId', as: 'entries' })

module.exports = UserTierListEntry
