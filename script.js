/**
 * Weather Now — script principal.
 *
 * Flujo: ciudad → geocodificación (Open-Meteo) → coordenadas → clima (Open-Meteo) → render.
 * No requiere API key. Usa fetch + async/await.
 */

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
/**
 * Orquesta el flujo completo de búsqueda:
 * valida el input → geocodifica la ciudad → obtiene el clima → renderiza.
 * Gestiona los estados visuales (loading, success, error) durante el proceso.
 */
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
/**
 * Busca una ciudad por nombre usando la API de geocodificación de Open-Meteo.
 * @param {string} name — Nombre de la ciudad a buscar.
 * @returns {Promise<Object|null>} Primer resultado de la geocodificación,
 *   con propiedades: name, latitude, longitude, country, timezone, etc.
 *   Retorna null si no se encontró ninguna coincidencia.
 */
async function geocodeCity(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=es&format=json`;
  const res = await fetch(url);

  if (!res.ok) throw new Error(`Geocoding HTTP ${res.status}`);

  const data = await res.json();

  if (!data.results || data.results.length === 0) return null;

  return data.results[0];
}

// ── Weather via Open-Meteo ──
/**
 * Obtiene los datos meteorológicos actuales para unas coordenadas.
 * Solicita: temperature_2m, relative_humidity_2m, weather_code,
 * wind_speed_10m, wind_direction_10m en el bloque "current".
 * @param {number} lat — Latitud.
 * @param {number} lon — Longitud.
 * @returns {Promise<Object>} JSON de respuesta de Open-Meteo con
 *   las propiedades: current, current_units, timezone, etc.
 */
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
/**
 * Renderiza los datos del clima en la tarjeta de resultados del DOM.
 * Valida la existencia de cada campo antes de mostrarlo;
 * muestra "No disponible" como fallback.
 * @param {Object} location — Resultado de geocodeCity (name, country, etc.).
 * @param {Object} weather — Respuesta de fetchWeather (current, current_units, timezone).
 */
function renderWeather(location, weather) {
  const current = weather.current || {};
  const units = weather.current_units || {};

  document.getElementById('city-name').textContent = location.name || 'Desconocida';
  document.getElementById('country').textContent = location.country || '';

  const code = current.weather_code;
  const desc = weatherCodeToDescription(code);
  document.getElementById('weather-icon').innerHTML = weatherCodeToSVG(code);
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
/**
 * Alterna la visibilidad de los contenedores de estado (loading, error, result).
 * Primero oculta todos y luego muestra el indicado.
 * @param {'loading'|'success'|'error'} state — Estado visual a activar.
 */
function showState(state) {
  loadingEl.classList.add('hidden');
  errorEl.classList.add('hidden');
  resultEl.classList.add('hidden');

  if (state === 'loading') loadingEl.classList.remove('hidden');
  if (state === 'success') resultEl.classList.remove('hidden');
  if (state === 'error') errorEl.classList.remove('hidden');
}

/**
 * Muestra un mensaje de error en la interfaz.
 * @param {string} message — Texto descriptivo del error.
 */
function showError(message) {
  errorText.textContent = message;
  showState('error');
}

// ── Weather code → Spanish description ──
/**
 * Convierte un weather code numérico de Open-Meteo (WMO 4677)
 * a una descripción legible en español.
 * @param {number|null} code — Código meteorológico (0–99).
 * @returns {string} Descripción en español o "No disponible".
 */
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

// ── Weather code → SVG icon ──
/**
 * Retorna un icono SVG inline representativo del weather code.
 * @param {number|null} code — Código meteorológico de Open-Meteo.
 * @returns {string} Markup SVG del icono correspondiente.
 */
function weatherCodeToSVG(code) {
  const attr = 'class="weather-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';

  // Sol (despejado)
  const sun = `<svg ${attr}><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;

  // Sol parcial (parcialmente nublado)
  const partCloud = `<svg ${attr}><path d="M12 2v2"/><path d="M4.93 4.93l1.41 1.41"/><path d="M20 12h2"/><path d="M17.66 17.66l1.41 1.41"/><path d="M2 12h2"/><path d="M6.34 17.66l-1.41 1.41"/><path d="M19.07 4.93l-1.41 1.41"/><path d="M17.24 17.24A7 7 0 1 0 6.76 6.76"/><path d="M17.5 21H9a5 5 0 0 1-.5-9.97"/><path d="M22 18a3 3 0 0 0-3-3h-1.5"/></svg>`;

  // Nube (nublado)
  const cloud = `<svg ${attr}><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>`;

  // Niebla
  const fog = `<svg ${attr}><path d="M3 10h18"/><path d="M5 14h14"/><path d="M7 18h10"/><path d="M18 6h-1.26A8 8 0 1 0 9 14"/></svg>`;

  // Llovizna / lluvia ligera
  const drizzle = `<svg ${attr}><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><line x1="8" y1="22" x2="8" y2="24"/><line x1="12" y1="22" x2="12" y2="24"/><line x1="16" y1="22" x2="16" y2="24"/></svg>`;

  // Lluvia
  const rain = `<svg ${attr}><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><line x1="8" y1="21" x2="7" y2="24"/><line x1="12" y1="21" x2="11" y2="24"/><line x1="16" y1="21" x2="15" y2="24"/></svg>`;

  // Nieve
  const snow = `<svg ${attr}><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><path d="M8 22h.01"/><path d="M12 22h.01"/><path d="M16 22h.01"/><path d="M10 24h.01"/><path d="M14 24h.01"/></svg>`;

  // Tormenta
  const storm = `<svg ${attr}><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><polyline points="13 21 10 25 15 25 12 29"/></svg>`;

  // Termometro (fallback)
  const thermo = `<svg ${attr}><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>`;

  if (code == null) return thermo;
  if (code === 0) return sun;
  if (code <= 2) return partCloud;
  if (code === 3) return cloud;
  if (code <= 48) return fog;
  if (code <= 57) return drizzle;
  if (code <= 67) return rain;
  if (code <= 77) return snow;
  if (code <= 82) return rain;
  if (code <= 86) return snow;
  if (code >= 95) return storm;
  return thermo;
}

// ── Degrees → cardinal direction ──
/**
 * Convierte grados (0–360) a una dirección cardinal de 16 puntos en español.
 * @param {number} deg — Grados de dirección del viento.
 * @returns {string} Dirección cardinal (N, NE, S, SO, etc.).
 */
function degreesToCardinal(deg) {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                       'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
  const index = Math.round(deg / 22.5) % 16;
  return directions[index];
}

// ── Format ISO datetime to readable string ──
/**
 * Formatea una fecha ISO 8601 a un string legible en español (es-MX).
 * Ejemplo: "17 de abril de 2026, 14:30".
 * @param {string} isoString — Fecha en formato ISO (ej: "2026-04-17T14:30").
 * @returns {string} Fecha formateada o el string original si falla el parseo.
 */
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
