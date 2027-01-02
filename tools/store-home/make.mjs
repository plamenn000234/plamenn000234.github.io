// Google Play banner and 30 s promo for home cooks (drafts: nothing goes to Google Play without the owner's OK).
// From the repo root, with the repo served locally:  python3 -m http.server 8765 &
//   node tools/store-home/make.mjs banner            -> store/feature-graphic-home-1024x500.png and -es.png
//   node tools/store-home/make.mjs stills            -> OUT/<shot>_<second>.jpg, a few per shot, to look at first
//   node tools/store-home/make.mjs film              -> OUT/f/00000.jpg ... (900 frames; PROMO_LANG=es for Spanish); then tools/store-home/sound.sh joins them with the sound
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE || "http://localhost:8765", OUT = process.env.OUT || "/tmp/store-home", FPS = 30, SET = "light";
// [shot, seconds, the date on the phone, is the week already planned, seconds for the stills]
const SHOTS = [["open", 4, "2027-01-02T09:30:00", 0, [1, 3.5]], ["year", 5.5, "2027-01-02T09:30:00", 0, [0.8, 3.4, 5]], ["shop", 4.5, "2027-01-02T09:30:00", 1, [0.8, 1.6, 2.8, 4.3]], ["plan", 3.5, "2027-01-03T10:00:00", 1, [1, 3.3]], ["week", 3.5, "2027-01-04T17:30:00", 1, [0.8, 3]], ["wall", 5.5, "2027-01-04T17:30:00", 0, [0.2, 1, 5.4]], ["end", 3.5, "2027-01-04T17:30:00", 0, [2]]];
const ES = process.env.PROMO_LANG === "es";
const mode = process.argv[2] || "stills"; mkdirSync(OUT + "/f", { recursive: true });
const b = await chromium.launch();
if (mode === "banner") {
  const p = await b.newPage({ viewport: { width: 1024, height: 500 } }); for (const l of ["", "es"]) {
    await p.goto(BASE + "/tools/store-home/banner.html" + (l && "?" + l)); await p.waitForLoadState("networkidle"); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${process.env.DIR || "store"}/feature-graphic-home-1024x500${l && "-" + l}.png` });
  } await b.close(); process.exit();
}
const only = process.env.ONLY?.split(",");
let at = 0; const jobs = SHOTS.map((s) => { const j = [...s, Math.round(at * FPS)]; at += s[1]; return j; }).filter((s) => !only || only.includes(s[0]));
await Promise.all(jobs.map(async ([shot, secs, date, planned, look, from]) => {
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: "block", reducedMotion: "reduce" });
  await c.addInitScript((es) => { if (es) localStorage.setItem("cs-lang", "es"); const s = (k, v) => localStorage.getItem(k) ?? localStorage.setItem(k, v); s("bb-tour3", "1"); s("bb-role", '"home"'); s("bb-news3", '"2027-01-01"'); s("bb-first", "2027-01-01"); s("bb-season", '{"off":true}'); }, ES);
  const p = await c.newPage(); await p.route(/fonts\.gstatic\.com|accounts\.google\.com/, (r) => r.abort());
  if (planned) { await p.clock.setFixedTime(new Date("2027-01-02T09:30:00")); await p.goto(BASE + "/v3/#set-" + SET); await p.click(ES ? "text=/a mi semana/i" : "text=Put into my week"); await p.waitForTimeout(800); }
  await p.clock.setFixedTime(new Date(date)); await p.goto(BASE + "/tools/store-home/promo.html?shot=" + shot + (ES ? "&es" : "")); await p.waitForLoadState("networkidle"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
  const frame = async (t, path) => { await p.evaluate((x) => new Promise((ok) => { window.seek(x); requestAnimationFrame(() => requestAnimationFrame(ok)); }), t); await p.screenshot({ path, type: "jpeg", quality: 93 }); };
  if (mode === "stills") for (const t of look) await frame(t, `${OUT}/${shot}_${t}.jpg`);
  else for (let i = 0; i < Math.round(secs * FPS); i++) await frame(i / FPS, `${OUT}/f/${String(from + i).padStart(5, "0")}.jpg`);
  console.log("ok", shot); await c.close();
}));
await b.close();
