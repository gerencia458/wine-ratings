// Wine Ratings: Supabase-backed. Config lives in config.js (SUPABASE_URL, SUPABASE_ANON_KEY).
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const norm = (s) => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
  const wineKey = (p, n) => norm(p) + "|" + norm(n);
  const thisYear = new Date().getFullYear();

  // Wine Spectator-style 100-point bands
  function band(score) {
    if (score >= 95) return { cls: "b95", label: "Classic" };
    if (score >= 90) return { cls: "b90", label: "Outstanding" };
    if (score >= 85) return { cls: "b85", label: "Very good" };
    if (score >= 80) return { cls: "b80", label: "Good" };
    if (score >= 75) return { cls: "b0", label: "Mediocre" };
    return { cls: "b0", label: "Not recommended" };
  }
  const fmtScore = (x) => Number.isInteger(x) ? String(x) : x.toFixed(1);
  const fmtPrice = (v) => v == null || v === "" ? "" : "US$ " + Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const fmtDate = (ms) => new Date(ms).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

  // Guidance published for the exact producer, wine and vintage.
  const cellarSources = {
    "cain|cain five|2009": [
      {
        name: "Cain Vineyard & Winery", kind: "Producer",
        guidance: "Ready at release in 2014, with at least a decade of aging potential",
        url: "https://www.cainfive.com/wp-content/uploads/2021/08/2009_Cain_Five_factsheet.pdf",
      },
    ],
    "cain|cain five|2010": [
      {
        name: "Cain Vineyard & Winery", kind: "Producer",
        guidance: "Ready at release in 2015, with about 20 more years of aging potential",
        url: "https://www.cainfive.com/wp-content/uploads/2021/08/2010_Cain_Five_factsheet.pdf",
      },
    ],
    "cain|cain five|2011": [
      {
        name: "Decanter", kind: "Critic", guidance: "2017–2038",
        url: "https://www.decanter.com/wine-reviews/usa/california/cain-vineyard-winery-spring-mountain-district-napa-18081/",
      },
    ],
    "artadi|vina el pison|2016": [
      {
        name: "Joaquín Hidalgo · Vinous via FINE+RARE", kind: "Critic", guidance: "2024–2035",
        url: "https://www.frw.co.uk/product/612ec280010000000003f497/2016-el-pison-artadi",
      },
      {
        name: "Luis Gutiérrez · Wine Advocate via FINE+RARE", kind: "Critic", guidance: "2020–2032",
        url: "https://www.frw.co.uk/product/612ec280010000000003f497/2016-el-pison-artadi",
      },
    ],
    "artadi|vina el pison|2020": [
      {
        name: "Luis Gutiérrez · Wine Advocate via FINE+RARE", kind: "Critic", guidance: "2023–2032",
        url: "https://www.frw.co.uk/product/612ec2800100000000059b53/2020-el-pison-artadi",
      },
    ],
    "artadi|vina el pison|2022": [
      {
        name: "Luis Gutiérrez · Wine Advocate via Berry Bros. & Rudd", kind: "Critic", guidance: "2025–2040",
        url: "https://www.bbr.com/products-20228019846-2022-vina-el-pison-artadi-rioja-spain",
      },
      {
        name: "Berry Bros. & Rudd", kind: "Retailer", guidance: "2031–2056",
        url: "https://www.bbr.com/products-20228019846-2022-vina-el-pison-artadi-rioja-spain",
      },
    ],
    "artadi|vina de gain|2019": [
      {
        name: "Winebuyers", kind: "Retailer", guidance: "2022–2026",
        url: "https://winebuyers.com/en_GB/products/perfect-bottle-Artadi-Vinas-de-Gain-Tinto-Rioja-Alavesa-2019-1-x-75cl",
      },
    ],
    "artadi|vina de gain|2022": [
      {
        name: "Wine Advocate via AG Wines", kind: "Critic", guidance: "2025–2032",
        url: "https://agwines.com/product/artadi-vinas-de-gain-2022",
      },
    ],
    "artadi|valdegines|2018": [
      {
        name: "Cielo del Vino", kind: "Retailer", guidance: "2021–2032",
        url: "https://www.cielo-del-vino.de/artadi-valdegines-2018.html",
      },
    ],
    "artadi|valdegines|2022": [
      {
        name: "Vinous via Wein-Werte", kind: "Critic", guidance: "2024–2035",
        url: "https://wein-werte.com/en/product/artadi-valdegines-2022-750ml/",
      },
      {
        name: "Grand Cru Wijnen", kind: "Retailer", guidance: "2025–2035",
        url: "https://www.grandcruwijnen.nl/en/2022-artadi-valdegines",
      },
    ],
    "bodega maranones|maranones|2021": [
      {
        name: "Grand Cru Wijnen", kind: "Retailer", guidance: "2024–2032",
        url: "https://www.grandcruwijnen.nl/en/wines/2021-bodegas-maranones-maranones",
      },
    ],
    "bodegas valduero|valduero 6 anos reserva premium|2015": [
      {
        name: "Wine Enthusiast", kind: "Critic", guidance: "Drink through 2035",
        url: "https://www.wineenthusiast.com/buying-guide/valduero-2015-reserva-premium-6-anos-tempranillo-ribera-del-duero/",
      },
    ],
    "bodegas roda|roda i reserva|2011": [
      {
        name: "Decanter via WHWC", kind: "Critic", guidance: "2020–2040",
        url: "https://whwc.com/roda-rioja-roda-i-reserva-2011/",
      },
      {
        name: "Tim Atkin MW via WHWC", kind: "Critic", guidance: "2020–2030",
        url: "https://whwc.com/roda-rioja-roda-i-reserva-2011/",
      },
    ],
    "bodegas la horra|corimbo i|2016": [
      {
        name: "La Buena Vida", kind: "Retailer", guidance: "2023–2035",
        url: "https://www.labuenavida.be/en/bodegas-la-horra-roda-corimbo/corimbo-i/p3288",
      },
    ],
    "bodegas la horra|corimbo i|2018": [
      {
        name: "La Buena Vida", kind: "Retailer", guidance: "2029–2031", phase: "peak",
        url: "https://www.labuenavida.be/en/bodegas-la-horra-roda-corimbo/corimbo-i-reserva/p8413",
      },
      {
        name: "Vinous", kind: "Critic", guidance: "2025–2038",
        url: "https://vinous.com/wines/bodegas-la-horra-corimbo-i/2018",
      },
      {
        name: "Grand Cru Wijnen", kind: "Retailer", guidance: "2024–2031",
        url: "https://www.grandcruwijnen.nl/en/2018-bodegas-la-horra-corimbo-i",
      },
    ],
    "bodegas la horra|corimbo i|2020": [
      {
        name: "Tim Atkin MW", kind: "Critic", guidance: "2027–2035",
        url: "https://www.riberadelduero.es/sites/default/files/2025-11/TimAtkinMW-Ribera2025-Top100-121125.pdf#page=12",
      },
    ],
    "vega sicilia|alion|2016": [
      {
        name: "Vega Sicilia", kind: "Producer", guidance: "Ready to drink, with long-term aging potential under ideal storage",
        url: "https://www.temposvegasicilia.com/es/vino/232/alion/2016",
      },
    ],
    "buccella|mica|2020": [
      {
        name: "Omaha Wine Company", kind: "Retailer", guidance: "Ready to drink or age over the medium term",
        url: "https://omahawine.com/product/mica-cabernet-sauvignon-2020/",
      },
    ],
    "abadia retuerta|pago valdebellon|2019": [
      {
        name: "Lavinia", kind: "Retailer", guidance: "2023–2033",
        url: "https://www.lavinia.com/es-es/abadia-retuerta-pago-valdebellon-2019",
      },
    ],
    "newton vineyard|mount veeder cabernet sauvignon|2017": [
      {
        name: "James Suckling via Wine.com", kind: "Critic", guidance: "Try after 2023",
        url: "https://www.wine.com/product/newton-single-vineyard-mt-veeder-cabernet-sauvignon-2017/4130220",
      },
    ],
  };

  const cellarAliases = {
    "cain vineyard & winery|cain five": "cain|cain five",
    "artadi|vina pison": "artadi|vina el pison",
    "artadi|el pison": "artadi|vina el pison",
    "valduero|valduero 6": "bodegas valduero|valduero 6 anos reserva premium",
    "roda|roda 1": "bodegas roda|roda i reserva",
    "la horra|corimbo 1": "bodegas la horra|corimbo i",
    "bodegas maranones|maranones": "bodega maranones|maranones",
  };

  function publishedCellarSources(wine, vintage) {
    const key = wineKey(wine.producer, wine.name);
    return cellarSources[`${cellarAliases[key] || key}|${vintage}`] || [];
  }

  const wineTypes = ["Red", "White", "Rosé", "Sparkling", "Orange", "Dessert", "Fortified"];
  const wineFilters = { region: new Set(), vintage: new Set(), country: new Set(), type: new Set() };
  const regionCountries = [
    [/rioja|ribera del duero|sardon de duero|castilla y leon|gredos|vinos de madrid|toro|navarra|priorat|rias baixas/, "Spain"],
    [/napa|sonoma|california|oregon|washington/, "United States"],
    [/bordeaux|bourgogne|burgundy|champagne|rhone|loire|alsace/, "France"],
    [/toscana|tuscany|piemonte|piedmont|veneto|sicily|sicilia/, "Italy"],
    [/mendoza|uco|salta/, "Argentina"],
    [/maipo|colchagua|casablanca valley/, "Chile"],
  ];

  function countryFor(wine) {
    if (wine.country) return wine.country;
    const region = norm(wine.region);
    return regionCountries.find(([pattern]) => pattern.test(region))?.[1] || "";
  }

  function typeFor(wine) {
    if (wine.type) return wine.type;
    const text = norm([wine.name, wine.grape, wine.region].join(" "));
    if (/champagne|cava|prosecco|sparkling|espumoso/.test(text)) return "Sparkling";
    if (/rosado|rosato|\brose\b/.test(text)) return "Rosé";
    if (/tinto|cabernet sauvignon|tempranillo|garnacha tinta|\bgarnacha\b|merlot|malbec|pinot noir|syrah|nebbiolo|sangiovese/.test(text)) return "Red";
    if (/blanco|white|chardonnay|sauvignon blanc|riesling|albarino|verdejo|viura|chenin/.test(text)) return "White";
    return "";
  }

  function estimatedWindow(wine, vintage) {
    if (vintage === "NV") return { range: `${thisYear}–${thisYear + 2}`, basis: "Based on the current year. The release year and storage history are unknown." };
    const text = norm([wine.grape, wine.name, wine.region].join(" "));
    const type = typeFor(wine);
    let ages = [2, 7];
    let basis = "a general wine profile";
    if (type === "Rosé") { ages = [0, 4]; basis = "a rosé wine profile"; }
    else if (type === "Sparkling") { ages = [1, 8]; basis = "a sparkling wine profile"; }
    else if (type === "Dessert" || type === "Fortified") { ages = [4, 18]; basis = "a dessert or fortified wine profile"; }
    else if (/cabernet sauvignon|nebbiolo|barolo|barbaresco|tannat/.test(text)) { ages = [6, 15]; basis = "a structured red wine profile"; }
    else if (type === "Red" || /toro|ribera del duero|rioja/.test(text)) { ages = [3, 10]; basis = "a red wine profile"; }
    else if (type === "White") { ages = [1, 6]; basis = "a white wine profile"; }
    return { range: ages.map(age => Number(vintage) + age).join("–"), basis: `Based on the vintage and ${basis}. Assumes sound storage.` };
  }

  function researchLinks(wine, vintage) {
    const query = `${wine.producer} ${wine.name} ${vintage === "NV" ? "non-vintage" : vintage}`;
    const q = encodeURIComponent(query);
    return [
      { name: "CellarTracker", url: `https://www.cellartracker.com/search.asp?szSearch=${q}` },
      { name: "Wine-Searcher", url: `https://www.wine-searcher.com/find/${q}` },
      { name: "Vivino", url: `https://www.vivino.com/search/wines?q=${q}` },
      { name: "InVintory", url: "https://app.invintory.com/" },
      { name: "Critics, producers and merchants", url: `https://www.google.com/search?q=${encodeURIComponent(query + " drinking window drink dates guarda")}` },
    ];
  }

  function decantingAdvice(wine, vintage, language = "en") {
    const english = language === "en";
    const type = typeFor(wine);
    const age = thisYear - Number(vintage);
    const profile = norm([wine.name, wine.grape, wine.region].join(" "));
    if (type === "Sparkling" || type === "White" || type === "Rosé") {
      return english ? "Usually no decanting" : "Normalmente no hace falta decantar";
    }
    if (type !== "Red" && !/\b(rioja|ribera del duero|toro|barolo|barbaresco)\b/.test(profile)) {
      return english ? "Taste first" : "Prueba antes de decantar";
    }
    if (age >= 20) return english ? "Just before serving if there’s sediment" : "Justo antes de servir si hay sedimento";
    if (age >= 12) return english ? "15–30 min; taste first" : "15–30 min, probando primero";
    if (/cabernet|nebbiolo|barolo|barbaresco|tannat|toro/.test(profile)) return "45–60 min";
    return "30 min";
  }

  const publishedDecanting = {
    "bodegas la horra|corimbo i|2016": "https://www.enterwine.com/en/corimbo-i-2016",
    "bodegas la horra|corimbo i|2018": "https://www.enterwine.com/en/corimbo-i-2018",
  };

  function decantingLine(wine, vintage, language = "en", compact = false) {
    const english = language === "en";
    const url = publishedDecanting[wineKey(wine.producer, wine.name) + "|" + vintage];
    const guidance = url ? "40–60 min" : decantingAdvice(wine, vintage, language);
    const attribution = url ? "Enterwine" : english ? "App estimate" : "Estimación de la app";
    const line = `${english ? "Decant" : "Decantar"} · <strong>${guidance}</strong> · `;
    if (compact) return `<span class="cellar-serving">${line}${attribution}</span>`;
    const source = { name: attribution, url: url || "https://www.wineenthusiast.com/basics/how-long-wine-breathe/" };
    return `<p class="cellar-serving">${line}${sourceLink(source)}</p>`;
  }

  let sb = null;
  let wines = new Map();      // id -> {id, producer, name, region, grape}
  let tastings = new Map();   // id -> {id, wineId, vintage, rating, price, createdAt}
  let loaded = false;
  const open = new Set();
  const windowResults = new Map();
  const activeLookups = new Set();
  const attemptedLookups = new Set();
  const inventoryLookups = new Map();
  const inventoryExpanded = new Set();
  let inventory = [];
  let inventoryLoaded = false;
  let inventoryEditing = null;
  const inventoryBusy = new Set();
  let editing = null;

  function setStatus(msg, err) {
    const el = $("status");
    if (!msg) { el.hidden = true; return; }
    el.hidden = false; el.textContent = msg; el.classList.toggle("err", !!err);
  }

  // ---------- data ----------
  const toWine = (r) => ({ id: r.id, producer: r.producer, name: r.name, region: r.region || "", grape: r.grape || "", country: r.country || "", type: r.wine_type || "" });
  const toTasting = (r) => ({
    id: r.id, wineId: r.wine_id, rating: r.rating, price: r.price,
    vintage: /^\d{4}$/.test(r.vintage) ? Number(r.vintage) : r.vintage,
    createdAt: new Date(r.created_at).getTime(),
  });

  async function load() {
    const [w, t, windows] = await Promise.all([
      sb.from("wines").select("*"),
      sb.from("tastings").select("*"),
      sb.from("drinking_windows").select("wine_id,vintage,status,sources"),
    ]);
    if (w.error || t.error) throw (w.error || t.error);
    wines = new Map(w.data.map(r => [r.id, toWine(r)]));
    tastings = new Map(t.data.map(r => [r.id, toTasting(r)]));
    for (const row of windows.data || []) {
      const key = row.wine_id + "|" + row.vintage;
      if (!activeLookups.has(key)) windowResults.set(key, row);
    }
    loaded = true;
    render();
    if (!$("inventory-view").hidden) renderInventory();
  }

  async function refresh() {
    try { await load(); }
    catch { setStatus(loaded ? "Couldn't refresh. Showing the last loaded list." : "Couldn't load wines. Check your connection and reopen the app.", true); }
  }

  async function searchDrinkingWindow(wine, vintage) {
    const key = wine.id + "|" + vintage;
    const sources = savedSources(wine, vintage);
    if (vintage === "NV" || hasCompleteGuidance(sources) || attemptedLookups.has(key)) return;
    attemptedLookups.add(key);
    activeLookups.add(key);
    try {
      const body = sources.length ? { name: wine.name, producer: wine.producer, vintage } : { wineId: wine.id, vintage };
      const { data, error } = await sb.functions.invoke("drinking-window", { body });
      windowResults.set(key, {
        status: error || !data ? "unavailable" : data.status,
        sources: mergeSources(windowResults.get(key)?.sources || [], data?.sources || []),
      });
    } catch {
      windowResults.set(key, { ...windowResults.get(key), status: "unavailable" });
    } finally {
      activeLookups.delete(key);
      render();
    }
  }

  function drinkingWindowStatus(key) {
    if (activeLookups.has(key)) return "Looking for published sources…";
    const status = windowResults.get(key)?.status;
    if (status === "searching") return "Source lookup in progress. Reopen the app to check again.";
    if (status === "unavailable") return "Automatic lookup is unavailable. You can search using the links below.";
    return "No published drinking window found for this vintage.";
  }

  function savedSources(wine, vintage) {
    return mergeSources(publishedCellarSources(wine, vintage), windowResults.get(wine.id + "|" + vintage)?.sources || []);
  }

  function mergeSources(existing, incoming) {
    const unique = new Map();
    for (const source of [...existing, ...incoming]) {
      const key = JSON.stringify([source.url, source.guidance, source.phase || "window"]);
      if (!unique.has(key)) unique.set(key, source);
    }
    return [...unique.values()];
  }

  function hasCompleteGuidance(sources) {
    return sources.some(source => (!source.phase || source.phase === "window") && yearRange(source.guidance)) &&
      sources.some(source => source.phase === "peak" && yearRange(source.guidance));
  }

  function yearRange(guidance) {
    const years = String(guidance).match(/\b(\d{4})\s*[-–—]\s*(\d{4})\b/);
    return years && Number(years[1]) <= Number(years[2]) ? [Number(years[1]), Number(years[2])] : null;
  }

  function drinkingPlan(wine, vintage, sources, language = "es") {
    const rows = sources.filter(source => source.phase !== "estimated_peak" && /^https:\/\//i.test(source.url));
    const estimate = estimatedWindow(wine, vintage);
    const windowSource = rows.find(source => source.phase !== "peak" && yearRange(source.guidance));
    const peakSource = rows.find(source => source.phase === "peak" && yearRange(source.guidance));
    const [start, end] = yearRange(windowSource?.guidance || estimate.range);
    const trim = Math.floor((end - start) / 4);
    const googlePeak = sources.find(source => {
      if (source.phase !== "estimated_peak") return false;
      const range = yearRange(source.guidance);
      return range && range[0] >= start && range[1] <= end;
    });
    const peak = peakSource?.guidance || googlePeak?.guidance || `${start + trim}–${end - trim}`;
    const [peakStart, peakEnd] = yearRange(peak);
    let advice = "Puedes abrirlo hoy.";
    if (thisYear < start) advice = `Conviene guardarlo hasta ${start}.`;
    else if (thisYear > end) advice = "Ábrelo pronto. Ya pasó su ventana orientativa.";
    else if (thisYear < peakStart) advice = `Puedes abrirlo hoy. Para probarlo en su mejor momento, espera hasta ${peakStart}.`;
    else if (thisYear <= peakEnd) advice = "Puedes abrirlo hoy. Está en su mejor momento.";
    else advice = "Puedes abrirlo hoy. Ya pasó su mejor momento y sigue en su ventana de consumo.";
    if (language === "en") {
      if (thisYear < start) advice = `Hold until ${start}.`;
      else if (thisYear > end) advice = "Open soon. It is past its suggested drinking window.";
      else if (thisYear < peakStart) advice = `You can open it now, or wait until ${peakStart} for its peak.`;
      else if (thisYear <= peakEnd) advice = "Open now. It is at its peak.";
      else advice = "Open now. It is past its peak but still within its drinking window.";
    }
    const stages = (language === "en" ? [
      { label: "Before peak", start, end: peakStart - 1, description: "Open now or give it more time to develop." },
      { label: "Peak drinking", start: peakStart, end: peakEnd, description: "If you have one bottle, aim for these years." },
      { label: "After peak", start: peakEnd + 1, end, description: "Still within its drinking window. Open soon." },
    ] : [
      { label: "Antes del pico", start, end: peakStart - 1, description: "Puedes abrirlo o esperar a que se integre más." },
      { label: "Mejor momento", start: peakStart, end: peakEnd, description: "Si tienes una sola botella, prioriza estos años." },
      { label: "Después del pico", start: peakEnd + 1, end, description: "Sigue en su ventana de consumo. Conviene abrirlo pronto." },
    ]).filter(stage => stage.start <= stage.end);
    return { rows, estimate, windowSource, peakSource, googlePeak, start, end, peak, advice, stages };
  }

  function windowCard(wine, vintage, sources, status = "", language = "es") {
    const { rows, estimate, windowSource, peakSource, googlePeak, start, end, peak, advice, stages } = drinkingPlan(wine, vintage, sources, language);
    const english = language === "en";
    const windowLabel = english ? "Drinking window" : "Ventana de consumo";
    const peakLabel = english ? "Peak drinking" : "Mejor momento";
    const estimateLabel = english ? "App estimate" : "Estimación de la app";
    return `<aside class="cellar-note">
      <div class="cellar-head"><b>${english ? "Open now or hold?" : "¿Abrir hoy o guardar?"}</b></div>
      <p>${esc(advice)}</p>
      <p>${windowLabel} · <strong>${start}–${end}</strong> · ${windowSource ? sourceLink(windowSource) : estimateLabel}</p>
      <p>${peakLabel} · <strong>${esc(peak)}</strong> · ${peakSource ? sourceLink(peakSource) : estimateLabel}</p>
      ${english ? "" : decantingLine(wine, vintage, language)}
      ${!peakSource && googlePeak ? `<p class="cellar-basis">${english ? "Peak estimated by Google AI Mode and checked against the published drinking window." : "Pico estimado con Google AI Mode y contrastado con la ventana publicada."}</p>` : ""}
      ${stages.map(stage => `<p><b>${stage.label} · ${stage.start === stage.end ? stage.start : `${stage.start}–${stage.end}`}</b> · ${stage.description}</p>`).join("")}
      ${!windowSource ? `<p class="cellar-basis">${esc(estimate.basis)}</p>` : ""}
      ${status && (!windowSource || !peakSource) ? `<p class="cellar-warning" role="status">${esc(status)}</p>` : ""}
      <details class="cellar-sources"><summary>${english ? "Sources and other drinking windows" : "Fuentes y otras ventanas"}</summary>
      ${rows.map(source => `<div class="cellar-links">
        ${source.phase === "peak" ? `<span>${peakLabel}</span>` : ""}
        <strong>${esc(source.guidance)}</strong>
        <a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.name)}</a>
        <span>${esc(source.kind)}</span>
      </div>`).join("")}
      <div class="cellar-links source-checks"><span>Look up this wine:</span>${researchLinks(wine, vintage).map(source => `<a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.name)}</a>`).join("")}</div>
      </details>
    </aside>`;
  }

  function sourceLink(source) {
    return `<a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.name)}</a>`;
  }

  async function loadInventory() {
    const { data, error } = await sb.from("wine_inventory").select("*").order("created_at");
    if (error) throw error;
    inventory = data;
    inventoryLoaded = true;
    $("i-add").disabled = false;
    renderInventory();
  }

  function inventoryWine(row) {
    const known = row.producer ? findWine(row.producer, row.name) : [...wines.values()].find(w => norm(w.name) === norm(row.name));
    return { ...known, name: row.name, producer: row.producer || known?.producer || "",
      region: row.region || known?.region || "", country: row.country || known?.country || "", type: row.wine_type || known?.type || "" };
  }

  function inventoryIdentity(wine, vintage) {
    return JSON.stringify([norm(wine.producer), norm(wine.name), vintage]);
  }

  function inventorySources(wine, vintage) {
    return mergeSources(savedSources(wine, vintage), inventoryLookups.get(inventoryIdentity(wine, vintage))?.sources || []);
  }

  async function lookupInventory(row, force = false) {
    const wine = inventoryWine(row);
    if (row.vintage === "NV" || hasCompleteGuidance(savedSources(wine, row.vintage))) return;
    const identity = inventoryIdentity(wine, row.vintage);
    if (inventoryLookups.get(identity)?.loading || (!force && inventoryLookups.has(identity))) return;
    inventoryLookups.set(identity, { loading: true });
    try {
      const { data, error } = await sb.functions.invoke("drinking-window", {
        body: { name: wine.name, producer: wine.producer, vintage: row.vintage },
      });
      if (error) throw error;
      if (data?.status === "searching") inventoryLookups.delete(identity);
      else inventoryLookups.set(identity, { sources: data?.sources || [] });
    } catch {
      inventoryLookups.delete(identity);
    }
    renderInventory();
  }

  function renderInventory() {
    const rows = inventory.filter(row => row.quantity > 0).map(row => {
      const wine = inventoryWine(row);
      const plan = drinkingPlan(wine, row.vintage, inventorySources(wine, row.vintage));
      const [peakStart, peakEnd] = yearRange(plan.peak);
      const status = row.vintage === "NV" && !plan.windowSource ? "unknown"
        : thisYear < plan.start ? "wait" : thisYear > plan.end ? "past"
        : thisYear >= peakStart && thisYear <= peakEnd ? "peak" : "ready";
      return { row, wine, plan, status, peakStart, peakEnd };
    });
    function options(id, values) {
      const select = $(id);
      const selected = select.value;
      select.innerHTML = '<option value="">All</option>' + values.map(value => `<option>${esc(value)}</option>`).join("");
      select.value = values.includes(selected) ? selected : "";
    }
    options("i-region-filter", [...new Set(rows.map(item => item.wine.region).filter(Boolean))].sort((a,b) => a.localeCompare(b,"en")));
    options("i-vintage-filter", [...new Set(rows.map(item => item.row.vintage))].sort().reverse());
    const total = rows.reduce((n, item) => n + item.row.quantity, 0);
    $("i-count").textContent = `${total} ${total === 1 ? "bottle" : "bottles"} · ${rows.length} ${rows.length === 1 ? "wine and vintage" : "wine and vintage entries"}`;
    const query = norm($("i-search").value);
    const region = $("i-region-filter").value;
    const vintage = $("i-vintage-filter").value;
    const status = $("i-status-filter").value;
    const readyRank = { ready: 0, peak: 0, wait: 1, past: 2, unknown: 3 };
    const peakRank = item => item.status === "peak" ? 0 : item.status === "unknown" ? 4
      : thisYear < item.peakStart ? 1 : item.status === "ready" ? 2 : 3;
    const vintageNumber = item => Number(item.row.vintage) || 0;
    const compare = {
      ready: (a,b) => readyRank[a.status] - readyRank[b.status] || a.plan.end - b.plan.end,
      peak: (a,b) => peakRank(a) - peakRank(b) || Math.max(a.peakStart, thisYear) - Math.max(b.peakStart, thisYear) || a.peakEnd - b.peakEnd,
      region: (a,b) => (a.wine.region || "\uffff").localeCompare(b.wine.region || "\uffff", "en"),
      vintage: (a,b) => vintageNumber(b) - vintageNumber(a),
      oldest: (a,b) => (vintageNumber(a) || Infinity) - (vintageNumber(b) || Infinity),
      quantity: (a,b) => b.row.quantity - a.row.quantity,
      name: () => 0,
    }[$("i-sort").value];
    const shown = rows.filter(item => (!query || norm([item.wine.name, item.wine.producer, item.wine.region, item.row.vintage].join(" ")).includes(query))
      && (!region || item.wine.region === region) && (!vintage || item.row.vintage === vintage)
      && (!status || status === item.status || status === "ready" && item.status === "peak"));
    shown.sort((a,b) => compare(a,b) || a.wine.name.localeCompare(b.wine.name, "en") || vintageNumber(b) - vintageNumber(a));
    const labels = { ready: "Ready to drink", peak: "At peak", wait: "Hold", past: "Past drinking window", unknown: "Non-vintage" };
    $("i-list").innerHTML = shown.map(({row,wine,plan,status}) => `<article class="inventory-card">
      <h3>${esc(wine.name)} · ${esc(row.vintage)}</h3>
      <p>${esc([wine.producer, wine.region, wine.country, typeFor(wine)].filter(Boolean).join(" · "))}</p>
      <p>${labels[status]}</p>
      ${status === "unknown" ? "" : `<p>Drinking window <b>${plan.start}–${plan.end}</b>${plan.windowSource ? "" : " · App estimate"}</p>
      <p>Peak drinking <b>${esc(plan.peak)}</b>${plan.peakSource ? "" : " · App estimate"}</p>`}
      ${decantingLine(wine, row.vintage)}
      <div class="inventory-actions">
        <div class="bottle-stepper" role="group" aria-label="Cantidad de ${esc(wine.name)} ${esc(row.vintage)}">
          <button type="button" class="btn" data-inventory-adjust="${row.id}" data-delta="-1" aria-label="Remove one bottle" ${inventoryBusy.has(row.id) ? "disabled" : ""}>−</button>
          <output>${row.quantity} ${row.quantity === 1 ? "bottle" : "bottles"}</output>
          <button type="button" class="btn" data-inventory-adjust="${row.id}" data-delta="1" aria-label="Add one bottle" ${inventoryBusy.has(row.id) || row.quantity >= 9999 ? "disabled" : ""}>+</button>
        </div>
        <button type="button" class="btn" data-inventory-edit="${row.id}" ${inventoryBusy.has(row.id) ? "disabled" : ""}>Edit</button>
      </div>
      ${status === "unknown" ? "" : `<details data-inventory-details="${row.id}" ${inventoryExpanded.has(row.id) ? "open" : ""}><summary>Details and sources</summary>
      ${windowCard(wine,row.vintage,inventorySources(wine,row.vintage), "", "en")}</details>`}
      </article>`).join("") || (inventoryLoaded ? `<p>${rows.length ? "No bottles match these filters." : "No bottles in inventory yet."}</p>` : "");
  }

  function inventoryForm(row) {
    inventoryEditing = row || null;
    $("inventory-form").reset();
    $("i-optional").open = false;
    $("i-title").textContent = row ? "Edit bottles" : "Add bottles";
    $("i-error").textContent = "";
    $("i-quantity").min = row ? "0" : "1";
    if (row) {
      for (const [id,key] of Object.entries({name:"name",producer:"producer",vintage:"vintage",region:"region",country:"country",type:"wine_type",quantity:"quantity"})) {
        $("i-" + id).value = row[key];
      }
    }
    $("inventory-dialog").showModal();
  }

  async function updateInventory(row, fields) {
    const { data, error } = await sb.from("wine_inventory").update({ ...fields, revision: row.revision + 1 })
      .eq("id", row.id).eq("revision", row.revision).select("id");
    if (error) throw error;
    if (!data.length) {
      await loadInventory();
      throw new Error("This bottle count changed on another device. Reopen the entry and try again.");
    }
  }

  async function saveInventory(event) {
    event.preventDefault();
    const read = id => $("i-" + id).value.trim();
    const row = { name: read("name"), producer: read("producer"), vintage: read("vintage").toUpperCase(),
      region: read("region"), country: read("country"), wine_type: read("type"), quantity: Number(read("quantity")) };
    const known = row.producer ? findWine(row.producer,row.name) : [...wines.values()].filter(w => norm(w.name) === norm(row.name));
    const match = Array.isArray(known) ? known.length === 1 ? known[0] : null : known;
    if (!inventoryEditing && match) {
      row.name = match.name;
      row.producer ||= match.producer;
      row.region ||= match.region;
      row.country ||= countryFor(match);
      row.wine_type ||= typeFor(match);
    }
    if (!row.name || (row.vintage !== "NV" && (!/^\d{4}$/.test(row.vintage) || +row.vintage < 1900 || +row.vintage > thisYear + 1))) {
      $("i-error").textContent = "Enter a wine name and a valid vintage or NV.";
      return;
    }
    $("i-save").disabled = true;
    $("i-error").textContent = "";
    try {
      const existing = inventoryEditing || inventory.find(item => inventoryIdentity(item,item.vintage) === inventoryIdentity(row,row.vintage));
      if (existing) {
        if (!inventoryEditing) {
          row.quantity += existing.quantity;
          for (const key of ["region","country","wine_type"]) row[key] ||= existing[key];
        }
        await updateInventory(existing,row);
      } else {
        const { error } = await sb.from("wine_inventory").insert(row);
        if (error) throw error;
      }
      $("inventory-dialog").close();
      await loadInventory();
      if (row.quantity > 0) void lookupInventory(row);
    } catch (error) {
      const message = error.code === "23505" ? "That producer, wine, and vintage already exist. Refresh Inventory and try again." : error instanceof Error ? error.message : "Couldn't save the bottles.";
      ($("inventory-dialog").open ? $("i-error") : $("i-message")).textContent = message;
    } finally {
      $("i-save").disabled = false;
    }
  }

  function renderFilters(groups) {
    const options = {
      region: groups.map(g => g.w.region),
      vintage: groups.flatMap(g => g.vintages.map(v => v.vintage)),
      country: groups.map(g => countryFor(g.w)),
      type: groups.map(g => typeFor(g.w)),
    };
    const expanded = new Set([...$("filters").querySelectorAll("details[open]")].map(el => el.dataset.filter));
    $("filters").innerHTML = Object.entries({ region: "Region", vintage: "Vintage", country: "Country", type: "Wine type" })
      .map(([key, label]) => {
        const values = [...new Set(options[key].map(v => v || "Unspecified"))].sort(key === "vintage"
          ? (a, b) => b.localeCompare(a) : (a, b) => a.localeCompare(b));
        const selected = wineFilters[key];
        return `<details data-filter="${key}" ${expanded.has(key) ? "open" : ""}>
          <summary class="btn">${label}${selected.size ? ` (${selected.size})` : ""}</summary>
          <div class="filter-options">${values.map(value => `<label><input type="checkbox" value="${esc(value)}" ${selected.has(value) ? "checked" : ""}> ${esc(value)}</label>`).join("") || "No options yet"}</div>
        </details>`;
      }).join("") + (Object.values(wineFilters).some(filter => filter.size) ? '<button class="btn" type="button" id="clear-filters">Clear filters</button>' : "");
  }

  function filteredGroups(groups) {
    const match = (key, value) => !wineFilters[key].size || wineFilters[key].has(value || "Unspecified");
    return groups.flatMap(g => {
      if (!match("region", g.w.region) || !match("country", countryFor(g.w)) || !match("type", typeFor(g.w))) return [];
      if (!wineFilters.vintage.size) return [g];
      const vintages = g.vintages.filter(v => match("vintage", v.vintage));
      if (!vintages.length) return [];
      const ratings = vintages.flatMap(v => v.list.map(t => t.rating));
      const best = vintages.reduce((a, b) => b.avg > a.avg ? b : a);
      return [{ ...g, vintages, avg: avg(ratings), count: ratings.length, best,
        latest: Math.max(...vintages.flatMap(v => v.list.map(t => t.createdAt))) }];
    });
  }

  let latestResearch = 0;
  const pendingResearch = new Map();

  async function findResearchWindow(event) {
    event.preventDefault();
    const request = ++latestResearch;
    const producer = $("r-producer").value.trim();
    const name = $("r-wine").value.trim();
    const vintage = $("r-vintage").value.trim().toUpperCase();
    if (!name || (vintage !== "NV" && (!/^\d{4}$/.test(vintage) || Number(vintage) < 1900 || Number(vintage) > thisYear + 1))) {
      $("research-result").textContent = "Enter a wine name and a valid vintage (or NV).";
      return;
    }
    const matches = [...wines.values()].filter(wine => norm(wine.name) === norm(name));
    const vintageMatches = matches.filter(wine => [...tastings.values()].some(t => t.wineId === wine.id && String(t.vintage) === vintage));
    const saved = producer ? findWine(producer, name)
      : vintageMatches.length === 1 ? vintageMatches[0]
      : matches.length === 1 ? matches[0] : null;
    const wine = { ...saved, producer: producer || saved?.producer || "", name, type: $("r-type").value || saved?.type };
    const sources = savedSources(wine, vintage);
    const show = (results, status) => {
      if (request !== latestResearch) return;
      $("research-result").innerHTML = `<h2>${esc(name)} · ${esc(vintage)}</h2>${windowCard(wine, vintage, results, status)}`;
    };
    if (hasCompleteGuidance(sources) || vintage === "NV") return show(sources, "");
    show(sources, "Looking for published sources…");
    const queryKey = JSON.stringify([norm(producer), norm(name), vintage]);
    try {
      if (!pendingResearch.has(queryKey)) {
        const lookup = sb.functions.invoke("drinking-window", { body: { producer, name, vintage } })
          .finally(() => pendingResearch.delete(queryKey));
        pendingResearch.set(queryKey, lookup);
      }
      const { data, error } = await pendingResearch.get(queryKey);
      if (error) throw error;
      if (saved && data?.sources?.length) {
        const key = saved.id + "|" + vintage;
        windowResults.set(key, { status: data.status, sources: mergeSources(windowResults.get(key)?.sources || [], data.sources) });
        render();
      }
      show(mergeSources(sources, data?.sources || []), data?.status === "searching" ? "A search is already in progress. Try again in a moment." : "");
    } catch {
      show(sources, "Source lookup is temporarily unavailable.");
    }
  }

  // ---------- grouping ----------
  function grouped() {
    const byWine = new Map();
    for (const t of tastings.values()) {
      if (!wines.has(t.wineId)) continue;
      if (!byWine.has(t.wineId)) byWine.set(t.wineId, []);
      byWine.get(t.wineId).push(t);
    }
    const out = [];
    for (const [wid, ts] of byWine) {
      const w = wines.get(wid);
      const vmap = new Map();
      for (const t of ts) {
        const k = String(t.vintage);
        if (!vmap.has(k)) vmap.set(k, []);
        vmap.get(k).push(t);
      }
      const vintages = [...vmap.entries()].map(([v, list]) => {
        list.sort((a, b) => b.createdAt - a.createdAt);
        const priced = list.find(x => x.price != null && x.price !== "");
        return { vintage: v, list, avg: avg(list.map(x => x.rating)), lastPrice: priced ? fmtPrice(priced.price) : "" };
      }).sort((a, b) => (a.vintage === "NV") - (b.vintage === "NV") || Number(b.vintage) - Number(a.vintage));
      const best = vintages.reduce((m, v) => v.avg > m.avg ? v : m, vintages[0]);
      out.push({ w, vintages, avg: avg(ts.map(x => x.rating)), count: ts.length, best, latest: Math.max(...ts.map(x => x.createdAt)) });
    }
    return out;
  }

  // ---------- render ----------
  function render() {
    const groups = grouped();
    const allRatings = [...tastings.values()].filter(t => wines.has(t.wineId)).map(t => t.rating);
    $("s-wines").textContent = groups.length;
    $("s-tastings").textContent = allRatings.length;
    $("s-avg").textContent = allRatings.length ? avg(allRatings).toFixed(1) : "–";
    fillDatalists();

    const q = norm($("q").value);
    renderFilters(groups);
    let shown = filteredGroups(groups);
    if (q) shown = shown.filter(g => norm([g.w.producer, g.w.name, g.w.region, g.w.grape, countryFor(g.w), typeFor(g.w), ...g.vintages.map(v => v.vintage)].join(" ")).includes(q));
    const s = $("sort").value;
    shown.sort(s === "recent" ? (a, b) => b.latest - a.latest
      : s === "name" ? (a, b) => norm(a.w.producer).localeCompare(norm(b.w.producer)) || norm(a.w.name).localeCompare(norm(b.w.name))
      : (a, b) => b.avg - a.avg);

    if (loaded) {
      if (!groups.length) setStatus("No wines yet. Tap “+ Add wine” to log your first bottle.");
      else if (!shown.length) setStatus("No wines match your search and filters.");
      else setStatus("");
    }

    $("list").innerHTML = shown.map(g => {
      const b = band(g.avg);
      const metaBits = [g.w.region, countryFor(g.w), typeFor(g.w), g.w.grape].filter(Boolean).map(esc).join(" · ");
      const bestNote = g.vintages.length > 1 ? `Best: ${esc(g.best.vintage)} · ${fmtScore(+g.best.avg.toFixed(1))}` : "";
      const newestKey = g.w.id + "|" + g.vintages[0].vintage;
      const newestOpen = open.has(newestKey);
      return `<article class="wine">
        <div class="wine-head" data-toggle="${esc(newestKey)}" role="button" tabindex="0" aria-expanded="${newestOpen}" aria-label="Show aging details for ${esc(g.w.name)} ${esc(g.vintages[0].vintage)}">
          <div>
            <div class="producer">${esc(g.w.producer)}</div>
            <h2>${esc(g.w.name)}</h2>
            ${metaBits ? `<div class="meta">${metaBits}</div>` : ""}
            <div class="details-hint">Tap for aging details</div>
          </div>
          <div class="score">
            <b class="num">${fmtScore(+g.avg.toFixed(1))}</b>
            <span>${g.count > 1 ? `Avg · ${g.count} tastings` : "Rating"}</span>
            <span class="band ${b.cls}">${b.label}</span>
            ${bestNote ? `<span>${bestNote}</span>` : ""}
          </div>
        </div>
        <div class="vintages">
          ${g.vintages.map(v => {
            const key = g.w.id + "|" + v.vintage;
            const isOpen = open.has(key);
            const vb = band(v.avg);
            const sources = savedSources(g.w, v.vintage);
            const plan = drinkingPlan(g.w, v.vintage, sources);
            const sub = [v.list.length > 1 ? `Avg · ${v.list.length} tastings` : "1 tasting", v.lastPrice].filter(Boolean).join(" · ");
            return `<button class="vrow" type="button" data-toggle="${esc(key)}" aria-expanded="${isOpen}">
                <span class="yr num">${esc(v.vintage)}</span>
                <span><span class="band ${vb.cls}">${vb.label}</span> <span class="sub">${esc(sub)}</span>
                  <div class="bar" aria-hidden="true"><i style="width:${Math.max(0, (v.avg - 50) * 2)}%"></i></div></span>
                <span class="pts num">${fmtScore(+v.avg.toFixed(1))}</span>
                <span class="chev" aria-hidden="true">Aging details ›</span>
                ${isOpen ? "" : `<span class="vintage-window">
                  <strong>${esc(plan.advice)}</strong>
                  <span>Ventana <b>${plan.start}–${plan.end}</b>${plan.windowSource ? "" : " · Estimación de la app"}</span>
                  <span>Mejor momento <b>${esc(plan.peak)}</b>${plan.peakSource ? "" : " · Estimación de la app"}</span>
                  ${decantingLine(g.w, v.vintage, "es", true)}
                </span>`}
              </button>
              ${isOpen ? `<div class="tastings">
                <button class="btn ghost" type="button" data-again="${esc(g.w.id)}" data-vintage="${esc(v.vintage)}">+ Add tasting for ${esc(v.vintage)}</button>
                ${windowCard(g.w, v.vintage, sources, sources.length ? "" : drinkingWindowStatus(key))}
                ${v.list.map(t => `
                <div class="tasting">
                  <span class="p num">${t.rating}</span>
                  <span class="when">${fmtDate(t.createdAt)}${t.price != null && t.price !== "" ? " · " + esc(fmtPrice(t.price)) : ""}</span>
                  <button class="btn" type="button" data-edit="${esc(t.id)}">Edit price / rating</button>
                </div>`).join("")}
              </div>` : ""}`;
          }).join("")}
          <button class="vrow" type="button" data-again="${esc(g.w.id)}" style="color:var(--accent);grid-template-columns:1fr"><span>+ Add another vintage</span></button>
        </div>
      </article>`;
    }).join("");
  }

  function fillDatalists() {
    const ws = [...wines.values()];
    const uniq = (arr) => [...new Map(arr.filter(Boolean).map(x => [norm(x), x.trim()])).values()].sort((a, b) => a.localeCompare(b));
    const opt = (arr) => arr.map(x => `<option value="${esc(x)}"></option>`).join("");
    $("dl-producers").innerHTML = opt(uniq(ws.map(w => w.producer)));
    $("dl-regions").innerHTML = opt(uniq(ws.map(w => w.region)));
    $("dl-grapes").innerHTML = opt(uniq(ws.map(w => w.grape)));
    $("dl-countries").innerHTML = opt(uniq(ws.map(countryFor)));
    $("dl-research-wines").innerHTML = opt(uniq(ws.map(w => w.name)));
    updateNameList();
  }
  function updateNameList() {
    const p = norm($("f-producer").value);
    const names = [...wines.values()].filter(w => !p || norm(w.producer) === p).map(w => w.name);
    $("dl-names").innerHTML = [...new Set(names)].sort().map(x => `<option value="${esc(x)}"></option>`).join("");
  }

  // ---------- form ----------
  const dlg = $("dlg");
  function findWine(p, n) {
    const k = wineKey(p, n);
    for (const w of wines.values()) if (wineKey(w.producer, w.name) === k) return w;
    return null;
  }
  function onWineInput() {
    updateNameList();
    const w = findWine($("f-producer").value, $("f-name").value);
    if (w && $("f-producer").value && $("f-name").value) {
      const vintage = $("f-nv").checked ? "NV" : $("f-vintage").value.trim();
      const repeat = [...tastings.values()].some(t => t.wineId === w.id && String(t.vintage) === vintage);
      $("f-match").textContent = repeat
        ? "This rating counts toward the average for this vintage."
        : "This tasting will be grouped with the other vintages of this wine.";
      if (!$("f-region").value) $("f-region").value = w.region || "";
      if (!$("f-grape").value) $("f-grape").value = w.grape || "";
    } else {
      $("f-match").textContent = "";
    }
  }
  function syncRating(src) {
    const v = Number(src.value);
    if (src.id === "f-range") $("f-rating").value = v; else if (v >= 50 && v <= 100) $("f-range").value = v;
    $("f-band").textContent = v >= 50 && v <= 100 ? band(v).label : "Enter 50–100";
  }

  function openForm({ tasting = null, wineId = null, vintage = null } = {}) {
    editing = tasting ? tasting.id : null;
    $("f-err").textContent = "";
    const w = tasting ? wines.get(tasting.wineId) : wineId ? wines.get(wineId) : null;
    $("f-producer").value = w ? w.producer : "";
    $("f-name").value = w ? w.name : "";
    $("f-region").value = w ? (w.region || "") : "";
    $("f-grape").value = w ? (w.grape || "") : "";
    $("f-country").value = w ? countryFor(w) : "";
    $("f-type").value = w ? typeFor(w) : "";
    const vin = tasting ? String(tasting.vintage) : vintage;
    $("f-nv").checked = vin === "NV";
    $("f-vintage").value = vin && vin !== "NV" ? vin : "";
    $("f-vintage").disabled = vin === "NV";
    $("f-price").value = tasting && tasting.price != null ? tasting.price : "";
    $("f-rating").value = tasting ? tasting.rating : 90;
    syncRating($("f-rating"));
    $("dlg-title").textContent = tasting ? "Edit tasting" : "Add a tasting";
    $("f-delete").hidden = !tasting;
    onWineInput();
    dlg.showModal();
  }

  async function save(e) {
    e.preventDefault();
    const producer = $("f-producer").value.trim();
    const name = $("f-name").value.trim();
    const region = $("f-region").value.trim();
    const grape = $("f-grape").value.trim();
    const country = $("f-country").value.trim().replace(/\s+/g, " ");
    const wineType = $("f-type").value;
    const nv = $("f-nv").checked;
    const vRaw = $("f-vintage").value.trim();
    const rating = Number($("f-rating").value);
    const priceRaw = $("f-price").value.trim();

    const err = (m) => { $("f-err").textContent = m; };
    if (!producer || !name) return err("Enter both the producer and the wine.");
    if (!nv && !/^\d{4}$/.test(vRaw)) return err("Enter a 4-digit vintage, or tick Non-vintage.");
    if (!nv && (Number(vRaw) < 1900 || Number(vRaw) > thisYear + 1)) return err(`Vintage must be between 1900 and ${thisYear + 1}.`);
    if (!Number.isInteger(rating) || rating < 50 || rating > 100) return err("Rating must be a whole number from 50 to 100.");
    const price = priceRaw === "" ? null : Number(priceRaw);
    if (price != null && (!isFinite(price) || price < 0)) return err("Price must be a positive number.");
    const vintage = nv ? "NV" : vRaw;

    $("f-save").disabled = true;
    try {
      let w = findWine(producer, name);
      if (!w) {
        const r = await sb.from("wines").insert({ producer, name, region, grape, country, wine_type: wineType }).select().single();
        if (r.error) throw r.error;
        w = toWine(r.data);
      } else if ((region && region !== w.region) || (grape && grape !== w.grape) ||
          (country && country !== w.country) || (wineType && wineType !== w.type)) {
        const r = await sb.from("wines").update({
          region: region || w.region, grape: grape || w.grape,
          country: country || w.country, wine_type: wineType || w.type,
        }).eq("id", w.id);
        if (r.error) throw r.error;
      }
      const body = { wine_id: w.id, vintage, rating, price };
      let oldWineId = null;
      if (editing) {
        const prev = tastings.get(editing);
        oldWineId = prev && prev.wineId !== w.id ? prev.wineId : null;
        const r = await sb.from("tastings").update(body).eq("id", editing);
        if (r.error) throw r.error;
      } else {
        const r = await sb.from("tastings").insert(body);
        if (r.error) throw r.error;
      }
      if (oldWineId) await removeWineIfEmpty(oldWineId, editing);
      open.add(w.id + "|" + vintage);
      dlg.close();
      void searchDrinkingWindow(w, vintage);
      await refresh();
    } catch {
      err("Couldn't save. Check your connection and try again.");
    } finally {
      $("f-save").disabled = false;
    }
  }

  async function removeWineIfEmpty(wineId, exceptTastingId) {
    const left = [...tastings.values()].some(t => t.wineId === wineId && t.id !== exceptTastingId);
    if (!left) await sb.from("wines").delete().eq("id", wineId);
  }

  let confirmArmed = false;
  async function del() {
    if (!editing) return;
    if (!confirmArmed) {
      confirmArmed = true;
      $("f-delete").textContent = "Tap again to delete";
      setTimeout(() => { confirmArmed = false; $("f-delete").textContent = "Delete tasting"; }, 3000);
      return;
    }
    confirmArmed = false;
    $("f-delete").textContent = "Delete tasting";
    const t = tastings.get(editing);
    try {
      const r = await sb.from("tastings").delete().eq("id", editing);
      if (r.error) throw r.error;
      if (t) await removeWineIfEmpty(t.wineId, editing);
      dlg.close();
      await refresh();
    } catch {
      $("f-err").textContent = "Couldn't delete. Check your connection and try again.";
    }
  }

  // ---------- events ----------
  for (const id of ["f-type", "r-type", "i-type"]) {
    $(id).innerHTML = '<option value="">Unspecified</option>' + wineTypes.map(type => `<option>${type}</option>`).join("");
  }
  function refreshInventory() {
    return loadInventory().catch(() => {
      $("i-message").textContent = "Couldn't load Inventory. Reopen the tab to try again.";
      if (!inventoryLoaded) $("i-count").textContent = "Inventory unavailable";
    });
  }
  function showView(view) {
    for (const tab of ["collection","research","inventory"]) {
      $(tab + "-view").hidden = tab !== view;
      $(tab + "-tab").setAttribute("aria-selected", String(tab === view));
    }
    $("add").hidden = view !== "collection";
    if (view === "inventory" && sb) {
      $("i-message").textContent = "";
      void refreshInventory().then(async () => {
        for (const row of inventory.filter(item => item.quantity > 0)) {
          if ($("inventory-view").hidden) break;
          await lookupInventory(row);
        }
      });
    }
  }
  for (const view of ["collection","research","inventory"]) $(view + "-tab").addEventListener("click", () => showView(view));
  $("i-add").addEventListener("click", () => inventoryForm());
  $("i-cancel").addEventListener("click", () => $("inventory-dialog").close());
  $("inventory-form").addEventListener("submit", saveInventory);
  for (const [id, delta] of [["i-quantity-minus", -1], ["i-quantity-plus", 1]]) {
    $(id).addEventListener("click", () => {
      const input = $("i-quantity");
      input.value = Math.min(Number(input.max), Math.max(Number(input.min), (input.valueAsNumber || 0) + delta));
    });
  }
  $("i-search").addEventListener("input", renderInventory);
  for (const id of ["i-sort","i-region-filter","i-vintage-filter","i-status-filter"]) $(id).addEventListener("change", renderInventory);
  $("i-list").addEventListener("toggle", event => {
    const details = event.target;
    if (!details.dataset.inventoryDetails || !details.isConnected) return;
    const id = details.dataset.inventoryDetails;
    if (details.open) {
      inventoryExpanded.add(id);
      const row = inventory.find(item => item.id === id);
      if (row) void lookupInventory(row);
    } else inventoryExpanded.delete(id);
  }, true);
  $("i-list").addEventListener("click", async event => {
    const button = event.target.closest("[data-inventory-edit],[data-inventory-adjust]");
    if (!button) return;
    const row = inventory.find(item => item.id === (button.dataset.inventoryEdit || button.dataset.inventoryAdjust));
    if (!row || inventoryBusy.has(row.id)) return;
    if (button.dataset.inventoryEdit) return inventoryForm(row);
    const delta = Number(button.dataset.delta);
    const quantity = row.quantity + delta;
    if (quantity < 0 || quantity > 9999) return;
    inventoryBusy.add(row.id);
    renderInventory();
    try {
      await updateInventory(row, { quantity });
      inventory = inventory.map(item => item.id === row.id && item.revision === row.revision
        ? { ...item, quantity, revision: row.revision + 1 } : item);
      $("i-message").textContent = `${delta > 0 ? "Added one bottle of" : "Removed one bottle of"} ${row.name} ${row.vintage}.`;
    } catch (error) {
      $("i-message").textContent = error instanceof Error ? error.message : "Couldn't update the bottle count.";
    } finally {
      inventoryBusy.delete(row.id);
      renderInventory();
      $("i-list").querySelector(`[data-inventory-adjust="${row.id}"][data-delta="${delta}"]`)?.focus();
    }
  });
  $("research-form").addEventListener("submit", findResearchWindow);
  $("filters").addEventListener("change", event => {
    const checkbox = event.target.closest('input[type="checkbox"]');
    if (!checkbox) return;
    const filter = wineFilters[checkbox.closest("details").dataset.filter];
    if (checkbox.checked) filter.add(checkbox.value);
    else filter.delete(checkbox.value);
    render();
  });
  $("filters").addEventListener("click", event => {
    if (event.target.id !== "clear-filters") return;
    Object.values(wineFilters).forEach(filter => filter.clear());
    render();
  });
  $("add").addEventListener("click", () => openForm());
  $("form").addEventListener("submit", save);
  $("f-cancel").addEventListener("click", () => dlg.close());
  $("f-delete").addEventListener("click", del);
  $("f-producer").addEventListener("input", onWineInput);
  $("f-name").addEventListener("input", onWineInput);
  $("f-rating").addEventListener("input", (e) => syncRating(e.target));
  $("f-range").addEventListener("input", (e) => syncRating(e.target));
  $("f-vintage").addEventListener("input", onWineInput);
  $("f-nv").addEventListener("change", (e) => {
    $("f-vintage").disabled = e.target.checked;
    if (e.target.checked) $("f-vintage").value = "";
    onWineInput();
  });
  $("q").addEventListener("input", render);
  $("sort").addEventListener("change", () => { try { localStorage.setItem("wine-sort", $("sort").value); } catch {} render(); });
  try { const s = localStorage.getItem("wine-sort"); if (s) $("sort").value = s; } catch {}

  function toggleVintage(key) {
    if (open.has(key)) {
      open.delete(key);
    } else {
      open.add(key);
      const [wineId, vintage] = key.split("|");
      const wine = wines.get(wineId);
      if (wine) void searchDrinkingWindow(wine, vintage);
    }
    render();
  }

  $("list").addEventListener("click", (e) => {
    const ed = e.target.closest("[data-edit]");
    const ag = e.target.closest("[data-again]");
    const tg = e.target.closest("[data-toggle]");
    if (ed) return openForm({ tasting: tastings.get(ed.dataset.edit) });
    if (ag) return openForm({ wineId: ag.dataset.again, vintage: ag.dataset.vintage || null });
    if (tg) toggleVintage(tg.dataset.toggle);
  });
  $("list").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const tg = e.target.closest("[data-toggle]");
    if (!tg || tg.classList.contains("vrow")) return;
    e.preventDefault();
    toggleVintage(tg.dataset.toggle);
  });

  // Pick up friends' changes when the app comes back to the foreground, and every minute while open.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && sb) {
      refresh();
      if (!$("inventory-view").hidden) refreshInventory();
    }
  });
  setInterval(() => { if (!document.hidden && sb) refresh(); }, 60000);

  // ---------- start ----------
  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY || window.SUPABASE_URL.includes("YOUR_")) {
    setStatus("The database isn't connected yet.", true);
    $("add").disabled = true;
    return;
  }
  sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  refresh();
})();
