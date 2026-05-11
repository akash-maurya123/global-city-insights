const mongoose = require('mongoose');

const CityDataSchema = new mongoose.Schema({
  cityId: {
    type: String,
    required: true,
    index: true
  },
  cityName: {
    type: String,
    required: true
  },
  country: String,
  coordinates: {
    lat: Number,
    lon: Number
  },
  weather: {
    temperature: Number,       // Celsius
    feelsLike: Number,
    humidity: Number,
    pressure: Number,
    windSpeed: Number,
    description: String,
    icon: String
  },
  aqi: {
    value: Number,             // AQI index 1-5
    pm25: Number,
    pm10: Number,
    no2: Number,
    o3: Number,
    co: Number,
    category: String           // Good, Moderate, Unhealthy, etc.
  },
  population: Number,
  currency: {
    code: String,
    name: String,
    rateToINR: Number,         // How many INR per 1 unit of this currency
    rateToUSD: Number
  },
  fetchedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// TTL index: auto-delete documents older than 15 days
CityDataSchema.index({ fetchedAt: 1 }, { expireAfterSeconds: 15 * 24 * 60 * 60 });

module.exports = mongoose.model('CityData', CityDataSchema);
