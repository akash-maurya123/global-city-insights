const axios = require('axios');
const { CITIES, AQI_CATEGORIES } = require('../config/cities');
const CityData = require('../models/CityData');

const OW_API_KEY = process.env.OPENWEATHER_API_KEY;
const EXCHANGE_KEY = process.env.EXCHANGE_API_KEY;

// Fetch weather data from OpenWeatherMap
async function fetchWeather(lat, lon) {
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OW_API_KEY}&units=metric`;
    const res = await axios.get(url, { timeout: 10000 });
    const d = res.data;
    return {
      temperature: Math.round(d.main.temp),
      feelsLike: Math.round(d.main.feels_like),
      humidity: d.main.humidity,
      pressure: d.main.pressure,
      windSpeed: d.wind.speed,
      description: d.weather[0].description,
      icon: d.weather[0].icon
    };
  } catch (err) {
    console.error('Weather fetch error:', err.message);
    return null;
  }
}

// Fetch AQI from OpenWeatherMap Air Pollution API
async function fetchAQI(lat, lon) {
  try {
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OW_API_KEY}`;
    const res = await axios.get(url, { timeout: 10000 });
    const comp = res.data.list[0].components;
    const aqiVal = res.data.list[0].main.aqi;
    return {
      value: aqiVal,
      pm25: comp.pm2_5,
      pm10: comp.pm10,
      no2: comp.no2,
      o3: comp.o3,
      co: comp.co,
      category: AQI_CATEGORIES[aqiVal]?.label || 'Unknown'
    };
  } catch (err) {
    console.error('AQI fetch error:', err.message);
    return null;
  }
}

// Fetch exchange rates relative to INR
async function fetchExchangeRates() {
  try {
    // Using exchangerate-api.com free tier
    const url = `https://v6.exchangerate-api.com/v6/${EXCHANGE_KEY}/latest/INR`;
    const res = await axios.get(url, { timeout: 10000 });
    return res.data.conversion_rates; // rates relative to 1 INR
  } catch (err) {
    console.error('Exchange rate fetch error:', err.message);
    // Fallback: try open.er-api.com (no key needed)
    try {
      const res = await axios.get('https://open.er-api.com/v6/latest/INR', { timeout: 10000 });
      return res.data.rates;
    } catch (e) {
      console.error('Fallback exchange rate error:', e.message);
      return null;
    }
  }
}

// Main fetch function: fetch all city data and store in DB
async function fetchAndStoreAllCities() {
  console.log(`[${new Date().toISOString()}] Starting data fetch for all cities...`);

  const rates = await fetchExchangeRates(); // rates: 1 INR = X foreign currency

  for (const city of CITIES) {
    try {
      const [weather, aqi] = await Promise.all([
        fetchWeather(city.lat, city.lon),
        fetchAQI(city.lat, city.lon)
      ]);

      let currencyData = {
        code: city.currency.code,
        name: city.currency.name,
        rateToINR: null,
        rateToUSD: null
      };

      if (rates) {
        // rates are: 1 INR = X units of foreign currency
        // So: 1 unit foreign = 1/rates[code] INR
        const rateFromINR = rates[city.currency.code];
        if (rateFromINR && rateFromINR > 0) {
          currencyData.rateToINR = parseFloat((1 / rateFromINR).toFixed(4));
        }
        // USD rate
        const usdRate = rates['USD'];
        const cityRate = rates[city.currency.code];
        if (usdRate && cityRate) {
          currencyData.rateToUSD = parseFloat((usdRate / cityRate).toFixed(6));
        }
        // INR is already INR
        if (city.currency.code === 'INR') {
          currencyData.rateToINR = 1;
          currencyData.rateToUSD = rates['USD'] ? parseFloat((1 / rates['USD']).toFixed(6)) : null;
        }
      }

      const cityDoc = new CityData({
        cityId: city.id,
        cityName: city.name,
        country: city.country,
        coordinates: { lat: city.lat, lon: city.lon },
        weather,
        aqi,
        population: city.population,
        currency: currencyData,
        fetchedAt: new Date()
      });

      await cityDoc.save();
      console.log(`  ✓ Saved data for ${city.name}`);
    } catch (err) {
      console.error(`  ✗ Error saving ${city.name}:`, err.message);
    }
  }

  console.log(`[${new Date().toISOString()}] Data fetch complete.`);
}

module.exports = { fetchAndStoreAllCities };
