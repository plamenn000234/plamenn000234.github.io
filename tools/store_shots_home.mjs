// Google Play phone screenshots v11 (1080 x 1920) for people who cook at home: a ready set, the year, the shopping list, the plan.
// Drafts: nothing here goes to Google Play without the owner's OK. Run from the repo root with the repo served locally:
//   python3 -m http.server 8765 &   node tools/store_shots_home.mjs   -> store/screenshots-v11/*.png
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync, readFileSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:8765/v3/", OUT = process.env.OUT || "store/screenshots-v11", SET = "comfort";
const D = JSON.parse(readFileSync("app/src/core/sets.json", "utf8")), N = Object.keys(D.r).length;
const CARDS = (Math.floor(JSON.parse(readFileSync("index.json", "utf8")).r.length / 100) * 100).toLocaleString("en");
const font = (f) => `data:font/woff2;base64,${readFileSync("app/public/fonts/" + f).toString("base64")}`;
const top = (sel, gap = 84) => (p) => p.evaluate(([s, g]) => { const e = document.querySelector(s); if (e) scrollBy(0, e.getBoundingClientRect().top - g); }, [sel, gap]);
// [file, address, heading, a line under it, what to do before the picture]
const SHOTS = [
  ["01_set", "#set-" + SET, "Cook once,<br>eat all week", "Three dishes on Sunday, dinner for five evenings", null, "gyuvech"],
  ["02_year", "#year", "Dinners for<br>every week", "52 weeks, three dinners each, in season order", top(".tk", 118)],
  ["03_shop", "#week?v=2", "One shopping list<br>for the week", "Sorted by shop section, for the people you cook for", top(".segw", 70)],
  ["04_plan", "#session", "Three dishes,<br>one cooking plan", "Every step by the minute, with timers", top(".page ol, .page .sec", 90)],
  ["05_week", "#week", "Know what is<br>for dinner", "What to eat and what to thaw, day by day", (p) => p.evaluate(() => { const e = [...document.querySelectorAll(".page *")].reverse().find((x) => /^Monday/.test(x.textContent.trim())); if (e) scrollBy(0, e.getBoundingClientRect().top - 94); })],
  ["06_dish", "#h-goulash", "Recipes in<br>plain words", "Spoons, cups, grams and pounds", top(".bar", 80), "pan"],
  ["07_find", "#dinners?q=chicken", "Dinner from what<br>is in the fridge", N + " home dishes that keep or freeze", top(".sq", 86)],
  ["08_all", "#recipes", CARDS + "+ recipes<br>to cook", "World cuisines, baking, desserts, holidays", top(".mast + *", 80)],
];
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const phone = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.2, serviceWorkers: "block" }); await c.addInitScript(first); return c; };
const first = () => { const s = (k, v) => localStorage.getItem(k) ?? localStorage.setItem(k, v); s("bb-tour3", "1"); s("bb-role", '"home"'); s("bb-news3", '"2027-01-01"'); s("bb-first", "2027-01-05"); s("bb-season", '{"off":true}'); };
const app = await phone();
async function yearPage() { const y = await (await phone()).newPage(); await y.clock.setFixedTime(new Date("2027-01-02T09:30:00")); await y.route(/fonts\.gstatic\.com|accounts\.google\.com/, (r) => r.abort()); return y; }
// The year is taken on the Saturday before week 1, in a clean app with no week planned yet; the rest on a cooking weekend.
let p = await app.newPage(); const page = p;
await p.clock.setFixedTime(new Date("2027-01-09T09:30:00"));
await p.route(/fonts\.gstatic\.com|accounts\.google\.com/, (r) => r.abort());
await p.goto(BASE + "#set-" + SET); await p.click("text=Put into my week"); await p.waitForTimeout(800);
const frame = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
for (const [name, hash, h, sub, prep, art] of SHOTS) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
  if (name === "02_year") p = await yearPage(); else p = page;
  await p.goto("about:blank"); await p.goto(BASE + hash); await p.waitForLoadState("networkidle"); await p.waitForTimeout(1300);
  if (prep) { await prep(p); await p.waitForTimeout(600); }
  const png = (await p.screenshot()).toString("base64");
  await frame.setContent(`<html><head><style>
    @font-face{font-family:A;src:url(${font("archivo-cond-latin-wght.woff2")});font-weight:100 900}@font-face{font-family:P;src:url(${font("ibm-plex-sans-latin-wdth.woff2")});font-weight:100 700}
    body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#E6E8EA;color:#14171B;font-family:P}
    h1{position:absolute;left:84px;top:84px;margin:0;font:800 136px/.98 A;letter-spacing:-.015em}p{position:absolute;left:88px;top:374px;margin:0;font:500 39px/1.3 P;color:#4A5058}
    .art{position:absolute;right:56px;top:70px;width:290px;height:290px;object-fit:contain}.ph{position:absolute;left:92px;top:478px;width:896px;height:1560px;border-radius:70px;background:#0B0C0E;box-shadow:0 34px 70px rgba(20,23,27,.28)}.ph img{position:absolute;left:18px;top:18px;width:860px;border-radius:54px}
  </style></head><body><h1>${h}</h1><p>${sub}</p>${art ? `<img class="art" src="data:image/webp;base64,${readFileSync("img/dish/" + art + ".webp").toString("base64")}">` : ""}<div class="ph"><img src="data:image/png;base64,${png}"></div></body></html>`);
  await frame.evaluate(() => document.fonts.ready); await frame.waitForTimeout(250);
  await frame.screenshot({ path: `${OUT}/${name}.png` }); console.log("ok", name);
}
await b.close();
