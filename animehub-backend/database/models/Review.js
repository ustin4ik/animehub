const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const User = require('./User')
const Anime = require('./Anime')

const Review = sequelize.define(
  'Review',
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
    animeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Anime,
        key: 'id',
      },
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
        max: 5,
      },
    },
    text: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    updatedAt: false,
    indexes: [
      { unique: true, fields: ['userId', 'animeId'] },
      { fields: ['animeId'] },
    ],
  },
)

Review.belongsTo(User, { foreignKey: 'userId' })
Review.belongsTo(Anime, { foreignKey: 'animeId' })
User.hasMany(Review, { foreignKey: 'userId' })
Anime.hasMany(Review, { foreignKey: 'animeId' })

module.exports = Review
