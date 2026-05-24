/* =========================================================
   app.js — Main application logic.
   Glues map, forecast panel, weather effects and search together.
   ========================================================= */

(function() {
  const { CITIES, REGIONS, CONDITIONS, generateForecast } = window.GEORGIA;

  // ----- State -----
  const state = {
    selectedCityId: "tbilisi",
    unit: "C",
    forecasts: {},  // cached per city
  };

  // ----- DOM -----
  const $ = (id) => document.getElementById(id);
  const mapFrame   = $("mapFrame");
  const mapStage   = $("mapStage");
  const tooltip    = $("mapTooltip");
  const fpCityName = $("fpCityName");
  const fpCityMeta = $("fpCityMeta");
  const fpCityGe   = $("fpCityGe");
  const fpIcon     = $("fpIcon");
  const fpTemp     = $("fpTemp");
  const fpCond     = $("fpCond");
  const fpHigh     = $("fpHigh");
  const fpLow      = $("fpLow");
  const fpFeels    = $("fpFeels");
  const fpHumidity = $("fpHumidity");
  const fpWind     = $("fpWind");
  const fpPrecip   = $("fpPrecip");
  const fpUv       = $("fpUv");
  const forecastList = $("forecastList");
  const hourlyStrip  = $("hourlyStrip");
  const citiesGrid   = $("citiesGrid");
  const chipRegionVal    = $("chipRegionVal");
  const chipTimeVal      = $("chipTimeVal");
  const chipConditionVal = $("chipConditionVal");
  const unitToggle = $("unitToggle");
  const themeToggle = $("themeToggle");
  const search       = $("citySearch");
  const searchResults = $("searchResults");

  // ----- Helpers -----
  function getForecast(cityId) {
    if (!state.forecasts[cityId]) {
      const city = CITIES.find(c => c.id === cityId);
      state.forecasts[cityId] = generateForecast(city);
    }
    return state.forecasts[cityId];
  }
  function fmtTemp(c) {
    if (state.unit === "F") return Math.round(c * 9/5 + 32);
    return Math.round(c);
  }
  function condInfo(kind) {
    return CONDITIONS[kind] || CONDITIONS.sunny;
  }

  // ----- Map tooltip -----
  function showTooltip(city) {
    if (!city) { tooltip.classList.remove("show"); return; }
    const f = getForecast(city.id);
    const info = condInfo(f.current.condition);
    tooltip.querySelector(".tt-city").textContent = city.name;
    tooltip.querySelector(".tt-icon").textContent = info.icon;
    tooltip.querySelector(".tt-temp").textContent = `${fmtTemp(f.current.temp)}°${state.unit}`;
    tooltip.querySelector(".tt-cond").textContent = info.label;
    tooltip.classList.add("show");
  }

  // ----- Forecast panel render -----
  function renderForecastPanel(cityId) {
    const city = CITIES.find(c => c.id === cityId);
    const f = getForecast(cityId);
    const info = condInfo(f.current.condition);

    fpCityName.textContent = city.name;
    fpCityGe.textContent = city.ge;
    fpCityMeta.innerHTML = `${REGIONS.find(r => r.id === city.region)?.name || ""} · <span class="ge">${city.ge}</span>${city.capital ? " · Capital" : ""}`;

    fpIcon.textContent = info.icon;
    fpTemp.textContent = fmtTemp(f.current.temp);
    fpCond.textContent = info.label;
    fpHigh.textContent = fmtTemp(f.days[0].high);
    fpLow.textContent  = fmtTemp(f.days[0].low);
    fpFeels.textContent= fmtTemp(f.current.feels);

    fpHumidity.textContent = `${f.current.humidity}%`;
    fpWind.textContent     = `${f.current.wind} km/h`;
    fpPrecip.textContent   = `${f.current.precip}%`;
    fpUv.textContent       = `${f.current.uv}`;

    // 7-day list
    forecastList.innerHTML = "";
    f.days.forEach((d, i) => {
      const di = condInfo(d.condition);
      const li = document.createElement("li");
      li.innerHTML = `
        <div class="fc-day">${d.dayLabel}</div>
        <div class="fc-icon">${di.icon}</div>
        <div class="fc-cond">${di.label}</div>
        <div class="fc-precip">💧 ${d.precip}%</div>
        <div class="fc-range"><strong>${fmtTemp(d.high)}°</strong><span class="lo">${fmtTemp(d.low)}°</span></div>
      `;
      li.style.animationDelay = (i * 40) + "ms";
      forecastList.appendChild(li);
    });

    // Hourly
    hourlyStrip.innerHTML = "";
    f.hours.forEach(h => {
      const hi = condInfo(h.condition);
      const d = document.createElement("div");
      d.className = "hour";
      d.innerHTML = `
        <div class="h-time">${formatHour(h.hour)}</div>
        <div class="h-icon">${hi.icon}</div>
        <div class="h-temp">${fmtTemp(h.temp)}°</div>
      `;
      hourlyStrip.appendChild(d);
    });

    // Chips
    chipRegionVal.textContent = REGIONS.find(r => r.id === city.region)?.name || "—";
    chipConditionVal.textContent = info.label;
    chipTimeVal.textContent = formatLocalTime();
  }

  function formatHour(h) {
    const ampm = h >= 12 ? "PM" : "AM";
    let h12 = h % 12;
    if (h12 === 0) h12 = 12;
    return `${h12} ${ampm}`;
  }

  function formatLocalTime() {
    const d = new Date();
    // Approximate Georgia (UTC+4) — we just show the user's local clock to keep things simple.
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  // ----- City cards grid -----
  function renderCityGrid() {
    citiesGrid.innerHTML = "";
    CITIES.forEach(c => {
      const f = getForecast(c.id);
      const info = condInfo(f.current.condition);
      const card = document.createElement("div");
      card.className = "city-card" + (c.id === state.selectedCityId ? " active" : "");
      card.dataset.city = c.id;
      card.innerHTML = `
        <div class="cc-row">
          <div>
            <div class="cc-name">${c.name}${c.capital ? ' <span style="font-size:11px; color: var(--accent);">★</span>' : ''}</div>
            <div class="cc-ge ge">${c.ge}</div>
          </div>
          <div class="cc-icon">${info.icon}</div>
        </div>
        <div class="cc-temp">${fmtTemp(f.current.temp)}<span class="deg">°${state.unit}</span></div>
        <div class="cc-cond">${info.label}</div>
        <div class="cc-range">H ${fmtTemp(f.days[0].high)}°  ·  L ${fmtTemp(f.days[0].low)}°</div>
      `;
      card.addEventListener("click", () => selectCity(c.id));
      citiesGrid.appendChild(card);
    });
  }

  // ----- Select / reactive update -----
  function selectCity(cityId) {
    if (!cityId) return;
    state.selectedCityId = cityId;
    window.GeorgiaMap.setActiveCity(cityId);
    renderForecastPanel(cityId);

    // City card active state
    [...citiesGrid.children].forEach(card => {
      card.classList.toggle("active", card.dataset.city === cityId);
    });

    // Update weather backdrop based on current condition
    const f = getForecast(cityId);
    window.Effects.apply(f.current.condition);
  }

  // ----- Search -----
  function renderSearch(q) {
    const query = q.trim().toLowerCase();
    if (!query) {
      searchResults.classList.remove("show");
      searchResults.innerHTML = "";
      return;
    }
    const matches = CITIES.filter(c =>
      c.name.toLowerCase().includes(query) || c.ge.includes(query)
    ).slice(0, 8);
    if (!matches.length) {
      searchResults.innerHTML = `<div class="item" style="cursor:default; color: var(--ink-mute);">No matches</div>`;
    } else {
      searchResults.innerHTML = matches.map(c =>
        `<div class="item" data-city="${c.id}"><span>${c.name}</span><span class="ge">${c.ge}</span></div>`
      ).join("");
      searchResults.querySelectorAll(".item[data-city]").forEach(item => {
        item.addEventListener("click", () => {
          selectCity(item.dataset.city);
          search.value = "";
          searchResults.classList.remove("show");
        });
      });
    }
    searchResults.classList.add("show");
  }

  // ----- Theme -----
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("sw-theme", theme);
  }

  // ----- Init -----
  function init() {
    window.GeorgiaMap.build(mapFrame, tooltip, mapStage, {
      onSelect: (city, opts) => {
        if (opts && opts.background) return; // ignore background clicks
        if (city) selectCity(city.id);
      },
      onHover: (info) => {
        if (!info) {
          showTooltip(null);
          return;
        }
        if (info.city) showTooltip(info.city);
        if (info.region && !info.city) {
          // Highlight cities in this region in tooltip
          window.GeorgiaMap.setActiveRegion(info.region.id);
        }
      },
    });

    // Pre-cache forecasts so animations look stable
    CITIES.forEach(c => getForecast(c.id));

    renderCityGrid();
    selectCity(state.selectedCityId);

    // Local time tick
    setInterval(() => {
      chipTimeVal.textContent = formatLocalTime();
    }, 30 * 1000);

    // Unit toggle
    unitToggle.addEventListener("click", () => {
      state.unit = state.unit === "C" ? "F" : "C";
      const spans = unitToggle.querySelectorAll("span");
      spans[0].classList.toggle("active", state.unit === "C");
      spans[1].classList.toggle("active", state.unit === "F");
      renderForecastPanel(state.selectedCityId);
      renderCityGrid();
    });

    // Theme toggle
    const saved = localStorage.getItem("sw-theme");
    if (saved) setTheme(saved);
    themeToggle.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      setTheme(cur === "light" ? "" : "light");
    });

    // Search
    search.addEventListener("input", e => renderSearch(e.target.value));
    search.addEventListener("focus", e => { if (e.target.value) renderSearch(e.target.value); });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrap")) searchResults.classList.remove("show");
    });

    // Year
    document.getElementById("year").textContent = new Date().getFullYear();
  }

  // Wait for DOM
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
