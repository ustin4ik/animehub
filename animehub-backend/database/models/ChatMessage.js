const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')

const ChatMessage = sequelize.define(
  'ChatMessage',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    senderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: 'id',
      },
    },
    receiverId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: 'id',
      },
    },
    text: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 2000],
      },
    },
  },
  {
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ['senderId', 'receiverId'] },
      { fields: ['receiverId', 'senderId'] },
      { fields: ['createdAt'] },
    ],
  },
)

ChatMessage.belongsTo(User, { as: 'sender', foreignKey: 'senderId' })
ChatMessage.belongsTo(User, { as: 'receiver', foreignKey: 'receiverId' })

module.exports = ChatMessage
