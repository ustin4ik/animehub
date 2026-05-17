const { DataTypes } = require('sequelize')
const sequelize = require('../database')

const Genre = sequelize.define(
  'Genre',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
  },
  {
    timestamps: true,
  },
)

module.exports = Genre
