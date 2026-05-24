/* =========================================================
   weather-effects.js — Animated weather overlays
   Controls rain, snow, clouds, sun rays, fog, lightning, stars,
   and the sky gradient based on the active condition.
   ========================================================= */

const Effects = (() => {
  const skyGradient = document.getElementById("skyGradient");
  const sunRays     = document.getElementById("sunRays");
  const cloudLayer  = document.getElementById("cloudLayer");
  const rainLayer   = document.getElementById("rainLayer");
  const snowLayer   = document.getElementById("snowLayer");
  const fogLayer    = document.getElementById("fogLayer");
  const lightning   = document.getElementById("lightning");
  const stars       = document.getElementById("stars");

  // Color palettes per condition
  const PALETTES = {
    sunny:     ["#0b3d8a", "#2a73d1", "#7ec8e3", "#ffd27a", "#ffeac0"],
    partly:    ["#1b3a6a", "#3a6cb0", "#7ea8d6", "#dfe7f3", "#ffe8b0"],
    cloudy:    ["#28324a", "#445a82", "#7f93b5", "#b5c2d6", "#d4dbe6"],
    rain:      ["#0e1a30", "#22344f", "#3b577a", "#6c829f", "#a5b6cf"],
    heavyrain: ["#0a1322", "#162640", "#26405f", "#445d80", "#7187a3"],
    storm:     ["#10142a", "#1d2148", "#373a72", "#5557a3", "#8389c4"],
    snow:      ["#324560", "#5e7a9a", "#9ebbd6", "#d5e2ef", "#f0f5fa"],
    fog:       ["#3a4762", "#5d6e8b", "#8c9bb3", "#c1cad8", "#e3e8ef"],
  };

  function setGradient(condition) {
    const p = PALETTES[condition] || PALETTES.sunny;
    skyGradient.style.background =
      `linear-gradient(160deg, ${p[0]} 0%, ${p[1]} 30%, ${p[2]} 60%, ${p[3]} 85%, ${p[4]} 100%)`;
  }

  function show(el, on) {
    if (!el) return;
    el.classList.toggle("show", on);
  }

  // ----- Rain -----
  let rainBuilt = false;
  function buildRain(count) {
    rainLayer.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const d = document.createElement("div");
      d.className = "raindrop";
      d.style.left = Math.random() * 100 + "vw";
      const dur = 0.7 + Math.random() * 0.9;
      d.style.animationDuration = dur + "s";
      d.style.animationDelay = (-Math.random() * dur) + "s";
      d.style.height = (10 + Math.random() * 16) + "px";
      d.style.opacity = 0.4 + Math.random() * 0.5;
      rainLayer.appendChild(d);
    }
    rainBuilt = true;
  }

  // ----- Snow -----
  let snowBuilt = false;
  function buildSnow(count) {
    snowLayer.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const d = document.createElement("div");
      d.className = "snowflake";
      d.style.left = Math.random() * 100 + "vw";
      const dur = 6 + Math.random() * 8;
      d.style.animationDuration = dur + "s";
      d.style.animationDelay = (-Math.random() * dur) + "s";
      const size = 3 + Math.random() * 5;
      d.style.width = size + "px";
      d.style.height = size + "px";
      d.style.opacity = 0.5 + Math.random() * 0.5;
      snowLayer.appendChild(d);
    }
    snowBuilt = true;
  }

  // ----- Clouds -----
  let cloudBuilt = false;
  function buildClouds(count) {
    cloudLayer.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const c = document.createElement("div");
      c.className = "cloud";
      const w = 180 + Math.random() * 280;
      const h = 70 + Math.random() * 60;
      c.style.width = w + "px";
      c.style.height = h + "px";
      c.style.top = (Math.random() * 60) + "vh";
      const dur = 90 + Math.random() * 90;
      c.style.animationDuration = dur + "s";
      c.style.animationDelay = (-Math.random() * dur) + "s";
      c.style.opacity = 0.4 + Math.random() * 0.5;
      cloudLayer.appendChild(c);
    }
    cloudBuilt = true;
  }

  // ----- Lightning -----
  let stormTimer = null;
  function startStorm() {
    stopStorm();
    function flash() {
      lightning.classList.remove("flash");
      void lightning.offsetWidth; // restart
      lightning.classList.add("flash");
      stormTimer = setTimeout(flash, 4000 + Math.random() * 6000);
    }
    stormTimer = setTimeout(flash, 1500 + Math.random() * 2000);
  }
  function stopStorm() {
    if (stormTimer) { clearTimeout(stormTimer); stormTimer = null; }
    lightning.classList.remove("flash");
  }

  // ----- Stars (night) -----
  function applyNight() {
    const h = new Date().getHours();
    const isNight = h < 6 || h >= 20;
    stars.classList.toggle("show", isNight);
    return isNight;
  }

  // Apply a condition: rebuild layers as needed, toggle visibility
  function apply(condition) {
    if (!PALETTES[condition]) condition = "sunny";

    setGradient(condition);
    const isNight = applyNight();

    // Sun rays — only when sunny / partly and not night
    show(sunRays, (condition === "sunny" || condition === "partly") && !isNight);

    // Clouds — partly/cloudy/rain/storm/snow/fog
    const cloudy = ["partly","cloudy","rain","heavyrain","storm","snow","fog"].includes(condition);
    if (cloudy && !cloudBuilt) buildClouds(8);
    show(cloudLayer, cloudy);

    // Rain — rain, heavyrain, storm
    const rainy = ["rain","heavyrain","storm"].includes(condition);
    if (rainy) {
      const count = condition === "heavyrain" || condition === "storm" ? 220 : 130;
      buildRain(count);
    }
    show(rainLayer, rainy);

    // Snow
    const snowy = condition === "snow";
    if (snowy && !snowBuilt) buildSnow(80);
    show(snowLayer, snowy);

    // Fog
    show(fogLayer, condition === "fog" || condition === "heavyrain");

    // Storm flashes
    if (condition === "storm") startStorm(); else stopStorm();
  }

  // Public
  return { apply };
})();

window.Effects = Effects;
