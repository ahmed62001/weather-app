const API = {
  geocode: 'https://geocoding-api.open-meteo.com/v1/search',
  forecast: 'https://api.open-meteo.com/v1/forecast',
};

const state = { location: null, weather: null, unit: localStorage.getItem('weather-unit') || 'C', favorites: JSON.parse(localStorage.getItem('weather-favorites') || '[]') };
const $ = (id) => document.getElementById(id);
const els = { form: $('search-form'), input: $('city-input'), status: $('status'), current: $('current-weather'), forecastSection: $('forecast-section'), forecast: $('forecast'), favoritesSection: $('favorites-section'), favorites: $('favorites'), favoriteButton: $('favorite-button'), unit: $('unit-toggle'), location: $('location-button') };

const weatherCodes = { 0: ['Clear sky', '☀️'], 1: ['Mainly clear', '🌤️'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁️'], 45: ['Fog', '🌫️'], 48: ['Rime fog', '🌫️'], 51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'], 61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'], 71: ['Light snow', '🌨️'], 73: ['Snow', '❄️'], 75: ['Heavy snow', '❄️'], 80: ['Rain showers', '🌦️'], 81: ['Rain showers', '🌧️'], 82: ['Heavy showers', '⛈️'], 95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm with hail', '⛈️'], 99: ['Thunderstorm with hail', '⛈️'] };
const describe = (code) => weatherCodes[code] || ['Unknown conditions', '🌡️'];
const temp = (value) => state.unit === 'C' ? `${Math.round(value)}°` : `${Math.round(value * 9 / 5 + 32)}°`;
const wind = (value) => state.unit === 'C' ? `${Math.round(value)} km/h` : `${Math.round(value * 0.621371)} mph`;
const setStatus = (message, error = false) => { els.status.textContent = message; els.status.className = `status${error ? ' error' : ''}`; };

async function geocode(city) {
  const response = await fetch(`${API.geocode}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
  if (!response.ok) throw new Error('Unable to search right now.');
  const data = await response.json();
  if (!data.results?.length) throw new Error(`No location found for “${city}”.`);
  return data.results[0];
}

async function getWeather(location) {
  const params = new URLSearchParams({ latitude: location.latitude, longitude: location.longitude, current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,visibility', daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset', forecast_days: 5, timezone: 'auto' });
  const response = await fetch(`${API.forecast}?${params}`);
  if (!response.ok) throw new Error('Unable to load weather data.');
  return response.json();
}

async function loadLocation(location) {
  try { setStatus('Loading the latest weather...'); els.form.querySelector('button[type="submit"]').disabled = true; state.location = location; state.weather = await getWeather(location); render(); setStatus(`Updated for ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`); }
  catch (error) { setStatus(error.message, true); } finally { els.form.querySelector('button[type="submit"]').disabled = false; }
}

function render() {
  const { current, daily } = state.weather; const [condition, icon] = describe(current.weather_code); const location = state.location;
  $('location-name').textContent = `${location.name}, ${location.country_code || location.country || ''}`; $('updated-at').textContent = `Timezone: ${state.weather.timezone}`; $('weather-icon').textContent = icon; $('temperature').textContent = temp(current.temperature_2m); $('temperature-unit').textContent = `°${state.unit}`; $('condition').textContent = condition; $('feels-like').textContent = temp(current.apparent_temperature); $('humidity').textContent = `${current.relative_humidity_2m}%`; $('wind').textContent = wind(current.wind_speed_10m); $('visibility').textContent = `${Math.round(current.visibility / 1000)} km`;
  els.current.hidden = false; els.forecastSection.hidden = false; els.forecast.innerHTML = daily.time.map((date, index) => { const [label, dayIcon] = describe(daily.weather_code[index]); return `<article class="forecast-day"><strong>${new Date(`${date}T12:00:00`).toLocaleDateString([], { weekday: 'short' })}</strong><span class="forecast-icon">${dayIcon}</span><p>${label}</p><span class="forecast-temp">${temp(daily.temperature_2m_max[index])}</span><p>${temp(daily.temperature_2m_min[index])}</p></article>`; }).join(''); updateFavoriteButton(); renderFavorites(); }
function renderFavorites() { els.favoritesSection.hidden = !state.favorites.length; els.favorites.innerHTML = state.favorites.map((city) => `<span class="favorite-city"><button data-city="${encodeURIComponent(JSON.stringify(city))}">${city.name}</button><button data-remove="${city.id}" aria-label="Remove ${city.name}">×</button></span>`).join(''); }
function updateFavoriteButton() { const saved = state.favorites.some((city) => city.id === `${state.location.latitude},${state.location.longitude}`); els.favoriteButton.textContent = saved ? '★ Saved city' : '☆ Save city'; }
function saveFavorite() { if (!state.location) return; const city = { id: `${state.location.latitude},${state.location.longitude}`, name: state.location.name, latitude: state.location.latitude, longitude: state.location.longitude, country_code: state.location.country_code }; if (!state.favorites.some((item) => item.id === city.id)) state.favorites.push(city); localStorage.setItem('weather-favorites', JSON.stringify(state.favorites)); renderFavorites(); updateFavoriteButton(); }

els.form.addEventListener('submit', async (event) => { event.preventDefault(); const city = els.input.value.trim(); if (city) await loadLocation(await geocode(city)); });
els.unit.addEventListener('click', () => { state.unit = state.unit === 'C' ? 'F' : 'C'; localStorage.setItem('weather-unit', state.unit); els.unit.textContent = `°${state.unit}`; if (state.weather) render(); });
els.favoriteButton.addEventListener('click', saveFavorite);
els.favorites.addEventListener('click', (event) => { const cityData = event.target.dataset.city; if (cityData) loadLocation(JSON.parse(decodeURIComponent(cityData))); const remove = event.target.dataset.remove; if (remove) { state.favorites = state.favorites.filter((city) => city.id !== remove); localStorage.setItem('weather-favorites', JSON.stringify(state.favorites)); renderFavorites(); if (state.location) updateFavoriteButton(); } });
els.location.addEventListener('click', () => navigator.geolocation.getCurrentPosition(async (position) => { await loadLocation({ name: 'My location', country_code: '', latitude: position.coords.latitude, longitude: position.coords.longitude }); }, () => setStatus('Location permission was denied. Search for a city instead.', true)));
els.unit.textContent = `°${state.unit}`; renderFavorites();
