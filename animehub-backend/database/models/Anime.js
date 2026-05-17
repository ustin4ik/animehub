const { DataTypes } = require('sequelize')
const sequelize = require('../database')
const { normalizeMoodTags } = require('../../constants/moods')
const { RELEASE_STATUSES } = require('../../constants/releaseStatus')

const Anime = sequelize.define(
  'Anime',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    releaseYear: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    rating: {
      type: DataTypes.FLOAT,
      defaultValue: 0,
    },
    posterUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        isIn: {
          args: [RELEASE_STATUSES],
        },
      },
    },
    moodTags: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
      get() {
        return normalizeMoodTags(this.getDataValue('moodTags'))
      },
      set(value) {
        this.setDataValue('moodTags', normalizeMoodTags(value))
      },
    },
  },
  {
    timestamps: true,
  },
)

module.exports = Anime
