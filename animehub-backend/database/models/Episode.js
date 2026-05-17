const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const Anime = require('./Anime')

const Episode = sequelize.define(
  'Episode',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    animeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Anime,
        key: 'id',
      },
    },
    number: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    videoUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    averageRating: {
      type: DataTypes.FLOAT,
      defaultValue: 0,
    },
    duration: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    cardImageUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    cardTitle: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    cardQuote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    timestamps: false,
    indexes: [{ unique: true, fields: ['animeId', 'number'] }],
  },
)

Episode.belongsTo(Anime, { foreignKey: 'animeId' })
Anime.hasMany(Episode, { foreignKey: 'animeId' })

module.exports = Episode
