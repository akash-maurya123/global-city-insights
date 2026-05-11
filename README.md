# 🌍 Global City Insights — Real-Time World Dashboard

A full-stack web application that displays live weather, air quality (AQI), currency rates, and population data for 10 global cities on an interactive world map.

---

## 🏗️ Architecture

```
global-city-insights/
├── backend/                # Node.js + Express API
│   ├── config/
│   │   └── cities.js       # 10 city configs with coords & currencies
│   ├── models/
│   │   └── CityData.js     # Mongoose schema (MongoDB Atlas)
│   ├── routes/
│   │   └── cities.js       # REST API endpoints
│   ├── services/
│   │   └── dataFetcher.js  # OpenWeatherMap + Exchange Rate API calls
│   ├── server.js           # Express server + cron scheduler
│   ├── .env.example        # Environment variables template
│   └── package.json
│
└── frontend/               # Vanilla JS + Leaflet.js
    ├── src/
    │   ├── app.js          # Map, markers, modals, polling, charts
    │   └── style.css       # Dark editorial design system
    ├── index.html          # Single-page application
    ├── vite.config.js      # Build config with API proxy
    └── package.json
```

---

## 🌐 10 Featured Cities

| City | Country | Currency |
|------|---------|----------|
| Tokyo | Japan | JPY |
| New York | USA | USD |
| London | UK | GBP |
| Dubai | UAE | AED |
| Sydney | Australia | AUD |
| Paris | France | EUR |
| Singapore | Singapore | SGD |
| Mumbai | India | INR |
| São Paulo | Brazil | BRL |
| Nairobi | Kenya | KES |

---

## 🔌 APIs Used

| API | Purpose | Free Tier |
|-----|---------|-----------|
| [OpenWeatherMap](https://openweathermap.org/api) | Weather + AQI | 1,000 calls/day |
| [ExchangeRate-API](https://exchangerate-api.com) | Currency rates vs INR | 1,500 calls/month |
| [open.er-api.com](https://open.er-api.com) | Fallback currency | Free, no key needed |

---

## 🚀 Local Setup

### Prerequisites
- Node.js v18+
- MongoDB Atlas free tier account
- OpenWeatherMap API key (free)

### 1. Clone and install

```bash
git clone <your-repo-url>
cd global-city-insights

# Backend
cd backend
npm install
cp .env.example .env
# Edit .env with your API keys

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment

Edit `backend/.env`:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/global-city-insights
OPENWEATHER_API_KEY=your_key_here
EXCHANGE_API_KEY=your_key_here
PORT=5000
```

### 3. Run locally

```bash
# Terminal 1 — Backend
cd backend
npm run dev   # Runs on http://localhost:5000

# Terminal 2 — Frontend
cd frontend
npm run dev   # Runs on http://localhost:3000
```

Open `http://localhost:3000` in your browser.

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server + DB health check |
| GET | `/api/cities` | Latest data for all 10 cities |
| GET | `/api/cities/:cityId` | Latest data for one city |
| GET | `/api/cities/:cityId/history?days=7` | Historical trend (1–15 days) |
| POST | `/api/cities/refresh` | Trigger manual data refresh |

### Example Response: GET /api/cities/tokyo

```json
{
  "success": true,
  "data": {
    "cityId": "tokyo",
    "cityName": "Tokyo",
    "country": "Japan",
    "coordinates": { "lat": 35.6762, "lon": 139.6503 },
    "weather": {
      "temperature": 18,
      "feelsLike": 16,
      "humidity": 65,
      "pressure": 1013,
      "windSpeed": 3.2,
      "description": "scattered clouds",
      "icon": "03d"
    },
    "aqi": {
      "value": 2,
      "pm25": 12.5,
      "pm10": 18.3,
      "no2": 30.1,
      "o3": 45.2,
      "co": 280.0,
      "category": "Fair"
    },
    "population": 13960000,
    "currency": {
      "code": "JPY",
      "name": "Japanese Yen",
      "rateToINR": 0.5432,
      "rateToUSD": 0.0067
    },
    "fetchedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

---

## 🎨 Frontend Features

- **Interactive World Map** — Dark Carto tile layer via Leaflet.js
- **AQI-colored Markers** — Color-coded by air quality level
- **City Sidebar** — Quick access list of all 10 cities
- **Click Modals** — Rich info panel with:
  - Temperature arc gauge (SVG animated)
  - AQI color indicator + PM2.5 value
  - Full weather details table
  - Real-time currency vs INR
  - Population bar visualization
  - 7-day trend chart (temperature or AQI)
- **Auto-poll** — Refreshes every 30 seconds
- **Mobile responsive** — Works on phone + desktop
- **Error handling** — Toast notifications + loading states

---

## 🏭 Deployment

### Backend (Railway / Render / Fly.io)

```bash
cd backend
# Set environment variables in your platform's dashboard
npm start
```

### Frontend (Vercel / Netlify)

```bash
cd frontend
# Set VITE_API_URL=https://your-backend-url.com in .env.production
npm run build
# Deploy the dist/ folder
```

### Environment Variables for Production

**Backend:**
```
MONGODB_URI=...
OPENWEATHER_API_KEY=...
EXCHANGE_API_KEY=...
PORT=5000
NODE_ENV=production
FRONTEND_URL=https://your-frontend.vercel.app
```

**Frontend:**
```
VITE_API_URL=https://your-backend.railway.app
```

---

## 🗄️ Database

MongoDB Atlas stores city snapshots in the `CityData` collection:
- **Auto-fetch** every 30 minutes via cron job
- **TTL index** auto-deletes records older than 15 days
- **Historical queries** downsample to hourly for trend charts

---

## 📊 Data Flow

```
Cron (every 30 min)
       ↓
dataFetcher.js
  ├── OpenWeatherMap API (weather)
  ├── OpenWeatherMap Air Pollution API (AQI)
  └── ExchangeRate-API (currency vs INR)
       ↓
MongoDB Atlas (stores CityData documents)
       ↓
Express REST API (/api/cities)
       ↓
Frontend (polls every 30s)
  ├── Leaflet map markers
  ├── City sidebar
  └── Click → modal with charts
```

---

## 📝 Notes

- OpenWeatherMap free tier includes Air Pollution API at no extra cost
- Currency fallback uses open.er-api.com which requires no API key
- The frontend polls `/api/cities` every 30 seconds — the backend serves from MongoDB (no live API call per poll)
- Historical data accumulates over time; the 7-day chart becomes richer after a week of operation
