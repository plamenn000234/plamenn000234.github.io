// Google Play phone screenshots v12 (1620 x 2880) for people who cook at home, in the look of the pass: graphite head, steel shelf, the dishes as engravings.
// Drafts: nothing here goes to Google Play without the owner's OK. Run from the repo root with the repo served locally:
//   python3 -m http.server 8765 &   node tools/store_shots_v12.mjs [en|es]   -> store/screenshots-v12/<lang>/*.png        (ONLY=03 takes one)
//   TAB=1 node tools/store_shots_v12.mjs [en|es]   -> the same eight on a tablet, 2560 x 1440, in <out>/<lang>-tablet/
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { existsSync, mkdirSync, readFileSync } from "node:fs";

const L = process.argv[2] || "en", ES = L === "es", TAB = !!process.env.TAB, BASE = process.env.BASE || "http://localhost:8765/v3/", OUT = `${process.env.OUT || "store/screenshots-v12"}/${L}${TAB ? "-tablet" : ""}`;
const N = Object.keys(JSON.parse(readFileSync("app/src/core/sets.json", "utf8")).r).length;
const CARDS = (Math.floor(JSON.parse(readFileSync("index.json", "utf8")).r.length / 100) * 100).toLocaleString("en").replace(",", ES ? "." : ",");
const b64 = (f) => readFileSync(f).toString("base64"), font = (f) => `data:font/woff2;base64,${b64("app/public/fonts/" + f)}`;
const art = (k) => "data:image/webp;base64," + b64([`tools/site-data/home-art/${k}.webp`, `tools/site-data/card-art/${k}.webp`].find(existsSync));
const t = (en, es) => (ES ? es : en);
const top = (sel, gap = 84) => (p) => p.evaluate(([s, g]) => { const e = document.querySelector(s); if (e) scrollBy(0, e.getBoundingClientRect().top - g); }, [sel, gap]);
const DAYS = t(["Mon", "Tue", "Wed", "Thu", "Fri"], ["Lun", "Mar", "Mié", "Jue", "Vie"]), DAYC = ["#1F5FB8", "#F2BE2E", "#C4232E", "#7A4A2B", "#2A8C46"];
// name, address, heading, line under it, what to do first, look: dark or light, drawings on the shelf or one beside the phone [name, x, y, width]
const SHOTS = [
  { n: "01_set", a: "#set-comfort", h: t("Cook once,<br>eat all week", "Cocina una vez,<br>cena toda la semana"), s: t("Three dishes on Sunday, dinner for five evenings", "Tres platos el domingo, cena para cinco noches"), dark: 1, shelf: ["leek", "goulash", "cottage"], days: 1, do: top(".tk, .ticket", 70) },
  { n: "02_year", a: "#year", h: t("Dinners for<br>every week", "Cenas para<br>cada semana"), s: t("52 weeks, three dinners each, in season order", "52 semanas, tres cenas cada una, de temporada"), do: top(".tk", 118), side: ["asparagusquiche", 690, 60, 350] },
  { n: "03_shop", a: "#week?v=2", h: t("One list,<br>one shop", "Una lista,<br>una compra"), s: t("Sorted by shop section, for the people you cook for", "Por secciones del súper y para los que sois"), dark: 1, do: top(".segw", 70), side: ["l-purchasing", 700, 42, 316] },
  { n: "04_plan", a: "#session", h: t("Three dishes,<br>one plan", "Tres platos,<br>un plan"), s: t("Every step by the minute, with timers", "Cada paso al minuto, con temporizadores"), do: top(".page ol, .page .sec", 90), side: ["k-quick", 768, 56, 276] },
  { n: "05_week", a: "#week", h: t("What is<br>for dinner?", "¿Qué hay<br>de cena?"), s: t("What to eat and what to thaw, day by day", "Qué comer y qué descongelar, día a día"), dark: 1, do: (p) => p.evaluate((d) => { const e = [...document.querySelectorAll(".page *")].reverse().find((x) => x.textContent.trim().toLowerCase().startsWith(d)); if (e) scrollBy(0, e.getBoundingClientRect().top - 94); }, t("monday", "lunes")), side: ["carrotsoup", 700, 70, 330] },
  { n: "06_dish", a: "#h-goulash", h: t("Recipes in<br>plain words", "Recetas<br>muy claras"), s: t("Spoons, cups, grams and pounds", "Cucharadas, tazas y gramos"), do: null, side: ["butterchicken", 700, 60, 340] },
  { n: "07_find", a: t("#dinners?q=chicken", "#dinners?q=pollo"), h: t("What can<br>I cook?", "¿Qué puedo<br>cocinar?"), s: t(`${N} home dishes, found by what is in the fridge`, `${N} platos caseros con lo que hay en la nevera`), dark: 1, do: top(".sq", 86), side: ["fridge", 730, 44, 310] },
  { n: "08_all", a: "#recipes", h: t(`${CARDS}+ recipes<br>to cook`, `Más de ${CARDS}<br>recetas`), s: t("World cuisines, baking, desserts, holidays", "Cocinas del mundo, pan, postres y fiestas"), shelf: ["tagine", "nigiri", "cake", "taco"], do: top(".dish, .tiles, h2", 90) },
];
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const phone = async () => { const c = await b.newContext({ viewport: TAB ? { width: 1180, height: 760 } : { width: 390, height: 780 }, deviceScaleFactor: TAB ? 2 : 3, serviceWorkers: "block", locale: ES ? "es-ES" : "en-GB" }); await c.addInitScript(first, L); return c; };
const first = (l) => { const s = (k, v) => localStorage.getItem(k) ?? localStorage.setItem(k, v); s("bb-tour3", "1"); s("bb-role", '"home"'); s("bb-news3", '"2027-01-01"'); s("bb-first", "2027-01-05"); s("bb-season", '{"off":true}'); s("bb-theme", '"light"'); s("cs-lang", l); };
const quiet = async (p, at) => { await p.clock.setFixedTime(new Date(at)); await p.route(/fonts\.gstatic\.com|accounts\.google\.com/, (r) => r.abort()); return p; };
// The year is taken on the Saturday before week 1, in a clean app with no week planned yet; the rest on a cooking weekend.
const page = await quiet(await (await phone()).newPage(), "2027-01-09T09:30:00");
await page.goto(BASE + "#set-comfort"); await page.click(t("text=Put into my week", "text=/a mi semana/i")); await page.waitForTimeout(800);
const frame = await (await b.newContext({ viewport: TAB ? { width: 1280, height: 720 } : { width: 1080, height: 1920 }, deviceScaleFactor: TAB ? 2 : 1.5 })).newPage();
for (const x of SHOTS) {
  if (process.env.ONLY && !x.n.includes(process.env.ONLY)) continue;
  const p = x.n === "02_year" ? await quiet(await (await phone()).newPage(), "2027-01-02T09:30:00") : page;
  await p.goto("about:blank"); await p.goto(BASE + x.a); await p.waitForLoadState("networkidle"); await p.waitForTimeout(1300);
  if (x.do) { if (TAB && x.n === "05_week") await p.evaluate(() => scrollBy(0, 330)); else await x.do(p); await p.waitForTimeout(700); }
  const png = (await p.screenshot()).toString("base64"), y = x.shelf ? (x.days ? 910 : 830) : 500, w = x.shelf?.length > 3 ? 250 : 306, img = (k, px, py, pw, c = "") => `<img class="art ${c}" src="${art(k)}" style="left:${px}px;top:${py}px;width:${pw}px;height:${pw}px">`;
  await frame.setContent(`<html><head><style>
    @font-face{font-family:A;src:url(${font("archivo-cond-latin-wght.woff2")});font-weight:100 900}@font-face{font-family:P;src:url(${font("ibm-plex-sans-latin-wdth.woff2")});font-weight:100 700}
    body{margin:0;width:1080px;height:1920px;overflow:hidden;position:relative;background:${x.dark ? "#1B1E23" : "#E6E8EA"};color:${x.dark ? "#fff" : "#14171B"};font-family:P}
    h1{position:absolute;left:76px;top:76px;margin:0;font:800 ${ES ? 122 : 138}px/.98 A;letter-spacing:-.015em;white-space:nowrap}p{position:absolute;left:80px;top:366px;margin:0;font:500 39px/1.3 P;color:${x.dark ? "#B9C0C8" : "#4A5058"}}
    .art{position:absolute;object-fit:contain}.stand{object-position:50% 100%}
    .steel{position:absolute;left:0;right:0;height:22px;background:linear-gradient(#F4F6F8,#B9C1C9 45%,#7E8790)}.tags{position:absolute;left:0;right:0;display:flex;justify-content:center;gap:18px}.tags b{width:150px;height:82px;display:grid;place-items:center;color:#fff;font:700 38px P}
    .ph{position:absolute;left:${x.shelf ? 110 : 92}px;top:${y}px;width:${x.shelf ? 860 : 896}px;height:1900px;border-radius:74px;background:#0B0C0E;box-shadow:0 34px 80px rgba(0,0,0,${x.dark ? 0.55 : 0.28}),inset 0 0 0 3px #3A3F46}.ph img{position:absolute;left:18px;top:18px;width:calc(100% - 36px);border-radius:58px}
  </style></head><body><h1>${x.h}</h1><p>${x.s}</p>
    ${x.shelf ? x.shelf.map((k, i) => img(k, 540 + (i - (x.shelf.length - 1) / 2) * (w + (x.shelf.length > 3 ? -12 : 6)) - w / 2, 758 - w, w, "stand")).join("") + `<div class="steel" style="top:736px"></div>` : ""}
    ${x.days ? `<div class="tags" style="top:758px">${DAYS.map((d, i) => `<b style="background:${DAYC[i]}${i === 1 ? ";color:#14171B" : ""}">${d}</b>`).join("")}</div>` : ""}
    ${x.side?.[3] ? img(...x.side) : ""}<div class="ph"><img src="data:image/png;base64,${png}"></div></body></html>`);
  if (TAB) {
    const row = x.shelf || [x.side[0]], long = x.h.length > 32, aw = row.length > 3 || long ? 118 : row.length > 1 ? 132 : 176;
    await frame.setContent(`<html><head><style>
      @font-face{font-family:A;src:url(${font("archivo-cond-latin-wght.woff2")});font-weight:100 900}@font-face{font-family:P;src:url(${font("ibm-plex-sans-latin-wdth.woff2")});font-weight:100 700}
      body{margin:0;width:1280px;height:720px;overflow:hidden;position:relative;background:${x.dark ? "#1B1E23" : "#E6E8EA"};color:${x.dark ? "#fff" : "#14171B"};font-family:P}
      h1{position:absolute;left:84px;top:${long ? 44 : 34}px;margin:0;font:800 ${long ? 55 : 70}px/1 A;letter-spacing:-.015em;white-space:nowrap}p{position:absolute;left:86px;top:116px;margin:0;font:500 24px/1.3 P;color:${x.dark ? "#B9C0C8" : "#4A5058"}}
      .row{position:absolute;right:84px;top:${row.length > 1 ? 32 : 8}px;display:flex;gap:4px}.row img{width:${aw}px;height:${aw}px;object-fit:contain;object-position:50% 100%}
      .tab{position:absolute;left:84px;top:182px;width:1112px;height:900px;border-radius:30px;background:#0B0C0E;box-shadow:0 24px 60px rgba(0,0,0,${x.dark ? 0.55 : 0.28}),inset 0 0 0 2px #3A3F46}.tab img{position:absolute;left:14px;top:14px;width:calc(100% - 28px);border-radius:18px}
    </style></head><body><h1>${x.h.replace("<br>", " ")}</h1><p>${x.s}</p><div class="row">${row.map((k) => `<img src="${art(k)}">`).join("")}</div><div class="tab"><img src="data:image/png;base64,${png}"></div></body></html>`);
  }
  await frame.evaluate(() => document.fonts.ready); await frame.waitForTimeout(250);
  await frame.screenshot({ path: `${OUT}/${x.n}.png` }); console.log("ok", x.n);
}
await b.close();
