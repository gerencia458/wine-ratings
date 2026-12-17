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

  let sb = null;
  let wines = new Map();      // id -> {id, producer, name, region, grape}
  let tastings = new Map();   // id -> {id, wineId, vintage, rating, price, createdAt}
  let loaded = false;
  const open = new Set();
  const windowResults = new Map();
  const activeLookups = new Set();
  const attemptedLookups = new Set();
  let editing = null;

  function setStatus(msg, err) {
    const el = $("status");
    if (!msg) { el.hidden = true; return; }
    el.hidden = false; el.textContent = msg; el.classList.toggle("err", !!err);
  }

  // ---------- data ----------
  const toWine = (r) => ({ id: r.id, producer: r.producer, name: r.name, region: r.region || "", grape: r.grape || "" });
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
  }

  async function refresh() {
    try { await load(); }
    catch { setStatus(loaded ? "Couldn't refresh. Showing the last loaded list." : "Couldn't load wines. Check your connection and reopen the app.", true); }
  }

  async function searchDrinkingWindow(wine, vintage) {
    const key = wine.id + "|" + vintage;
    if (vintage === "NV" || publishedCellarSources(wine, vintage).length ||
        windowResults.get(key)?.status === "found" || attemptedLookups.has(key)) return;
    attemptedLookups.add(key);
    activeLookups.add(key);
    try {
      const { data, error } = await sb.functions.invoke("drinking-window", {
        body: { wineId: wine.id, vintage },
      });
      windowResults.set(key, error || !data ? { status: "unavailable" } : data);
    } catch {
      windowResults.set(key, { status: "unavailable" });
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
    let shown = groups;
    if (q) shown = groups.filter(g => norm([g.w.producer, g.w.name, g.w.region, g.w.grape, ...g.vintages.map(v => v.vintage)].join(" ")).includes(q));
    const s = $("sort").value;
    shown.sort(s === "recent" ? (a, b) => b.latest - a.latest
      : s === "name" ? (a, b) => norm(a.w.producer).localeCompare(norm(b.w.producer)) || norm(a.w.name).localeCompare(norm(b.w.name))
      : (a, b) => b.avg - a.avg);

    if (loaded) {
      if (!groups.length) setStatus("No wines yet. Tap “+ Add wine” to log your first bottle.");
      else if (!shown.length) setStatus("No wines match “" + $("q").value + "”.");
      else setStatus("");
    }

    $("list").innerHTML = shown.map(g => {
      const b = band(g.avg);
      const metaBits = [g.w.region, g.w.grape].filter(Boolean).map(esc).join(" · ");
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
            const sources = [...publishedCellarSources(g.w, v.vintage)];
            if (!sources.length) {
              sources.push(...(windowResults.get(key)?.sources || [])
                .filter(source => /^https:\/\//i.test(source.url)));
            }
            const sub = [v.list.length > 1 ? `Avg · ${v.list.length} tastings` : "1 tasting", v.lastPrice].filter(Boolean).join(" · ");
            return `<button class="vrow" type="button" data-toggle="${esc(key)}" aria-expanded="${isOpen}">
                <span class="yr num">${esc(v.vintage)}</span>
                <span><span class="band ${vb.cls}">${vb.label}</span> <span class="sub">${esc(sub)}</span>
                  <div class="bar" aria-hidden="true"><i style="width:${Math.max(0, (v.avg - 50) * 2)}%"></i></div></span>
                <span class="pts num">${fmtScore(+v.avg.toFixed(1))}</span>
                <span class="chev" aria-hidden="true">Aging details ›</span>
              </button>
              ${isOpen ? `<div class="tastings">
                <button class="btn ghost" type="button" data-again="${esc(g.w.id)}" data-vintage="${esc(v.vintage)}">+ Add tasting for ${esc(v.vintage)}</button>
                <aside class="cellar-note">
                  <div class="cellar-head"><b>Drinking window</b></div>
                  ${sources.map(s => `
                    <div class="cellar-links">
                      <strong>${esc(s.guidance)}</strong>
                      <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>
                      <span>${esc(s.kind)}</span>
                    </div>`).join("") || `<p class="cellar-warning" role="status">${esc(drinkingWindowStatus(key))}</p>`}
                  <div class="cellar-links source-checks"><span>Look up this wine:</span>${researchLinks(g.w, v.vintage).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join("")}</div>
                </aside>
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
        const r = await sb.from("wines").insert({ producer, name, region, grape }).select().single();
        if (r.error) throw r.error;
        w = toWine(r.data);
      } else if ((region && region !== w.region) || (grape && grape !== w.grape)) {
        const r = await sb.from("wines").update({ region: region || w.region, grape: grape || w.grape }).eq("id", w.id);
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
  document.addEventListener("visibilitychange", () => { if (!document.hidden && sb) refresh(); });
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
