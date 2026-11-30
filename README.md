# SkyCast Weather App 🌤️

A responsive weather dashboard built with HTML, CSS, and modern vanilla JavaScript. Search for a city, view current conditions and a five-day forecast, save favorite locations, use your location, and switch between Celsius and Fahrenheit.

🔗 **Live Demo:** [https://ahmed62001.github.io/weather-app/](https://ahmed62001.github.io/weather-app/)

## Features

- City search with geocoding
- Current temperature, condition, humidity, wind, visibility, and feels-like temperature
- Five-day forecast
- Current-location support through the browser Geolocation API
- Favorite cities persisted with `localStorage`
- Celsius/Fahrenheit toggle
- Loading and error states
- Responsive, accessible UI
- No API key required

## Tech Stack

- HTML5 semantic markup
- CSS3 responsive layout and gradients
- JavaScript ES modules, async/await, and Fetch API
- [Open-Meteo](https://open-meteo.com/) weather and geocoding APIs

## Run locally

```bash
git clone https://github.com/ahmed62001/weather-app.git
cd weather-app
```

Open `index.html` in a browser. For the best local development experience, use a static server such as the VS Code Live Server extension:

```bash
npx serve .
```

## Deployment

This is a static website and can be deployed directly to GitHub Pages, Netlify, or Vercel. No environment variables or API key are required.

## API and privacy

Weather requests are sent to Open-Meteo. Location access is optional and only used after the user clicks the location button. Favorite cities and the selected unit are stored locally in the browser.

## License

MIT License. See `LICENSE` for details.

---

Built by [Ahmed Mohamed](https://github.com/ahmed62001).
