const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')

const AdminLog = sequelize.define(
  'AdminLog',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    adminId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: 'id',
      },
    },
    action: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    targetType: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    targetId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    timestamp: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    timestamps: false,
    indexes: [
      { fields: ['adminId'] },
      { fields: ['targetType', 'targetId'] },
    ],
  },
)

AdminLog.belongsTo(User, { as: 'admin', foreignKey: 'adminId' })
User.hasMany(AdminLog, { as: 'AdminLogs', foreignKey: 'adminId' })

module.exports = AdminLog
