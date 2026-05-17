const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')

const Profile = sequelize.define(
  'Profile',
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
    avatarUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    statusText: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    birthDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
  },
  {
    timestamps: true,
  },
)

Profile.belongsTo(User, { foreignKey: 'userId' })
User.hasOne(Profile, { foreignKey: 'userId' })

module.exports = Profile
