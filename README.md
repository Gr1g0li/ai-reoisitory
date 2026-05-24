# Sakartvelo Weather

A modern, interactive weather forecast website dedicated to Georgia (the country).

## Features

- **Interactive SVG map of Georgia** — 12 regions outlined, clickable, with hover highlighting.
- **Custom city pins** — Tbilisi, Batumi, Kutaisi, Rustavi, Gori, Zugdidi, Telavi, Poti, Sukhumi, Akhaltsikhe, Mtskheta, Ozurgeti, Ambrolauri and Khashuri.
- **Dynamic, live weather effects** — falling rain, glowing animated sun rays, drifting clouds, snow, fog and lightning flashes; the entire backdrop reacts to the selected city's weather.
- **Glassmorphism UI** — frosted glass cards and chips with smooth hover animations.
- **7-day forecast panel** — temperature highs/lows, weather icons, precipitation chances, plus an 8-step hourly strip.
- **City grid** — quick view of every major city at a glance, click to focus.
- **Search, °C/°F toggle, light/dark theme.**

## Run locally

It is a static site — just open `index.html` in a browser, or serve the directory:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Project structure

```
index.html
css/styles.css
js/data.js              # Cities, regions, forecast generator
js/weather-effects.js   # Animated rain / sun / clouds / snow / fog / lightning
js/map.js               # Renders SVG map of Georgia
js/app.js               # App glue + panel rendering
```

The forecast data is generated client-side with a deterministic seeded random based on the city id, so each city has a stable but plausible 7-day forecast on every load.
