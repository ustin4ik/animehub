const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const Anime = require('./Anime')
const Genre = require('./Genre')

const AnimeGenre = sequelize.define(
  'AnimeGenre',
  {
    animeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: Anime,
        key: 'id',
      },
    },
    genreId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: Genre,
        key: 'id',
      },
    },
  },
  {
    timestamps: false,
  },
)

Anime.belongsToMany(Genre, { through: AnimeGenre, foreignKey: 'animeId', otherKey: 'genreId' })
Genre.belongsToMany(Anime, { through: AnimeGenre, foreignKey: 'genreId', otherKey: 'animeId' })

module.exports = AnimeGenre
