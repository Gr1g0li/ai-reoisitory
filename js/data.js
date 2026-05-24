/* =========================================================
   data.js — Cities, regions, and forecast generation
   Coordinates are mapped to an 1000x600 SVG viewBox.
   ========================================================= */

// SVG viewBox is 1000 x 600.
// We approximate Georgia's bounding box:
//   longitude 40.0E (left)  → 46.8E (right)   (1000 px)
//   latitude  43.6N (top)  → 41.0N (bottom)   ( 600 px)

const GEO = {
  lonMin: 40.0, lonMax: 46.8,
  latMin: 41.0, latMax: 43.6,
  width: 1000, height: 600,
};
function projX(lon) { return ((lon - GEO.lonMin) / (GEO.lonMax - GEO.lonMin)) * GEO.width; }
function projY(lat) { return ((GEO.latMax - lat) / (GEO.latMax - GEO.latMin)) * GEO.height; }

// ----- Regions (approximated, stylized) -----
// Stylized polygons – not geographically precise, but recognizable layout.
const REGIONS = [
  {
    id: "abkhazia", name: "Abkhazia", ge: "აფხაზეთი",
    label: { x: 145, y: 130 },
    path: "M40,170 Q60,110 130,90 Q200,80 250,110 Q280,140 270,180 Q230,210 180,210 Q130,215 90,210 Q55,205 40,170 Z"
  },
  {
    id: "samegrelo", name: "Samegrelo-Zemo Svaneti", ge: "სამეგრელო-ზემო სვანეთი",
    label: { x: 260, y: 235 },
    path: "M250,110 Q330,90 410,120 Q450,160 430,210 Q400,260 320,280 Q260,275 220,250 Q205,220 230,200 Q270,190 270,180 Q280,140 250,110 Z"
  },
  {
    id: "racha", name: "Racha-Lechkhumi", ge: "რაჭა-ლეჩხუმი",
    label: { x: 440, y: 175 },
    path: "M410,120 Q480,100 540,130 Q570,170 540,210 Q500,230 460,225 Q430,220 430,210 Q450,160 410,120 Z"
  },
  {
    id: "imereti", name: "Imereti", ge: "იმერეთი",
    label: { x: 400, y: 305 },
    path: "M320,280 Q380,260 460,275 Q500,300 490,340 Q450,370 380,370 Q330,360 300,340 Q290,310 320,280 Z"
  },
  {
    id: "guria", name: "Guria", ge: "გურია",
    label: { x: 230, y: 330 },
    path: "M180,290 Q230,275 290,300 Q310,330 290,360 Q250,380 200,370 Q170,355 170,330 Q165,305 180,290 Z"
  },
  {
    id: "adjara", name: "Adjara", ge: "აჭარა",
    label: { x: 175, y: 415 },
    path: "M130,360 Q190,345 240,365 Q260,395 240,430 Q200,465 150,460 Q110,445 110,410 Q105,380 130,360 Z"
  },
  {
    id: "samtskhe", name: "Samtskhe-Javakheti", ge: "სამცხე-ჯავახეთი",
    label: { x: 410, y: 475 },
    path: "M280,400 Q360,380 460,410 Q510,450 490,510 Q440,540 360,535 Q300,520 270,490 Q260,440 280,400 Z"
  },
  {
    id: "shida-kartli", name: "Shida Kartli", ge: "შიდა ქართლი",
    label: { x: 540, y: 290 },
    path: "M490,250 Q560,220 630,250 Q660,290 640,340 Q600,365 540,360 Q500,350 490,340 Q500,300 490,250 Z"
  },
  {
    id: "mtskheta", name: "Mtskheta-Mtianeti", ge: "მცხეთა-მთიანეთი",
    label: { x: 660, y: 190 },
    path: "M540,130 Q620,100 720,130 Q760,180 740,230 Q700,260 650,250 Q620,230 630,210 Q650,170 540,210 Q510,180 540,130 Z"
  },
  {
    id: "tbilisi", name: "Tbilisi", ge: "თბილისი",
    label: { x: 670, y: 360 },
    path: "M640,340 Q680,330 705,355 Q710,380 685,395 Q655,395 640,375 Q630,355 640,340 Z"
  },
  {
    id: "kvemo-kartli", name: "Kvemo Kartli", ge: "ქვემო ქართლი",
    label: { x: 620, y: 460 },
    path: "M510,420 Q580,395 680,410 Q720,440 705,490 Q660,525 580,520 Q520,510 495,485 Q495,450 510,420 Z"
  },
  {
    id: "kakheti", name: "Kakheti", ge: "კახეთი",
    label: { x: 820, y: 330 },
    path: "M740,230 Q830,210 920,240 Q955,290 935,360 Q900,420 820,440 Q740,440 720,400 Q705,355 740,330 Q745,280 740,230 Z"
  },
];

// ----- Cities -----
// Each city: name, lat, lon, region, capital flag.
const CITIES = [
  { id: "tbilisi",  name: "Tbilisi",   ge: "თბილისი",  lat: 41.7151, lon: 44.8271, region: "tbilisi",       capital: true,  pop: "1.2M" },
  { id: "batumi",   name: "Batumi",    ge: "ბათუმი",   lat: 41.6168, lon: 41.6367, region: "adjara",        pop: "152K" },
  { id: "kutaisi",  name: "Kutaisi",   ge: "ქუთაისი",  lat: 42.2679, lon: 42.7180, region: "imereti",       pop: "147K" },
  { id: "rustavi",  name: "Rustavi",   ge: "რუსთავი",  lat: 41.5495, lon: 45.0007, region: "kvemo-kartli",  pop: "126K" },
  { id: "gori",     name: "Gori",      ge: "გორი",     lat: 41.9847, lon: 44.1086, region: "shida-kartli",  pop: "48K"  },
  { id: "zugdidi",  name: "Zugdidi",   ge: "ზუგდიდი",  lat: 42.5088, lon: 41.8709, region: "samegrelo",     pop: "42K"  },
  { id: "telavi",   name: "Telavi",    ge: "თელავი",   lat: 41.9197, lon: 45.4731, region: "kakheti",       pop: "20K"  },
  { id: "poti",     name: "Poti",      ge: "ფოთი",     lat: 42.1500, lon: 41.6722, region: "samegrelo",     pop: "41K"  },
  { id: "akhaltsikhe", name: "Akhaltsikhe", ge: "ახალციხე", lat: 41.6406, lon: 43.0006, region: "samtskhe",  pop: "17K"  },
  { id: "mtskheta", name: "Mtskheta",  ge: "მცხეთა",  lat: 41.8458, lon: 44.7203, region: "mtskheta",      pop: "7K"   },
  { id: "ozurgeti", name: "Ozurgeti",  ge: "ოზურგეთი", lat: 41.9244, lon: 42.0042, region: "guria",        pop: "14K"  },
  { id: "ambrolauri", name: "Ambrolauri", ge: "ამბროლაური", lat: 42.5169, lon: 43.1542, region: "racha",   pop: "2K"   },
  { id: "sukhumi",  name: "Sukhumi",   ge: "სოხუმი",  lat: 43.0033, lon: 41.0152, region: "abkhazia",      pop: "65K"  },
  { id: "khashuri", name: "Khashuri",  ge: "ხაშური",  lat: 41.9921, lon: 43.5961, region: "shida-kartli",  pop: "26K"  },
];

// ----- Weather conditions -----
// kind drives both the icon and the animated backdrop.
const CONDITIONS = {
  sunny:        { kind: "sunny",     label: "Clear & sunny",    icon: "☀️" },
  partly:       { kind: "partly",    label: "Partly cloudy",    icon: "⛅" },
  cloudy:       { kind: "cloudy",    label: "Cloudy",           icon: "☁️" },
  rain:         { kind: "rain",      label: "Rain showers",     icon: "🌧️" },
  heavyrain:    { kind: "heavyrain", label: "Heavy rain",       icon: "🌧️" },
  storm:        { kind: "storm",     label: "Thunderstorm",     icon: "⛈️" },
  snow:         { kind: "snow",      label: "Snow",             icon: "🌨️" },
  fog:          { kind: "fog",       label: "Fog & mist",       icon: "🌫️" },
};

// Deterministic pseudo-random (seeded) so each city gets stable forecasts on reload.
function seededRandom(seed) {
  let s = 0;
  for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) | 0;
  return function() {
    s = (s * 9301 + 49297) | 0;
    s = (s >>> 0) % 233280;
    return s / 233280;
  };
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Generate a base climate per city. Coast = warmer; mountains = colder.
function cityBaseTemp(city) {
  // rough climate model
  const coastal = ["batumi", "poti", "sukhumi"].includes(city.id);
  const mountain = ["ambrolauri", "akhaltsikhe", "mtskheta"].includes(city.id);
  const east = city.lon > 45;
  const now = new Date();
  const month = now.getMonth(); // 0=Jan
  // Annual sinusoid: peak in July (month 6)
  const seasonal = Math.cos((month - 6) / 12 * 2 * Math.PI) * -1; // -1..1
  let base = 14 + seasonal * 12; // 2..26
  if (coastal) base += 3;
  if (mountain) base -= 5;
  if (east) base += 1;
  return base;
}

function generateForecast(city) {
  const rand = seededRandom(city.id + new Date().toDateString());
  const base = cityBaseTemp(city);
  const today = new Date();

  const conditionPool = ["sunny","partly","partly","cloudy","rain","rain","sunny","storm","snow","fog"];

  // Bias snow only if cold enough.
  function pickCondition(temp) {
    const choices = ["sunny","partly","partly","cloudy","rain","sunny"];
    if (temp < 2) choices.push("snow","snow","snow","fog");
    if (temp < 8) choices.push("snow","fog");
    if (temp > 15) choices.push("storm");
    if (temp > 22) choices.push("sunny","sunny");
    return choices[Math.floor(rand() * choices.length)];
  }

  const days = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(today);
    day.setDate(today.getDate() + i);
    const variance = (rand() - 0.5) * 8;
    const high = Math.round(base + variance + 3);
    const low  = Math.round(base + variance - 4);
    const cond = pickCondition((high + low) / 2);
    const precip = ["rain","heavyrain","storm","snow"].includes(cond) ? Math.round(40 + rand() * 60) : Math.round(rand() * 25);

    days.push({
      date: day,
      dayLabel: i === 0 ? "Today" : (i === 1 ? "Tomorrow" : DAYS[day.getDay()]),
      high, low,
      condition: cond,
      precip,
    });
  }

  // Hourly: 8 entries, 3-hour intervals
  const hours = [];
  const startHour = today.getHours();
  for (let h = 0; h < 8; h++) {
    const hour = (startHour + h * 3) % 24;
    const t = base + Math.sin(((hour - 6) / 24) * 2 * Math.PI) * 6 + (rand() - 0.5) * 3;
    const cond = pickCondition(t);
    hours.push({
      hour, temp: Math.round(t), condition: cond,
    });
  }

  // Current (today now)
  const currentHour = today.getHours();
  const currentTemp = Math.round(base + Math.sin(((currentHour - 6) / 24) * 2 * Math.PI) * 6 + (rand() - 0.5) * 2);
  const current = {
    temp: currentTemp,
    feels: currentTemp + Math.round((rand() - 0.5) * 3),
    condition: days[0].condition,
    humidity: Math.round(40 + rand() * 50),
    wind: Math.round(5 + rand() * 25),
    precip: days[0].precip,
    uv: Math.round(1 + rand() * 9),
  };

  return { current, days, hours };
}

// Expose globally
window.GEORGIA = {
  REGIONS, CITIES, CONDITIONS, GEO,
  projX, projY,
  generateForecast,
};
