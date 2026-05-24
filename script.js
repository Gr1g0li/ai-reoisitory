/* =========================================================
   Georgia Weather — interactive forecast logic
   ========================================================= */

// --- City data: coordinates mapped to SVG viewBox (1000 x 500) ----------
const CITIES = [
  { id: 'tbilisi',   name: 'Tbilisi',     region: 'Capital · Tbilisi',         x: 695, y: 378, type: 'capital',  baseTemp: 22, climate: 'continental',  regionId: 'tbilisi-region' },
  { id: 'batumi',    name: 'Batumi',      region: 'Adjara · Black Sea',        x: 240, y: 412, type: 'coast',    baseTemp: 21, climate: 'humid_subtropical', regionId: 'adjara' },
  { id: 'kutaisi',   name: 'Kutaisi',     region: 'Imereti',                   x: 478, y: 295, type: 'city',     baseTemp: 23, climate: 'humid_subtropical', regionId: 'imereti' },
  { id: 'rustavi',   name: 'Rustavi',     region: 'Kvemo Kartli',              x: 725, y: 405, type: 'city',     baseTemp: 23, climate: 'continental',  regionId: 'kvemo' },
  { id: 'gori',      name: 'Gori',        region: 'Shida Kartli',              x: 590, y: 340, type: 'city',     baseTemp: 22, climate: 'continental',  regionId: 'shida' },
  { id: 'zugdidi',   name: 'Zugdidi',     region: 'Samegrelo',                 x: 320, y: 248, type: 'city',     baseTemp: 20, climate: 'humid_subtropical', regionId: 'samegrelo' },
  { id: 'telavi',    name: 'Telavi',      region: 'Kakheti',                   x: 805, y: 320, type: 'city',     baseTemp: 21, climate: 'continental',  regionId: 'kakheti' },
  { id: 'poti',      name: 'Poti',        region: 'Samegrelo · Black Sea',     x: 250, y: 310, type: 'coast',    baseTemp: 21, climate: 'humid_subtropical', regionId: 'samegrelo-coast' },
  { id: 'sukhumi',   name: 'Sukhumi',     region: 'Abkhazia · Black Sea',      x: 305, y: 155, type: 'coast',    baseTemp: 20, climate: 'humid_subtropical', regionId: 'abkhazia' },
  { id: 'akhaltsikhe',name:'Akhaltsikhe', region: 'Samtskhe-Javakheti',        x: 478, y: 405, type: 'mountain', baseTemp: 16, climate: 'mountain',     regionId: 'samtskhe' },
  { id: 'mestia',    name: 'Mestia',      region: 'Svaneti · Mountains',       x: 460, y: 195, type: 'mountain', baseTemp: 10, climate: 'mountain',     regionId: 'racha' },
  { id: 'mtskheta',  name: 'Mtskheta',    region: 'Mtskheta-Mtianeti',         x: 690, y: 350, type: 'city',     baseTemp: 22, climate: 'continental',  regionId: 'mtskheta' },
];

// --- Weather types and their visual representation ----------------------
const WEATHER_TYPES = {
  sunny:     { label: 'Sunny',         icon: '☀',  bg: 'sunny',  fx: ['sun'] },
  clear:     { label: 'Clear',         icon: '☀',  bg: 'sunny',  fx: ['sun'] },
  fewClouds: { label: 'Few clouds',    icon: '🌤', bg: 'partly', fx: ['sun', 'clouds'] },
  cloudy:    { label: 'Cloudy',        icon: '☁',  bg: 'cloudy', fx: ['clouds'] },
  overcast:  { label: 'Overcast',      icon: '🌥', bg: 'cloudy', fx: ['clouds'] },
  rain:      { label: 'Rain',          icon: '🌧', bg: 'rainy',  fx: ['clouds', 'rain'] },
  showers:   { label: 'Showers',       icon: '🌦', bg: 'rainy',  fx: ['clouds', 'rain'] },
  storm:     { label: 'Thunderstorm',  icon: '⛈',  bg: 'storm',  fx: ['clouds', 'rain', 'storm'] },
  snow:      { label: 'Snow',          icon: '❄',  bg: 'snowy',  fx: ['clouds', 'snow'] },
  fog:       { label: 'Foggy',         icon: '🌫', bg: 'cloudy', fx: ['clouds'] },
};

const BG_PALETTES = {
  sunny:  'radial-gradient(circle at 20% 20%, #1e3a8a 0%, #0b1226 45%, #060b1a 100%), linear-gradient(180deg, #fcd34d22 0%, #060b1a 100%)',
  partly: 'radial-gradient(circle at 25% 25%, #2563eb 0%, #0b1226 55%, #060b1a 100%)',
  cloudy: 'radial-gradient(circle at 50% 0%, #475569 0%, #1e293b 50%, #060b1a 100%)',
  rainy:  'radial-gradient(circle at 50% 0%, #334155 0%, #0f172a 60%, #060b1a 100%)',
  storm:  'radial-gradient(circle at 50% 0%, #1e293b 0%, #0a0f1c 60%, #060b1a 100%)',
  snowy:  'radial-gradient(circle at 50% 0%, #94a3b8 0%, #1e293b 60%, #060b1a 100%)',
};

// --- Deterministic PRNG so each city has stable mock weather -------------
function mulberry32(seed) {
  return function() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Day-of-year seed so the forecast "shifts" each calendar day
function dayOfYear(d = new Date()) {
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = d - start;
  return Math.floor(diff / 86400000);
}

function buildForecast(city) {
  const today = new Date();
  const doy = dayOfYear(today);
  const seed = hashString(city.id) ^ doy;
  const rng = mulberry32(seed);

  // Seasonal bias: -8 deep winter, +12 deep summer
  const seasonal = -Math.cos((doy / 365) * 2 * Math.PI) * 10;

  const forecast = [];
  for (let i = 0; i < 7; i++) {
    const dayRng = mulberry32(seed + i * 101);
    const high = Math.round(city.baseTemp + seasonal + (dayRng() - 0.3) * 8);
    const low  = high - 5 - Math.round(dayRng() * 6);
    const r = dayRng();

    // Climate-aware weather selection
    let condKey;
    if (city.climate === 'humid_subtropical') {
      if (r < 0.35) condKey = 'rain';
      else if (r < 0.5) condKey = 'showers';
      else if (r < 0.7) condKey = 'fewClouds';
      else if (r < 0.85) condKey = 'cloudy';
      else condKey = 'sunny';
    } else if (city.climate === 'mountain') {
      if (high < 2) condKey = 'snow';
      else if (r < 0.3) condKey = 'cloudy';
      else if (r < 0.55) condKey = 'fewClouds';
      else if (r < 0.75) condKey = 'rain';
      else if (r < 0.9) condKey = 'storm';
      else condKey = 'sunny';
    } else { // continental
      if (high < 0) condKey = 'snow';
      else if (r < 0.45) condKey = 'sunny';
      else if (r < 0.7) condKey = 'fewClouds';
      else if (r < 0.82) condKey = 'cloudy';
      else if (r < 0.93) condKey = 'rain';
      else condKey = 'storm';
    }

    const cond = WEATHER_TYPES[condKey];
    const precip = condKey === 'sunny' ? Math.round(dayRng() * 5)
                  : condKey === 'fewClouds' ? Math.round(dayRng() * 20)
                  : condKey === 'cloudy' ? 10 + Math.round(dayRng() * 30)
                  : 50 + Math.round(dayRng() * 50);

    const date = new Date(today);
    date.setDate(today.getDate() + i);
    forecast.push({
      date, high, low,
      condKey, cond,
      precip,
      humidity: 40 + Math.round(dayRng() * 50),
      windKph: 5 + Math.round(dayRng() * 25),
      feelsLike: high - Math.round(dayRng() * 3),
      uv: Math.max(0, Math.round((high / 4) + (dayRng() * 3) - (condKey.includes('rain') || condKey === 'storm' ? 4 : 0))),
    });
  }
  return forecast;
}

// --- State --------------------------------------------------------------
const state = {
  currentCity: null,
  filter: 'all',
  forecast: null,
};

// --- Build SVG city pins -------------------------------------------------
function renderCityPins() {
  const layer = document.getElementById('cities-layer');
  layer.innerHTML = '';
  const svgNS = 'http://www.w3.org/2000/svg';

  CITIES.forEach(city => {
    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', `city-pin city-${city.type}`);
    g.setAttribute('data-city', city.id);
    g.setAttribute('transform', `translate(${city.x}, ${city.y})`);

    // Pulsing ring
    const ring = document.createElementNS(svgNS, 'circle');
    ring.setAttribute('class', 'pin-ring');
    ring.setAttribute('r', '6');
    g.appendChild(ring);

    // Pin body (teardrop-ish circle)
    const pinColor = city.type === 'capital' ? '#f59e0b'
                   : city.type === 'coast'   ? '#38bdf8'
                   : city.type === 'mountain' ? '#a78bfa'
                   : '#e5e7eb';

    const body = document.createElementNS(svgNS, 'circle');
    body.setAttribute('class', 'pin-body');
    body.setAttribute('r', '6');
    body.setAttribute('fill', pinColor);
    body.setAttribute('stroke', 'rgba(0,0,0,0.4)');
    body.setAttribute('stroke-width', '1.2');
    g.appendChild(body);

    // Inner dot
    const dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('r', '2');
    dot.setAttribute('fill', 'rgba(255,255,255,0.9)');
    g.appendChild(dot);

    // Label
    const label = document.createElementNS(svgNS, 'text');
    label.setAttribute('class', 'pin-label');
    label.setAttribute('x', '0');
    label.setAttribute('y', '-12');
    label.setAttribute('text-anchor', 'middle');
    label.textContent = city.name;
    g.appendChild(label);

    g.addEventListener('mouseenter', () => selectCity(city.id, { hover: true }));
    g.addEventListener('click', (e) => { e.stopPropagation(); selectCity(city.id); });

    layer.appendChild(g);
  });
}

// --- Region click → pick representative city ---------------------------
function wireRegions() {
  const regions = document.querySelectorAll('.region');
  regions.forEach(r => {
    const regionId = r.getAttribute('data-region');
    const cityInRegion = CITIES.find(c => c.regionId === regionId);
    r.addEventListener('mouseenter', () => {
      if (cityInRegion) selectCity(cityInRegion.id, { hover: true });
    });
    r.addEventListener('click', () => {
      if (cityInRegion) selectCity(cityInRegion.id);
    });
  });
}

// --- Selection ----------------------------------------------------------
function selectCity(cityId, opts = {}) {
  const city = CITIES.find(c => c.id === cityId);
  if (!city) return;
  if (state.currentCity && state.currentCity.id === city.id && !opts.force) {
    // Allow re-render if hover toggles
  }
  state.currentCity = city;
  state.forecast = buildForecast(city);

  // Visual selection
  document.querySelectorAll('.city-pin').forEach(p => p.classList.toggle('active', p.dataset.city === city.id));
  document.querySelectorAll('.region').forEach(r => r.classList.toggle('active', r.dataset.region === city.regionId));

  updatePanel();
  updateAtmosphere(state.forecast[0].condKey, city);
}

// --- Panel UI -----------------------------------------------------------
function updatePanel() {
  const city = state.currentCity;
  const f = state.forecast;
  if (!city || !f) return;
  const today = f[0];

  document.getElementById('panel-city').textContent = city.name;
  document.getElementById('panel-region').textContent = city.region;
  document.getElementById('panel-time').textContent = formatLocalTime(new Date());
  document.getElementById('now-icon').textContent = today.cond.icon;
  document.getElementById('now-temp').textContent = `${today.high}°`;
  document.getElementById('now-cond').textContent = today.cond.label;
  document.getElementById('m-feels').textContent = `${today.feelsLike}°`;
  document.getElementById('m-hum').textContent = `${today.humidity}%`;
  document.getElementById('m-wind').textContent = `${today.windKph} km/h`;
  document.getElementById('m-uv').textContent = today.uv;

  // Week range header
  const first = f[0].date, last = f[6].date;
  const fmt = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  document.getElementById('panel-week-range').textContent = `${fmt(first)} – ${fmt(last)}`;

  // Sun times (rough lat-independent mock)
  document.getElementById('sunrise').textContent = '06:24';
  document.getElementById('sunset').textContent = '20:08';

  // Compute min/max across the week for the range bars
  const weekMin = Math.min(...f.map(d => d.low));
  const weekMax = Math.max(...f.map(d => d.high));
  const span = Math.max(1, weekMax - weekMin);

  const list = document.getElementById('forecast-list');
  list.innerHTML = '';
  f.forEach((d, i) => {
    const row = document.createElement('div');
    row.className = 'f-day' + (i === 0 ? ' today' : '');
    const dayName = i === 0 ? 'Today' : d.date.toLocaleDateString(undefined, { weekday: 'short' });
    const leftPct = ((d.low - weekMin) / span) * 100;
    const widthPct = ((d.high - d.low) / span) * 100;
    row.innerHTML = `
      <div class="f-name">${dayName}</div>
      <div class="f-icon">${d.cond.icon}</div>
      <div class="f-cond">${d.cond.label}</div>
      <div class="f-rain">💧 ${d.precip}%</div>
      <div class="f-temps">
        ${d.high}°<span class="f-low">${d.low}°</span>
      </div>
    `;
    // Add the range bar as a separate row below if narrow; for now we keep compact.
    list.appendChild(row);

    // Optional bar (overlay using row width). We'll attach below temps row.
    const bar = document.createElement('div');
    bar.className = 'f-range';
    const fill = document.createElement('div');
    fill.className = 'f-range-bar';
    fill.style.left = `${Math.max(0, leftPct)}%`;
    fill.style.width = `${Math.max(8, widthPct)}%`;
    bar.appendChild(fill);
    row.insertBefore(bar, row.querySelector('.f-temps'));
    // Adjust grid
    row.style.gridTemplateColumns = '60px 28px 1fr 80px auto auto';
  });
}

function formatLocalTime(d) {
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

// --- City grid (cards) --------------------------------------------------
function renderCityGrid() {
  const grid = document.getElementById('city-grid');
  grid.innerHTML = '';
  CITIES.forEach(city => {
    const f = buildForecast(city)[0];
    const card = document.createElement('div');
    card.className = 'city-card';
    card.innerHTML = `
      <div class="cc-head">
        <div>
          <div class="cc-name">${city.name}</div>
          <div class="cc-region">${city.region}</div>
        </div>
        <div class="cc-icon">${f.cond.icon}</div>
      </div>
      <div class="cc-row">
        <div class="cc-temp">${f.high}°</div>
        <div class="cc-cond">${f.cond.label}</div>
      </div>
      <div class="cc-meta">
        <span>💧 ${f.precip}%</span>
        <span>💨 ${f.windKph} km/h</span>
        <span>🌡 ${f.feelsLike}°</span>
      </div>
    `;
    card.addEventListener('click', () => {
      selectCity(city.id);
      document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    grid.appendChild(card);
  });
}

// --- Atmosphere effects -------------------------------------------------
function updateAtmosphere(condKey, city) {
  const type = WEATHER_TYPES[condKey] || WEATHER_TYPES.sunny;
  const fxSet = new Set(type.fx);

  // Background
  const bg = document.getElementById('bg-gradient');
  bg.style.background = BG_PALETTES[type.bg] || BG_PALETTES.sunny;

  // Sun
  toggleLayer('sun-layer', fxSet.has('sun'));

  // Clouds (generate if needed)
  if (fxSet.has('clouds')) ensureClouds(); else toggleLayer('clouds-layer', false);
  if (fxSet.has('clouds')) toggleLayer('clouds-layer', true);

  // Rain
  if (fxSet.has('rain')) ensureRain(condKey === 'storm' ? 220 : 140); else toggleLayer('rain-layer', false);
  if (fxSet.has('rain')) toggleLayer('rain-layer', true);

  // Snow
  if (fxSet.has('snow')) ensureSnow(80); else toggleLayer('snow-layer', false);
  if (fxSet.has('snow')) toggleLayer('snow-layer', true);

  // Storm flashes
  if (fxSet.has('storm')) startStorm(); else stopStorm();

  // Stars only at real night-time, and only when not actively storming/raining hard
  const hour = new Date().getHours();
  const isNightHour = hour < 6 || hour >= 21;
  const noisyWeather = fxSet.has('rain') || fxSet.has('snow') || fxSet.has('storm');
  ensureStars();
  toggleLayer('stars-layer', isNightHour && !noisyWeather);
}

function toggleLayer(id, on) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle('active', !!on);
}

// --- Clouds (lazy build, kept in DOM) -----------------------------------
let cloudsBuilt = false;
function ensureClouds() {
  if (cloudsBuilt) return;
  const layer = document.getElementById('clouds-layer');
  for (let i = 0; i < 7; i++) {
    const c = document.createElement('div');
    c.className = 'cloud';
    const top = 4 + Math.random() * 50;
    const scale = 0.6 + Math.random() * 1.4;
    const duration = 60 + Math.random() * 80;
    const delay = -Math.random() * duration;
    c.style.top = `${top}%`;
    c.style.transform = `scale(${scale})`;
    c.style.animationDuration = `${duration}s`;
    c.style.animationDelay = `${delay}s`;
    c.style.opacity = (0.25 + Math.random() * 0.35).toFixed(2);
    layer.appendChild(c);
  }
  cloudsBuilt = true;
}

// --- Rain --------------------------------------------------------------
let currentRainCount = 0;
function ensureRain(count) {
  const layer = document.getElementById('rain-layer');
  if (currentRainCount === count) return;
  layer.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const d = document.createElement('div');
    d.className = 'rain-drop';
    d.style.left = `${Math.random() * 100}vw`;
    const dur = 0.6 + Math.random() * 0.9;
    d.style.animationDuration = `${dur}s`;
    d.style.animationDelay = `-${Math.random() * dur}s`;
    d.style.opacity = (0.4 + Math.random() * 0.6).toFixed(2);
    d.style.height = `${14 + Math.random() * 16}px`;
    layer.appendChild(d);
  }
  currentRainCount = count;
}

// --- Snow --------------------------------------------------------------
let snowBuilt = false;
function ensureSnow(count) {
  if (snowBuilt) return;
  const layer = document.getElementById('snow-layer');
  const glyphs = ['❄', '❅', '❆', '✻', '✼', '•'];
  for (let i = 0; i < count; i++) {
    const f = document.createElement('div');
    f.className = 'snow-flake';
    f.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    f.style.left = `${Math.random() * 100}vw`;
    const dur = 6 + Math.random() * 10;
    f.style.animationDuration = `${dur}s`;
    f.style.animationDelay = `-${Math.random() * dur}s`;
    f.style.fontSize = `${10 + Math.random() * 12}px`;
    layer.appendChild(f);
  }
  snowBuilt = true;
}

// --- Storm flashes ------------------------------------------------------
let stormTimer = null;
function startStorm() {
  if (stormTimer) return;
  const flash = document.getElementById('storm-flash');
  const tick = () => {
    flash.classList.remove('flashing');
    void flash.offsetWidth; // restart animation
    flash.classList.add('flashing');
    stormTimer = setTimeout(tick, 4000 + Math.random() * 6000);
  };
  stormTimer = setTimeout(tick, 1200);
}
function stopStorm() {
  if (stormTimer) clearTimeout(stormTimer);
  stormTimer = null;
  document.getElementById('storm-flash').classList.remove('flashing');
}

// --- Stars --------------------------------------------------------------
let starsBuilt = false;
function ensureStars() {
  if (starsBuilt) return;
  const layer = document.getElementById('stars-layer');
  for (let i = 0; i < 80; i++) {
    const s = document.createElement('div');
    s.className = 'star';
    s.style.left = `${Math.random() * 100}vw`;
    s.style.top = `${Math.random() * 80}vh`;
    s.style.animationDelay = `${Math.random() * 3}s`;
    layer.appendChild(s);
  }
  starsBuilt = true;
}

// --- Filter chips -------------------------------------------------------
function wireFilters() {
  document.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      const filter = btn.dataset.filter;
      state.filter = filter;
      document.querySelectorAll('.city-pin').forEach(pin => {
        const cityId = pin.dataset.city;
        const city = CITIES.find(c => c.id === cityId);
        const match = filter === 'all' || city.type === filter;
        pin.classList.toggle('dim', !match);
      });
    });
  });
}

// --- Clock --------------------------------------------------------------
function startClock() {
  const tick = () => {
    const t = new Date();
    document.getElementById('local-time').textContent = t.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    if (state.currentCity) {
      document.getElementById('panel-time').textContent = formatLocalTime(t);
    }
  };
  tick();
  setInterval(tick, 30 * 1000);
}

// --- Init ---------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  renderCityPins();
  wireRegions();
  wireFilters();
  renderCityGrid();
  startClock();

  // Initial selection: Tbilisi
  selectCity('tbilisi');

  // Smooth scroll nav links
  document.querySelectorAll('.nav-link').forEach(a => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
        document.querySelectorAll('.nav-link').forEach(x => x.classList.remove('active'));
        a.classList.add('active');
      }
    });
  });
});
