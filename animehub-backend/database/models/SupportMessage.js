const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')

const SupportMessage = sequelize.define(
  'SupportMessage',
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
    subject: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'new',
      validate: {
        isIn: [['new', 'in_progress', 'resolved']],
      },
    },
    adminReply: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ['userId'] },
      { fields: ['status'] },
    ],
  },
)

SupportMessage.belongsTo(User, { foreignKey: 'userId' })
User.hasMany(SupportMessage, { foreignKey: 'userId' })

module.exports = SupportMessage
