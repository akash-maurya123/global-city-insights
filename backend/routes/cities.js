const express = require('express');
const router = express.Router();
const CityData = require('../models/CityData');
const { CITIES } = require('../config/cities');

// GET /api/cities - Get latest data for all 10 cities
router.get('/', async (req, res) => {
  try {
    const results = [];

    for (const city of CITIES) {
      const latest = await CityData.findOne({ cityId: city.id })
        .sort({ fetchedAt: -1 })
        .lean();
      if (latest) results.push(latest);
    }

    res.json({
      success: true,
      count: results.length,
      data: results
    });
  } catch (err) {
    console.error('GET /cities error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/cities/:cityId - Get latest data for one city
router.get('/:cityId', async (req, res) => {
  try {
    const latest = await CityData.findOne({ cityId: req.params.cityId })
      .sort({ fetchedAt: -1 })
      .lean();

    if (!latest) {
      return res.status(404).json({ success: false, error: 'City not found' });
    }

    res.json({ success: true, data: latest });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/cities/:cityId/history?days=7 - Get historical trend data
router.get('/:cityId/history', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 7, 15);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Get one reading per hour (group by hour buckets) for trend
    const records = await CityData.find({
      cityId: req.params.cityId,
      fetchedAt: { $gte: since }
    })
      .sort({ fetchedAt: 1 })
      .select('weather.temperature aqi.value fetchedAt')
      .lean();

    // Downsample: keep one record per hour
    const hourly = [];
    let lastHour = null;
    for (const rec of records) {
      const hour = new Date(rec.fetchedAt).setMinutes(0, 0, 0);
      if (hour !== lastHour) {
        hourly.push(rec);
        lastHour = hour;
      }
    }

    res.json({
      success: true,
      cityId: req.params.cityId,
      days,
      count: hourly.length,
      data: hourly
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/cities/refresh - Manually trigger data refresh
router.post('/refresh', async (req, res) => {
  try {
    const { fetchAndStoreAllCities } = require('../services/dataFetcher');
    // Run in background, don't await
    fetchAndStoreAllCities().catch(console.error);
    res.json({ success: true, message: 'Data refresh triggered' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
