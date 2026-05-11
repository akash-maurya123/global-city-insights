// 10 Global Cities with coordinates and currency info
const CITIES = [
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    lat: 35.6762,
    lon: 139.6503,
    population: 13960000,
    currency: { code: 'JPY', name: 'Japanese Yen' }
  },
  {
    id: 'new_york',
    name: 'New York',
    country: 'USA',
    lat: 40.7128,
    lon: -74.0060,
    population: 8336817,
    currency: { code: 'USD', name: 'US Dollar' }
  },
  {
    id: 'london',
    name: 'London',
    country: 'UK',
    lat: 51.5074,
    lon: -0.1278,
    population: 8982000,
    currency: { code: 'GBP', name: 'British Pound' }
  },
  {
    id: 'dubai',
    name: 'Dubai',
    country: 'UAE',
    lat: 25.2048,
    lon: 55.2708,
    population: 3331420,
    currency: { code: 'AED', name: 'UAE Dirham' }
  },
  {
    id: 'sydney',
    name: 'Sydney',
    country: 'Australia',
    lat: -33.8688,
    lon: 151.2093,
    population: 5312000,
    currency: { code: 'AUD', name: 'Australian Dollar' }
  },
  {
    id: 'paris',
    name: 'Paris',
    country: 'France',
    lat: 48.8566,
    lon: 2.3522,
    population: 2161000,
    currency: { code: 'EUR', name: 'Euro' }
  },
  {
    id: 'singapore',
    name: 'Singapore',
    country: 'Singapore',
    lat: 1.3521,
    lon: 103.8198,
    population: 5850342,
    currency: { code: 'SGD', name: 'Singapore Dollar' }
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    country: 'India',
    lat: 19.0760,
    lon: 72.8777,
    population: 20667656,
    currency: { code: 'INR', name: 'Indian Rupee' }
  },
  {
    id: 'sao_paulo',
    name: 'São Paulo',
    country: 'Brazil',
    lat: -23.5505,
    lon: -46.6333,
    population: 12325232,
    currency: { code: 'BRL', name: 'Brazilian Real' }
  },
  {
    id: 'nairobi',
    name: 'Nairobi',
    country: 'Kenya',
    lat: -1.2921,
    lon: 36.8219,
    population: 4397073,
    currency: { code: 'KES', name: 'Kenyan Shilling' }
  }
];

// AQI category mapping (OpenWeatherMap uses 1-5 scale)
const AQI_CATEGORIES = {
  1: { label: 'Good', color: '#00e400' },
  2: { label: 'Fair', color: '#ffff00' },
  3: { label: 'Moderate', color: '#ff7e00' },
  4: { label: 'Poor', color: '#ff0000' },
  5: { label: 'Very Poor', color: '#8f3f97' }
};

module.exports = { CITIES, AQI_CATEGORIES };
