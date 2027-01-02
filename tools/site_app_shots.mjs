// Pictures of the app for toquebook.app: the professional screens in English and Spanish, the home screens in Spanish
// (the English home ones are store/screenshots-v11, tools/store_shots_home.mjs). Same frame as there, so one row reads as one set.
// Run from the repo root with the repo served locally (needs python3 with Pillow for the WebP files):
//   python3 -m http.server 8765 &   node tools/site_app_shots.mjs   -> tools/site-data/app/{pro-en,pro-es,home-es,hero}/*.webp
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync, readFileSync, rmSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";

const BASE = process.env.BASE || "http://localhost:8765/v3/", OUT = "tools/site-data/app", TMP = tmpdir() + "/tq-app-shots";
const DISH = "d6c7599a"; // Bœuf bourguignon, the sample card of the site
const CARDS = Math.floor(JSON.parse(readFileSync("index.json", "utf8")).r.length / 100) * 100, learn = JSON.parse(readFileSync("learn.json", "utf8"));
const LESSONS = learn.mods.reduce((n, m) => n + m.L.length, 0);
const n = (x, l) => (l === "es" ? String(x).replace(/\B(?=(\d{3})+$)/g, ".") : x.toLocaleString("en"));
const MENU = "#guest?d=" + Buffer.from(JSON.stringify({ n: "Gala dinner", d: ["43fc74fc", "0c385889", DISH, "2cb1dc4a", "1b695f7f"] })).toString("base64url");
const top = (sel, gap) => (p) => p.evaluate(([s, g]) => { const e = document.querySelector(s); if (e) scrollBy(0, e.getBoundingClientRect().top - g); }, [sel, gap]);
const next = (k) => async (p) => { for (let i = 0; i < k; i++) { await p.locator("button").filter({ hasText: /next step/i }).first().click(); await p.waitForTimeout(300); } };
// [file, address, {lang: [heading, line under it]}, before the picture, drawing]
const PRO = [
  ["01_card", "#r-" + DISH + "?p=80", { en: [`${n(CARDS, "en")}+<br>tech cards`, "In grams, for 80 guests or 800"], es: [`Más de ${n(CARDS, "es")}<br>fichas técnicas`, "En gramos, para 80 comensales o para 800"] }, null],
  ["02_cook", "#cook-" + DISH + "?p=80", { en: ["Cook mode at<br>the stove", "One step at a time, with its grams and timer"] }, next(3)],  // the steps of a card are in English, so no Spanish picture
  ["03_order", "#kitchen", { en: ["One order list<br>for the menu", "By section and supplier, with trim loss"], es: ["Una lista de<br>pedido por menú", "Por partida y proveedor, con mermas"] }, top(".ticket", 90)],
  ["04_allergens", MENU, { en: ["14 allergens<br>for guests", "The whole menu behind one QR code"], es: ["14 alérgenos<br>para la sala", "Todo el menú en un código QR"] }, null],
  ["05_cost", "#tool-cost", { en: ["Food cost and<br>menu price", "One of 18 calculators, all offline"], es: ["Escandallo y<br>precio de carta", "Una de 18 calculadoras, sin conexión"] }, null],
  ["06_learn", "#learn", { en: [`${LESSONS} lessons<br>for the brigade`, "Tests and certificates, free"], es: [`${LESSONS} lecciones<br>para la brigada`, "Tests y certificados, gratis"] }, null],
];
const HOME = [
  ["01_year", "#year", { es: ["Cenas para<br>cada semana", "52 semanas, tres cenas en cada una"] }, top(".tk", 118)],
  ["02_set", "#set-comfort", { es: ["Cocina un día,<br>cena toda la semana", "Tres platos el domingo, cinco cenas"] }, null],
  ["03_shop", "#week?v=2", { es: ["Una sola lista<br>de la compra", "Ordenada por secciones de la tienda"] }, top(".segw", 70)],
  ["04_plan", "#session", { es: ["Tres platos,<br>un plan", "Cada paso con su minuto y su tiempo"] }, top(".page ol, .page .sec", 90)],
  ["05_week", "#week", { es: ["Ya sabes qué<br>hay de cena", "Qué comer y qué descongelar cada día"] }, null],
  ["06_dish", "#h-goulash", { es: ["Recetas en<br>palabras sencillas", "Cucharadas, tazas y gramos"] }, top(".bar", 80)],
];
const ORDER = { name: "Gala dinner", date: "2027-02-12", pax: 80, reserve: 10, sid: null, lines: [DISH, "0c385889", "2cb1dc4a", "1b695f7f", "43fc74fc"].map((id) => ({ id, pax: null, mode: "plated", gpg: null, pre: null, k: 1 })) };
const LEARN = { done: {}, quiz: {}, name: "", miss: {}, streak: { last: "", n: 0 }, tasks: {} };
learn.mods.slice(0, 5).forEach((m, i) => { m.L.forEach((l) => (LEARN.done[l.id] = 1764000000000)); if (i < 4) LEARN.quiz[m.id] = { best: 100, pass: true, at: 1764000000000 }; });
const font = (f) => `data:font/woff2;base64,${readFileSync("app/public/fonts/" + f).toString("base64")}`;
const FACES = `@font-face{font-family:P;src:url(${font("ibm-plex-sans-latin-wdth.woff2")});font-weight:100 700;font-stretch:75% 100%}`;

rmSync(TMP, { recursive: true, force: true }); const b = await chromium.launch();
async function phone(lang, role) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.2, serviceWorkers: "block", locale: lang === "es" ? "es-ES" : "en-GB" });
  await c.addInitScript(([l, r, o, le]) => {
    const s = (k, v) => localStorage.getItem(k) ?? localStorage.setItem(k, v);
    s("cs-lang", l); s("bb-tour3", "1"); s("bb-role", JSON.stringify(r)); s("bb-news3", '"2027-12-31"'); s("bb-first", "2027-01-05"); s("bb-season", '{"off":true}');
    if (r !== "home") { s("bb-order", JSON.stringify(o)); s("bb-learn", JSON.stringify(le)); }
  }, [lang, role, ORDER, LEARN]);
  const p = await c.newPage(); await p.route(/fonts\.gstatic\.com|accounts\.google\.com/, (r) => r.abort());
  await p.clock.setFixedTime(new Date(role === "home" ? "2027-01-09T09:30:00" : "2027-02-10T08:30:00")); return p;
}
async function row(dir, lang, role, shots) {
  mkdirSync(`${TMP}/${dir}`, { recursive: true });
  const p = await phone(lang, role), frame = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
  if (role === "home") { await p.goto(BASE + "#set-comfort"); await p.waitForLoadState("networkidle"); await p.locator("main button, .page button").filter({ hasText: /semana/i }).first().click(); await p.waitForTimeout(800); }
  for (const [name, hash, t, prep] of shots) {
    if (!t[lang]) continue;
    await p.goto("about:blank"); await p.goto(BASE + hash); await p.waitForLoadState("networkidle"); await p.waitForTimeout(hash.startsWith("#cook") ? 3000 : 1300);
    if (prep) { await prep(p); await p.waitForTimeout(600); }
    const png = (await p.screenshot()).toString("base64");
    await frame.setContent(`<html><head><style>${FACES}body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#E6E8EA;color:#14171B;font-family:P}
      h1{position:absolute;left:84px;top:84px;margin:0;font:700 128px/1 P;font-stretch:75%;letter-spacing:-.015em;white-space:nowrap}p{position:absolute;left:88px;top:374px;margin:0;font:500 39px/1.3 P;color:#4A5058}
      .ph{position:absolute;left:92px;top:478px;width:896px;height:1560px;border-radius:70px;background:#0B0C0E;box-shadow:0 34px 70px rgba(20,23,27,.28)}.ph img{position:absolute;left:18px;top:18px;width:860px;border-radius:54px}
    </style></head><body><h1>${t[lang][0]}</h1><p>${t[lang][1]}</p><div class="ph"><img src="data:image/png;base64,${png}"></div></body></html>`);
    await frame.evaluate(() => { const h = document.querySelector("h1"); let s = 128; while (h.scrollWidth > 920 && s > 80) h.style.fontSize = (s -= 4) + "px"; return document.fonts.ready; }); await frame.waitForTimeout(200);
    await frame.screenshot({ path: `${TMP}/${dir}/${name}.png` }); console.log("ok", dir, name);
  }
}
// two phones without a heading for the home page and the app page: a ready set and its shopping list
async function hero(lang) {
  mkdirSync(`${TMP}/hero`, { recursive: true });
  const p = await phone(lang, "home"), frame = await (await b.newContext({ viewport: { width: 560, height: 901 } })).newPage();
  await p.goto(BASE + "#set-comfort"); await p.waitForLoadState("networkidle"); await p.waitForTimeout(900);
  const shot = async (name) => {
    const png = (await p.screenshot()).toString("base64");
    await frame.setContent(`<body style="margin:0;background:none"><div style="position:absolute;inset:0 0 -80px;border-radius:72px;background:#0B0C0E"></div><img style="position:absolute;left:11px;top:11px;width:538px;border-radius:60px" src="data:image/png;base64,${png}"></body>`);
    await frame.waitForTimeout(200); await frame.screenshot({ path: `${TMP}/hero/${name}-${lang}.png`, omitBackground: true }); console.log("ok hero", name, lang);
  };
  await shot("week");
  await p.locator("main button, .page button").filter({ hasText: /into my week|semana/i }).first().click(); await p.waitForTimeout(800);
  await p.goto("about:blank"); await p.goto(BASE + "#week?v=2"); await p.waitForLoadState("networkidle"); await p.waitForTimeout(1200); await top(".segw", 76)(p); await p.waitForTimeout(400); await shot("shop");
}
const only = process.env.ONLY || "";
await Promise.all([["pro-en", "en", "chef", PRO], ["pro-es", "es", "chef", PRO], ["home-es", "es", "home", HOME]].filter((x) => x[0].includes(only)).map((x) => row(...x)).concat("hero".includes(only) ? [hero("en"), hero("es")] : []));
await b.close();
for (const d of readdirSync(TMP)) { rmSync(`${OUT}/${d}`, { recursive: true, force: true }); mkdirSync(`${OUT}/${d}`, { recursive: true }); }
execFileSync("python3", ["-I", "-c", "import sys,glob,os\nfrom PIL import Image\nfor f in glob.glob(sys.argv[1]+'/*/*.png'):\n    h='/hero/' in f; im=Image.open(f); (im if h else im.convert('RGB').resize((440,782),Image.LANCZOS)).save(os.path.join(sys.argv[2],os.path.relpath(f,sys.argv[1])[:-4]+'.webp'),quality=80,method=6)", TMP, OUT], { stdio: "inherit" });
