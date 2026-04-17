// ── DOM refs ──
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const loadingEl = document.getElementById('loading');
const errorEl = document.getElementById('error');
const errorText = document.getElementById('error-text');
const resultEl = document.getElementById('result');

// ── Event listeners ──
searchBtn.addEventListener('click', handleSearch);
cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleSearch();
});

// ── Main handler ──
async function handleSearch() {
  const city = cityInput.value.trim();
  if (!city) return;

  showState('loading');

  try {
    const location = await geocodeCity(city);
    if (!location) {
      showError(`No se encontró la ciudad "${city}". Verifica el nombre e intenta de nuevo.`);
      return;
    }

    const weather = await fetchWeather(location.latitude, location.longitude);
    renderWeather(location, weather);
    showState('success');
  } catch (err) {
    showError('Error al consultar el clima. Verifica tu conexión a internet e intenta de nuevo.');
  }
}

// ── Geocoding via Open-Meteo ──
async function geocodeCity(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=es&format=json`;
  const res = await fetch(url);

  if (!res.ok) throw new Error(`Geocoding HTTP ${res.status}`);

  const data = await res.json();

  if (!data.results || data.results.length === 0) return null;

  return data.results[0];
}

// ── Weather via Open-Meteo ──
async function fetchWeather(lat, lon) {
  const params = [
    `latitude=${lat}`,
    `longitude=${lon}`,
    'current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m',
    'timezone=auto',
  ].join('&');

  const url = `https://api.open-meteo.com/v1/forecast?${params}`;
  const res = await fetch(url);

  if (!res.ok) throw new Error(`Weather HTTP ${res.status}`);

  return res.json();
}

// ── Render ──
function renderWeather(location, weather) {
  const current = weather.current || {};
  const units = weather.current_units || {};

  document.getElementById('city-name').textContent = location.name || 'Desconocida';
  document.getElementById('country').textContent = location.country || '';

  const code = current.weather_code;
  const desc = weatherCodeToDescription(code);
  document.getElementById('weather-icon').textContent = weatherCodeToEmoji(code);
  document.getElementById('weather-description').textContent = desc;

  const temp = current.temperature_2m;
  const tempUnit = units.temperature_2m || '°C';
  document.getElementById('temperature').textContent =
    temp != null ? `${temp}${tempUnit}` : '--';

  document.getElementById('humidity').textContent =
    current.relative_humidity_2m != null
      ? `${current.relative_humidity_2m}${units.relative_humidity_2m || '%'}`
      : 'No disponible';

  document.getElementById('wind-speed').textContent =
    current.wind_speed_10m != null
      ? `${current.wind_speed_10m} ${units.wind_speed_10m || 'km/h'}`
      : 'No disponible';

  document.getElementById('wind-direction').textContent =
    current.wind_direction_10m != null
      ? `${degreesToCardinal(current.wind_direction_10m)} (${current.wind_direction_10m}°)`
      : 'No disponible';

  document.getElementById('measurement-time').textContent =
    current.time ? formatDateTime(current.time) : 'No disponible';

  document.getElementById('timezone').textContent =
    weather.timezone || 'No disponible';
}

// ── UI state management ──
function showState(state) {
  loadingEl.classList.add('hidden');
  errorEl.classList.add('hidden');
  resultEl.classList.add('hidden');

  if (state === 'loading') loadingEl.classList.remove('hidden');
  if (state === 'success') resultEl.classList.remove('hidden');
  if (state === 'error') errorEl.classList.remove('hidden');
}

function showError(message) {
  errorText.textContent = message;
  showState('error');
}

// ── Weather code → Spanish description ──
function weatherCodeToDescription(code) {
  const map = {
    0: 'Despejado',
    1: 'Mayormente despejado',
    2: 'Parcialmente nublado',
    3: 'Nublado',
    45: 'Niebla',
    48: 'Niebla con escarcha',
    51: 'Llovizna ligera',
    53: 'Llovizna moderada',
    55: 'Llovizna intensa',
    56: 'Llovizna helada ligera',
    57: 'Llovizna helada intensa',
    61: 'Lluvia ligera',
    63: 'Lluvia moderada',
    65: 'Lluvia intensa',
    66: 'Lluvia helada ligera',
    67: 'Lluvia helada intensa',
    71: 'Nevada ligera',
    73: 'Nevada moderada',
    75: 'Nevada intensa',
    77: 'Granizo fino',
    80: 'Chubascos ligeros',
    81: 'Chubascos moderados',
    82: 'Chubascos intensos',
    85: 'Chubascos de nieve ligeros',
    86: 'Chubascos de nieve intensos',
    95: 'Tormenta eléctrica',
    96: 'Tormenta con granizo ligero',
    99: 'Tormenta con granizo intenso',
  };
  return code != null && map[code] ? map[code] : 'No disponible';
}

// ── Weather code → emoji ──
function weatherCodeToEmoji(code) {
  if (code == null) return '🌡️';
  if (code === 0) return '☀️';
  if (code <= 2) return '⛅';
  if (code === 3) return '☁️';
  if (code <= 48) return '🌫️';
  if (code <= 57) return '🌦️';
  if (code <= 67) return '🌧️';
  if (code <= 77) return '🌨️';
  if (code <= 82) return '🌧️';
  if (code <= 86) return '🌨️';
  if (code >= 95) return '⛈️';
  return '🌡️';
}

// ── Degrees → cardinal direction ──
function degreesToCardinal(deg) {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                       'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
  const index = Math.round(deg / 22.5) % 16;
  return directions[index];
}

// ── Format ISO datetime to readable string ──
function formatDateTime(isoString) {
  try {
    const date = new Date(isoString);
    return date.toLocaleString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}
