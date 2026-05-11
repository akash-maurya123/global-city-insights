require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cron = require('node-cron');
const path = require('path');

const citiesRouter = require('./routes/cities');
const { fetchAndStoreAllCities } = require('./services/dataFetcher');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST']
}));
app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/cities', citiesRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Serve frontend build in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });
}

// ─── MongoDB Connection ───────────────────────────────────────────────────────
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000
    });
    console.log('✓ MongoDB Atlas connected');
  } catch (err) {
    console.error('✗ MongoDB connection error:', err.message);
    process.exit(1);
  }
}

// ─── Cron Job: Fetch data every 30 minutes ───────────────────────────────────
// For demo, you can change to '*/1 * * * *' for every minute
cron.schedule('*/30 * * * *', async () => {
  console.log('⏰ Cron: triggering data refresh...');
  await fetchAndStoreAllCities();
});

// ─── Start ────────────────────────────────────────────────────────────────────
async function start() {
  await connectDB();

  // Fetch data immediately on startup
  console.log('🚀 Fetching initial city data...');
  await fetchAndStoreAllCities();

  app.listen(PORT, () => {
    console.log(`\n🌍 Global City Insights API running on port ${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health`);
    console.log(`   Cities: http://localhost:${PORT}/api/cities\n`);
  });
}

start().catch(console.error);
