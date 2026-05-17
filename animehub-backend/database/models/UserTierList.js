const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')

const UserTierList = sequelize.define(
  'UserTierList',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      references: {
        model: User,
        key: 'id',
      },
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Мои аниме',
    },
    isPublic: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    timestamps: true,
  },
)

UserTierList.belongsTo(User, { foreignKey: 'userId' })
User.hasOne(UserTierList, { foreignKey: 'userId' })

module.exports = UserTierList
