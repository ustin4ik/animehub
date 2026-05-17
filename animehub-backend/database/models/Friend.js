const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')

const Friend = sequelize.define(
  'Friend',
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
    friendId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: 'id',
      },
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'pending',
      validate: {
        isIn: [['pending', 'accepted', 'declined']],
      },
    },
  },
  {
    timestamps: true,
    updatedAt: false,
    indexes: [
      { unique: true, fields: ['userId', 'friendId'] },
      { fields: ['userId'] },
      { fields: ['friendId'] },
    ],
  },
)

Friend.belongsTo(User, { as: 'user', foreignKey: 'userId' })
Friend.belongsTo(User, { as: 'friend', foreignKey: 'friendId' })

User.belongsToMany(User, {
  as: 'Friends',
  through: Friend,
  foreignKey: 'userId',
  otherKey: 'friendId',
})

User.hasMany(Friend, { as: 'SentRequests', foreignKey: 'userId' })
User.hasMany(Friend, { as: 'ReceivedRequests', foreignKey: 'friendId' })

module.exports = Friend
