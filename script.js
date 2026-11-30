const API = {
  geocode: 'https://geocoding-api.open-meteo.com/v1/search',
  forecast: 'https://api.open-meteo.com/v1/forecast',
};

const STORAGE_KEYS = {
  unit: 'weather-unit',
  favorites: 'weather-favorites',
};

function loadUnit() {
  const saved = localStorage.getItem(STORAGE_KEYS.unit);
  return saved === 'F' ? 'F' : 'C';
}

function loadFavorites() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.favorites) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.latitude === 'number' &&
        typeof item.longitude === 'number'
    );
  } catch {
    return [];
  }
}

const state = {
  location: null,
  weather: null,
  unit: loadUnit(),
  favorites: loadFavorites(),
};

let activeRequestId = 0;

const $ = (id) => document.getElementById(id);
const els = {
  form: $('search-form'),
  submit: $('search-form').querySelector('button[type="submit"]'),
  input: $('city-input'),
  status: $('status'),
  current: $('current-weather'),
  forecastSection: $('forecast-section'),
  forecast: $('forecast'),
  favoritesSection: $('favorites-section'),
  favorites: $('favorites'),
  favoriteButton: $('favorite-button'),
  unit: $('unit-toggle'),
  location: $('location-button'),
};

const weatherCodes = {
  0: ['Clear sky', '☀️'],
  1: ['Mainly clear', '🌤️'],
  2: ['Partly cloudy', '⛅'],
  3: ['Overcast', '☁️'],
  45: ['Fog', '🌫️'],
  48: ['Rime fog', '🌫️'],
  51: ['Light drizzle', '🌦️'],
  53: ['Drizzle', '🌦️'],
  55: ['Heavy drizzle', '🌧️'],
  56: ['Light freezing drizzle', '🌧️'],
  57: ['Freezing drizzle', '🌧️'],
  61: ['Light rain', '🌦️'],
  63: ['Rain', '🌧️'],
  65: ['Heavy rain', '🌧️'],
  66: ['Light freezing rain', '🌧️'],
  67: ['Freezing rain', '🌧️'],
  71: ['Light snow', '🌨️'],
  73: ['Snow', '❄️'],
  75: ['Heavy snow', '❄️'],
  77: ['Snow grains', '❄️'],
  80: ['Rain showers', '🌦️'],
  81: ['Rain showers', '🌧️'],
  82: ['Heavy showers', '⛈️'],
  85: ['Snow showers', '🌨️'],
  86: ['Heavy snow showers', '❄️'],
  95: ['Thunderstorm', '⛈️'],
  96: ['Thunderstorm with hail', '⛈️'],
  99: ['Thunderstorm with hail', '⛈️'],
};

const describe = (code, isDay = 1) => {
  const [label, icon] = weatherCodes[code] || ['Unknown conditions', '🌡️'];
  if (isDay === 0 && (code === 0 || code === 1)) {
    return [label, '🌙'];
  }
  return [label, icon];
};

const formatTemp = (value) =>
  value == null ? '--' : state.unit === 'C' ? `${Math.round(value)}°` : `${Math.round((value * 9) / 5 + 32)}°`;

const formatWind = (value) =>
  value == null ? '--' : state.unit === 'C' ? `${Math.round(value)} km/h` : `${Math.round(value * 0.621371)} mph`;

const formatVisibility = (meters) =>
  meters == null ? '--' : state.unit === 'C' ? `${Math.round(meters / 1000)} km` : `${Math.round(meters / 1609.344)} mi`;

const getLocationId = (location) => `${location.latitude},${location.longitude}`;

const setStatus = (message, error = false) => {
  els.status.textContent = message;
  els.status.className = `status${error ? ' error' : ''}`;
};

const setBusy = (busy) => {
  els.submit.disabled = busy;
  els.location.disabled = busy;
};

async function geocode(city) {
  const response = await fetch(`${API.geocode}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
  if (!response.ok) throw new Error('Unable to search right now. Please try again.');
  const data = await response.json();
  if (!data.results?.length) throw new Error(`No location found for “${city}”.`);
  return data.results[0];
}

async function getWeather(location) {
  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,visibility',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset',
    forecast_days: 5,
    timezone: 'auto',
  });
  const response = await fetch(`${API.forecast}?${params}`);
  if (!response.ok) throw new Error('Unable to load weather data.');
  const data = await response.json();
  if (!data.current || !data.daily) throw new Error('Weather data is incomplete. Please try again.');
  return data;
}

async function loadLocation(location, requestId = ++activeRequestId) {
  try {
    setBusy(true);
    setStatus('Loading the latest weather...');
    const weather = await getWeather(location);
    if (requestId !== activeRequestId) return;
    state.location = location;
    state.weather = weather;
    render();
    setStatus(`Updated at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
  } catch (error) {
    if (requestId !== activeRequestId) return;
    setStatus(error.message || 'Unable to load weather data.', true);
  } finally {
    if (requestId === activeRequestId) setBusy(false);
  }
}

async function searchCity(city) {
  const requestId = ++activeRequestId;
  try {
    setBusy(true);
    setStatus(`Searching for ${city}...`);
    const location = await geocode(city);
    if (requestId !== activeRequestId) return;
    await loadLocation(location, requestId);
  } catch (error) {
    if (requestId !== activeRequestId) return;
    setStatus(error.message || 'Unable to search right now.', true);
    setBusy(false);
  }
}

function render() {
  const { current, daily } = state.weather;
  const [condition, icon] = describe(current.weather_code, current.is_day);
  const location = state.location;
  const country = location.country_code || location.country;

  $('location-name').textContent = [location.name, country].filter(Boolean).join(', ');
  $('updated-at').textContent = `Timezone: ${state.weather.timezone}`;
  $('weather-icon').textContent = icon;
  $('temperature').textContent = formatTemp(current.temperature_2m);
  $('temperature-unit').textContent = `°${state.unit}`;
  $('condition').textContent = condition;
  $('feels-like').textContent = formatTemp(current.apparent_temperature);
  $('humidity').textContent = current.relative_humidity_2m != null ? `${Math.round(current.relative_humidity_2m)}%` : '--';
  $('wind').textContent = formatWind(current.wind_speed_10m);
  $('visibility').textContent = formatVisibility(current.visibility);

  els.current.hidden = false;
  els.forecastSection.hidden = false;

  els.forecast.replaceChildren(
    ...daily.time.map((date, index) => {
      const [label, dayIcon] = describe(daily.weather_code[index]);
      const card = document.createElement('article');
      card.className = 'forecast-day';

      const day = document.createElement('strong');
      day.textContent = new Date(`${date}T12:00:00`).toLocaleDateString([], { weekday: 'short' });

      const iconEl = document.createElement('span');
      iconEl.className = 'forecast-icon';
      iconEl.setAttribute('aria-hidden', 'true');
      iconEl.textContent = dayIcon;

      const desc = document.createElement('p');
      desc.textContent = label;

      const high = document.createElement('span');
      high.className = 'forecast-temp';
      high.textContent = formatTemp(daily.temperature_2m_max[index]);

      const low = document.createElement('p');
      low.textContent = formatTemp(daily.temperature_2m_min[index]);

      card.append(day, iconEl, desc, high, low);
      return card;
    })
  );

  updateFavoriteButton();
  renderFavorites();
}

function renderFavorites() {
  els.favoritesSection.hidden = !state.favorites.length;
  els.favorites.replaceChildren(
    ...state.favorites.map((city) => {
      const wrapper = document.createElement('span');
      wrapper.className = 'favorite-city';

      const selectButton = document.createElement('button');
      selectButton.type = 'button';
      selectButton.dataset.cityId = city.id;
      selectButton.textContent = city.name;

      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.dataset.remove = city.id;
      removeButton.setAttribute('aria-label', `Remove ${city.name}`);
      removeButton.textContent = '×';

      wrapper.append(selectButton, removeButton);
      return wrapper;
    })
  );
}

function updateFavoriteButton() {
  if (!state.location) return;
  const locationId = getLocationId(state.location);
  const saved = state.favorites.some((city) => city.id === locationId);
  els.favoriteButton.textContent = saved ? '★ Saved city' : '☆ Save city';
  els.favoriteButton.setAttribute('aria-pressed', String(saved));
}

function toggleFavorite() {
  if (!state.location) return;
  const id = getLocationId(state.location);
  const exists = state.favorites.some((item) => item.id === id);

  if (exists) {
    state.favorites = state.favorites.filter((item) => item.id !== id);
  } else {
    state.favorites.push({
      id,
      name: state.location.name,
      latitude: state.location.latitude,
      longitude: state.location.longitude,
      country_code: state.location.country_code || '',
    });
  }

  localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(state.favorites));
  renderFavorites();
  updateFavoriteButton();
}

function syncUnitButton() {
  els.unit.textContent = `°${state.unit}`;
  const nextUnit = state.unit === 'C' ? 'Fahrenheit' : 'Celsius';
  els.unit.setAttribute('aria-label', `Switch temperature unit to ${nextUnit}`);
}

els.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const city = els.input.value.trim();
  if (!city) {
    setStatus('Please enter a city name to search.', true);
    els.input.focus();
    return;
  }
  await searchCity(city);
});

els.unit.addEventListener('click', () => {
  state.unit = state.unit === 'C' ? 'F' : 'C';
  localStorage.setItem(STORAGE_KEYS.unit, state.unit);
  syncUnitButton();
  if (state.weather) render();
});

els.favoriteButton.addEventListener('click', toggleFavorite);

els.favorites.addEventListener('click', (event) => {
  const selectButton = event.target.closest('button[data-city-id]');
  if (selectButton) {
    const city = state.favorites.find((item) => item.id === selectButton.dataset.cityId);
    if (city) loadLocation(city);
    return;
  }

  const removeButton = event.target.closest('button[data-remove]');
  if (removeButton) {
    const removeId = removeButton.dataset.remove;
    state.favorites = state.favorites.filter((city) => city.id !== removeId);
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(state.favorites));
    renderFavorites();
    if (state.location) updateFavoriteButton();
  }
});

els.location.addEventListener('click', () => {
  if (!navigator.geolocation) {
    setStatus('Geolocation is not supported by your browser.', true);
    return;
  }
  setBusy(true);
  setStatus('Requesting your location...');
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      await loadLocation({
        name: 'My location',
        country_code: '',
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    },
    (error) => {
      setBusy(false);
      if (error.code === error.PERMISSION_DENIED) {
        setStatus('Location permission was denied. Search for a city instead.', true);
      } else {
        setStatus('Unable to determine your location. Search for a city instead.', true);
      }
    },
    { timeout: 10000 }
  );
});

syncUnitButton();
renderFavorites();
