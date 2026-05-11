// ══════════════════════════════════════════════
// GLOBAL CITY INSIGHTS — Frontend App
// ══════════════════════════════════════════════

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const POLL_INTERVAL = 30000; // 30 seconds

// City configs (mirrors backend)
const CITIES_META = {
  tokyo:     { flag: '🇯🇵' },
  new_york:  { flag: '🇺🇸' },
  london:    { flag: '🇬🇧' },
  dubai:     { flag: '🇦🇪' },
  sydney:    { flag: '🇦🇺' },
  paris:     { flag: '🇫🇷' },
  singapore: { flag: '🇸🇬' },
  mumbai:    { flag: '🇮🇳' },
  sao_paulo: { flag: '🇧🇷' },
  nairobi:   { flag: '🇰🇪' }
};

// AQI colors and labels
const AQI_MAP = {
  1: { label: 'Good',      color: '#00e400', bg: 'rgba(0,228,64,0.15)'  },
  2: { label: 'Fair',      color: '#ffff00', bg: 'rgba(255,255,0,0.12)' },
  3: { label: 'Moderate',  color: '#ff7e00', bg: 'rgba(255,126,0,0.15)' },
  4: { label: 'Poor',      color: '#ff0000', bg: 'rgba(255,0,0,0.15)'   },
  5: { label: 'Very Poor', color: '#8f3f97', bg: 'rgba(143,63,151,0.15)'}
};

// Max population for bar scaling
const MAX_POP = 25000000;

// State
let map;
let markers = {};
let cityData = {};
let currentCityId = null;
let trendChart = null;
let currentChartType = 'temperature';
let pollTimer = null;

// ── Init ────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initMap();
  bindEvents();
  fetchAllCities();
  startPolling();
});

// ── Map Init ─────────────────────────────────────────────────────────────────
function initMap() {
  map = L.map('map', {
    center: [20, 10],
    zoom: 2.4,
    minZoom: 2,
    maxZoom: 10,
    zoomControl: true
  });

  // Dark tile layer
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OSM</a> © <a href="https://carto.com/">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 19
  }).addTo(map);
}

// ── Events ───────────────────────────────────────────────────────────────────
function bindEvents() {
  document.getElementById('refreshBtn').addEventListener('click', () => {
    const btn = document.getElementById('refreshBtn');
    btn.classList.add('spinning');
    fetchAllCities().finally(() => btn.classList.remove('spinning'));
  });

  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  document.querySelectorAll('.chart-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.chart-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentChartType = tab.dataset.type;
      if (currentCityId) loadTrendChart(currentCityId, currentChartType);
    });
  });

  document.getElementById('sidebarToggle').addEventListener('click', () => {
    const sidebar = document.getElementById('citySidebar');
    const btn = document.getElementById('sidebarToggle');
    sidebar.classList.toggle('collapsed');
    btn.textContent = sidebar.classList.contains('collapsed') ? '▶' : '◀';
  });
}

// ── Data Fetching ─────────────────────────────────────────────────────────────
async function fetchAllCities() {
  try {
    setStatus('loading');
    const res = await fetch(`${API_BASE}/cities`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();

    if (json.success && json.data.length > 0) {
      json.data.forEach(city => {
        cityData[city.cityId] = city;
      });
      renderMarkers(json.data);
      renderSidebar(json.data);
      setStatus('live');
      document.getElementById('lastUpdated').textContent =
        'Updated ' + new Date().toLocaleTimeString();
    } else {
      throw new Error('No data returned');
    }
  } catch (err) {
    console.error('Fetch error:', err);
    setStatus('error');
    showToast('Failed to fetch city data: ' + err.message);
  } finally {
    hideLoading();
  }
}

// ── Markers ───────────────────────────────────────────────────────────────────
function renderMarkers(cities) {
  cities.forEach(city => {
    const aqiInfo = AQI_MAP[city.aqi?.value] || { color: '#888', label: 'N/A' };
    const temp = city.weather?.temperature ?? '—';
    const lat = city.coordinates.lat;
    const lon = city.coordinates.lon;
    const flag = CITIES_META[city.cityId]?.flag || '🌍';

    const iconHtml = `
      <div class="city-marker">
        <div class="marker-inner" style="background:${aqiInfo.color}22; border-color:${aqiInfo.color}; color:${aqiInfo.color}">
          <div>
            <div style="font-size:11px;font-weight:700">${temp}°</div>
          </div>
        </div>
        <div class="marker-label">${flag} ${city.cityName}</div>
      </div>`;

    const icon = L.divIcon({
      html: iconHtml,
      className: '',
      iconSize: [38, 50],
      iconAnchor: [19, 50]
    });

    if (markers[city.cityId]) {
      markers[city.cityId].setIcon(icon);
    } else {
      const marker = L.marker([lat, lon], { icon });
      marker.addTo(map);
      marker.on('click', () => openModal(city.cityId));
      markers[city.cityId] = marker;
    }
  });
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
function renderSidebar(cities) {
  const list = document.getElementById('cityList');
  list.innerHTML = '';

  cities.forEach(city => {
    const aqiInfo = AQI_MAP[city.aqi?.value] || { color: '#888', label: 'N/A' };
    const flag = CITIES_META[city.cityId]?.flag || '🌍';
    const item = document.createElement('div');
    item.className = 'city-list-item';
    item.innerHTML = `
      <div class="cli-country">${flag} ${city.country}</div>
      <div class="cli-name">${city.cityName}</div>
      <div class="cli-badges">
        <span class="cli-badge temp">${city.weather?.temperature ?? '—'}°C</span>
        <span class="cli-badge aqi" style="background:${aqiInfo.color}22;color:${aqiInfo.color}">
          AQI ${city.aqi?.value ?? '—'}
        </span>
      </div>`;
    item.addEventListener('click', () => {
      openModal(city.cityId);
      map.flyTo([city.coordinates.lat, city.coordinates.lon], 6, { duration: 1 });
    });
    list.appendChild(item);
  });
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openModal(cityId) {
  currentCityId = cityId;
  const city = cityData[cityId];
  if (!city) return;

  const aqiInfo = AQI_MAP[city.aqi?.value] || { color: '#888', label: 'Unknown', bg: 'rgba(136,136,136,0.1)' };
  const flag = CITIES_META[cityId]?.flag || '🌍';

  // Header
  document.getElementById('modalFlag').textContent = flag;
  document.getElementById('modalCityName').textContent = city.cityName;
  document.getElementById('modalCityCountry').textContent = `${city.country} · ${city.coordinates.lat.toFixed(2)}°N, ${city.coordinates.lon.toFixed(2)}°E`;
  document.getElementById('modalTimestamp').textContent = 'Last updated:\n' + new Date(city.fetchedAt).toLocaleString();

  // AQI Banner
  const aqiVal = city.aqi?.value ?? 0;
  document.getElementById('aqiNumber').textContent = city.aqi?.pm25?.toFixed(1) ?? '—';
  document.getElementById('aqiNumber').style.color = aqiInfo.color;
  document.getElementById('aqiCategory').textContent = aqiInfo.label;
  document.getElementById('aqiCategory').style.color = aqiInfo.color;
  document.getElementById('aqiBanner').style.background = aqiInfo.bg;
  document.getElementById('aqiBarFill').style.width = `${(aqiVal / 5) * 100}%`;
  document.getElementById('aqiBarFill').style.background = aqiInfo.color;

  // Temperature gauge
  const temp = city.weather?.temperature ?? 0;
  const clampedTemp = Math.max(-20, Math.min(50, temp));
  const pct = (clampedTemp + 20) / 70; // -20 to 50 → 0 to 1
  const arcLen = 157;
  document.getElementById('tempArc').style.strokeDashoffset = arcLen * (1 - pct);
  const angle = pct * 180 - 90; // -90 to 90
  document.getElementById('tempNeedle').setAttribute('transform', `rotate(${angle} 60 70)`);
  document.getElementById('tempValue').textContent = `${temp}°C`;
  document.getElementById('tempFeels').textContent = `Feels like ${city.weather?.feelsLike ?? '—'}°C`;

  // Weather
  const iconCode = city.weather?.icon;
  if (iconCode) {
    document.getElementById('weatherIcon').src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    document.getElementById('weatherIcon').alt = city.weather.description;
  }
  document.getElementById('weatherDesc').textContent = city.weather?.description ?? '—';
  document.getElementById('humidity').textContent = (city.weather?.humidity ?? '—') + '%';
  document.getElementById('pressure').textContent = (city.weather?.pressure ?? '—') + ' hPa';
  document.getElementById('windSpeed').textContent = (city.weather?.windSpeed ?? '—') + ' m/s';

  // Currency
  document.getElementById('currencyCode').textContent = city.currency?.code ?? '—';
  document.getElementById('currencyName').textContent = city.currency?.name ?? '—';
  document.getElementById('currCode1').textContent = city.currency?.code ?? '—';

  if (city.currency?.rateToINR != null) {
    document.getElementById('rateToINR').textContent = `₹ ${city.currency.rateToINR.toFixed(2)}`;
    document.getElementById('rateFromINR').textContent =
      city.currency.code === 'INR' ? '₹ 1.00' :
      `${(1 / city.currency.rateToINR).toFixed(4)} ${city.currency.code}`;
  } else {
    document.getElementById('rateToINR').textContent = '—';
    document.getElementById('rateFromINR').textContent = '—';
  }

  // Population
  const pop = city.population ?? 0;
  document.getElementById('popValue').textContent = formatPopulation(pop);
  document.getElementById('popBar').style.width = `${Math.min(100, (pop / MAX_POP) * 100)}%`;

  // Data Table
  renderDataTable(city);

  // Chart
  loadTrendChart(cityId, currentChartType);

  // Open modal
  document.getElementById('modalBackdrop').classList.add('open');
}

function closeModal() {
  document.getElementById('modalBackdrop').classList.remove('open');
  currentCityId = null;
  if (trendChart) { trendChart.destroy(); trendChart = null; }
}

function renderDataTable(city) {
  const rows = [
    ['Temperature', city.weather?.temperature, '°C'],
    ['Feels Like', city.weather?.feelsLike, '°C'],
    ['Humidity', city.weather?.humidity, '%'],
    ['Pressure', city.weather?.pressure, 'hPa'],
    ['Wind Speed', city.weather?.windSpeed, 'm/s'],
    ['AQI Index', city.aqi?.value, '/ 5'],
    ['PM2.5', city.aqi?.pm25?.toFixed(2), 'μg/m³'],
    ['PM10', city.aqi?.pm10?.toFixed(2), 'μg/m³'],
    ['NO₂', city.aqi?.no2?.toFixed(2), 'μg/m³'],
    ['O₃', city.aqi?.o3?.toFixed(2), 'μg/m³'],
    ['CO', city.aqi?.co?.toFixed(2), 'μg/m³'],
    ['AQI Category', city.aqi?.category, ''],
    ['Population', formatPopulation(city.population), 'people'],
    ['Currency', `${city.currency?.code} – ${city.currency?.name}`, ''],
    ['1 ' + (city.currency?.code || '—') + ' to INR', city.currency?.rateToINR != null ? '₹ ' + city.currency.rateToINR.toFixed(4) : '—', ''],
  ];

  const tbody = document.getElementById('dataTableBody');
  tbody.innerHTML = rows.map(([metric, value, unit]) => `
    <tr>
      <td>${metric}</td>
      <td>${value ?? '—'}</td>
      <td style="color:#4a5068">${unit}</td>
    </tr>`).join('');
}

// ── Trend Chart ───────────────────────────────────────────────────────────────
async function loadTrendChart(cityId, type) {
  document.getElementById('chartNoData').style.display = 'none';
  document.querySelector('.chart-container').style.display = 'block';

  try {
    const res = await fetch(`${API_BASE}/cities/${cityId}/history?days=7`);
    const json = await res.json();

    if (!json.success || !json.data || json.data.length < 2) {
      document.getElementById('chartNoData').style.display = 'block';
      document.querySelector('.chart-container').style.display = 'none';
      return;
    }

    const labels = json.data.map(d => {
      const dt = new Date(d.fetchedAt);
      return dt.toLocaleDateString('en', { month: 'short', day: 'numeric', hour: '2-digit' });
    });

    const values = json.data.map(d =>
      type === 'temperature' ? d.weather?.temperature : d.aqi?.value
    );

    const color = type === 'temperature' ? '#4f8ef5' : '#00d4aa';

    if (trendChart) trendChart.destroy();

    const ctx = document.getElementById('trendChart').getContext('2d');
    trendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: type === 'temperature' ? 'Temperature (°C)' : 'AQI Level',
          data: values,
          borderColor: color,
          backgroundColor: color + '22',
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointBackgroundColor: color,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            ticks: { color: '#4a5068', font: { size: 9 }, maxTicksLimit: 7 },
            grid: { color: 'rgba(255,255,255,0.04)' }
          },
          y: {
            ticks: { color: '#4a5068', font: { size: 10 } },
            grid: { color: 'rgba(255,255,255,0.04)' }
          }
        }
      }
    });
  } catch (err) {
    document.getElementById('chartNoData').style.display = 'block';
    document.querySelector('.chart-container').style.display = 'none';
  }
}

// ── Polling ───────────────────────────────────────────────────────────────────
function startPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    fetchAllCities();
    // If a modal is open, refresh it too
    if (currentCityId && cityData[currentCityId]) {
      openModal(currentCityId);
    }
  }, POLL_INTERVAL);
}

// ── UI Helpers ────────────────────────────────────────────────────────────────
function setStatus(state) {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  dot.className = 'status-dot';
  if (state === 'live')    { dot.classList.add('live');  text.textContent = 'Live'; }
  if (state === 'error')   { dot.classList.add('error'); text.textContent = 'Error'; }
  if (state === 'loading') {                              text.textContent = 'Updating...'; }
}

function hideLoading() {
  document.getElementById('loadingOverlay').classList.add('hidden');
}

function showToast(msg) {
  const t = document.getElementById('errorToast');
  document.getElementById('toastMsg').textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 4000);
}

function formatPopulation(n) {
  if (!n) return '—';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n.toLocaleString();
}
