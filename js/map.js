/* =========================================================
   map.js — Renders the interactive SVG map of Georgia
   ========================================================= */

const GeorgiaMap = (() => {
  const { REGIONS, CITIES, CONDITIONS, GEO, projX, projY, generateForecast } = window.GEORGIA;

  const NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs = {}, children = []) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    children.forEach(c => e.appendChild(c));
    return e;
  }

  let onSelect = () => {};
  let onHover = () => {};
  let tooltipEl, mapStageEl;
  let regionNodes = new Map();
  let pinNodes = new Map();

  function build(container, tooltip, stage, handlers) {
    onSelect = handlers.onSelect || onSelect;
    onHover  = handlers.onHover  || onHover;
    tooltipEl = tooltip;
    mapStageEl = stage;

    const svg = el("svg", {
      viewBox: `0 0 ${GEO.width} ${GEO.height}`,
      preserveAspectRatio: "xMidYMid meet",
      role: "img",
      "aria-label": "Map of Georgia",
    });

    // Defs: subtle drop shadow + soft fills
    const defs = el("defs");
    defs.innerHTML = `
      <radialGradient id="seaGrad" cx="50%" cy="50%" r="60%">
        <stop offset="0%" stop-color="rgba(122, 208, 255, 0.25)"/>
        <stop offset="100%" stop-color="rgba(122, 208, 255, 0)"/>
      </radialGradient>
      <linearGradient id="landGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"  stop-color="rgba(255,255,255,0.10)"/>
        <stop offset="100%" stop-color="rgba(255,255,255,0.02)"/>
      </linearGradient>
      <filter id="softShadow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="6"/>
        <feOffset dx="0" dy="4"/>
        <feComponentTransfer><feFuncA type="linear" slope="0.45"/></feComponentTransfer>
        <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
      </pattern>
    `;
    svg.appendChild(defs);

    // Background "sea" glow
    svg.appendChild(el("rect", { x: 0, y: 0, width: GEO.width, height: GEO.height, fill: "url(#grid)" }));
    svg.appendChild(el("ellipse", { cx: 80, cy: 280, rx: 200, ry: 240, fill: "url(#seaGrad)" }));

    // Country outline (union approximation for nice glow)
    const countryOutline = el("path", {
      d: "M40,170 Q60,110 130,90 Q200,80 250,110 Q330,90 410,120 Q480,100 540,130 Q620,100 720,130 Q830,210 920,240 Q955,290 935,360 Q900,420 820,440 Q740,440 720,400 Q705,490 580,520 Q520,510 495,485 Q440,540 360,535 Q300,520 270,490 Q260,500 200,490 Q170,500 150,460 Q110,445 110,410 Q165,395 170,355 Q165,330 165,305 Q130,360 150,410 Q90,210 90,210 Q55,205 40,170 Z",
      fill: "url(#landGrad)",
      stroke: "rgba(255,255,255,0.18)",
      "stroke-width": "1",
      filter: "url(#softShadow)",
    });
    svg.appendChild(countryOutline);

    // Regions
    const regionGroup = el("g", { class: "regions" });
    REGIONS.forEach(r => {
      const path = el("path", {
        d: r.path,
        class: "region",
        "data-region": r.id,
      });
      // Hover/click
      path.addEventListener("mouseenter", () => onHover({ region: r }));
      path.addEventListener("mouseleave", () => onHover(null));
      regionGroup.appendChild(path);
      regionNodes.set(r.id, path);

      // Region label
      const label = el("text", {
        class: "region-label",
        x: r.label.x, y: r.label.y,
      });
      label.textContent = r.name;
      regionGroup.appendChild(label);
    });
    svg.appendChild(regionGroup);

    // Cities (pins)
    const pinGroup = el("g", { class: "pins" });
    CITIES.forEach(c => {
      const x = projX(c.lon);
      const y = projY(c.lat);

      const g = el("g", {
        class: "pin-group" + (c.capital ? " capital" : ""),
        transform: `translate(${x}, ${y})`,
        "data-city": c.id,
      });

      // pulse
      g.appendChild(el("circle", { class: "pin-pulse", cx: 0, cy: 0, r: 8 }));
      // pin body (teardrop)
      const pinPath = "M0,-14 C7,-14 11,-9 11,-4 C11,3 0,15 0,15 C0,15 -11,3 -11,-4 C-11,-9 -7,-14 0,-14 Z";
      g.appendChild(el("path", { class: "pin-body", d: pinPath }));
      g.appendChild(el("circle", { class: "pin-dot", cx: 0, cy: -5, r: 3.5 }));

      // label
      const label = el("text", { class: "pin-label", x: 0, y: 28 });
      label.textContent = c.name;
      g.appendChild(label);

      g.addEventListener("click", (e) => {
        e.stopPropagation();
        onSelect(c);
      });
      g.addEventListener("mouseenter", (e) => onHover({ city: c, event: e }));
      g.addEventListener("mouseleave", () => onHover(null));

      pinGroup.appendChild(g);
      pinNodes.set(c.id, g);
    });
    svg.appendChild(pinGroup);

    // Tooltip positioning on mousemove inside SVG
    svg.addEventListener("mousemove", (e) => {
      if (!tooltipEl.classList.contains("show")) return;
      const rect = stage.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      tooltipEl.style.left = x + "px";
      tooltipEl.style.top = y + "px";
    });
    svg.addEventListener("click", () => onSelect(null, { background: true }));

    container.innerHTML = "";
    container.appendChild(svg);
  }

  function setActiveCity(cityId) {
    pinNodes.forEach((node, id) => node.classList.toggle("active", id === cityId));
    // Also activate associated region
    const city = CITIES.find(c => c.id === cityId);
    regionNodes.forEach((node, id) => node.classList.toggle("active", !!city && id === city.region));
  }

  function setActiveRegion(regionId) {
    regionNodes.forEach((node, id) => node.classList.toggle("active", id === regionId));
  }

  return { build, setActiveCity, setActiveRegion };
})();

window.GeorgiaMap = GeorgiaMap;
