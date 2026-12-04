// Google Play phone screenshots v7 (1080 x 1920): the main thing first (a tech card in grams for 80 guests),
// no dated holiday cards, Learn with real progress. Run from the repo root with the repo served locally:
//   python3 -m http.server 8765 &   node tools/store_shots.mjs   -> store/screenshots-v7/*.png
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync, readFileSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:8765/v3/";
const OUT = process.env.OUT || "store/screenshots-v7";
const DISH = "d6c7599a"; // Bœuf Bourguignon
// [file, route, line 1, line 2, prepare(page)]
const SHOTS = [
  ["01_recipe", "#r-" + DISH, "6,900+ tech cards", "in grams for 80 guests", async (p) => { await setPortions(p, 80); await p.evaluate(() => document.querySelector(".body")?.scrollIntoView({ block: "start" })); await p.evaluate(() => scrollBy(0, -150)); }],
  ["02_cook", "#cook-" + DISH + "?p=80", "Cook mode: the grams", "on every step", null],
  ["03_kitchen", "#kitchen", "Order list for", "your supplier", async (p) => { await p.evaluate(() => document.querySelector(".ticket")?.scrollIntoView({ block: "start" })); await p.evaluate(() => scrollBy(0, -70)); }],
  ["04_guest", "#guest?d=" + Buffer.from(JSON.stringify({ n: "Gala dinner", d: ["43fc74fc", "0c385889", DISH, "2cb1dc4a", "1b695f7f"] })).toString("base64url"), "14 allergens,", "a QR for your guests", null],
  ["05_tools", "#tool-cost", "19 kitchen tools", "that work offline", null],
  ["06_learn", "#learn", "Train your brigade,", "Commis to Head chef", null],
  ["07_today", "#today", "Your whole shift", "at a glance", null],
];
const ORDER = { name: "Gala dinner", date: "2027-02-12", pax: 80, reserve: 10, sid: null,
  lines: [DISH, "0c385889", "2cb1dc4a", "1b695f7f", "43fc74fc"].map((id) => ({ id, pax: null, mode: "plated", gpg: null, pre: null, k: 1 })) };
// Learn: the first four modules done and passed, so the rank card shows progress
const learn = JSON.parse(readFileSync("learn.json", "utf8"));
const LEARN = { done: {}, quiz: {}, name: "", miss: {}, streak: { last: "", n: 0 }, tasks: {} };
learn.mods.slice(0, 5).forEach((m, i) => { m.L.forEach((l) => (LEARN.done[l.id] = 1764000000000)); if (i < 4) LEARN.quiz[m.id] = { best: 100, pass: true, at: 1764000000000 }; });

async function setPortions(p, n) {
  const ok = await p.evaluate((n) => {
    const i = document.querySelector(".scaler input");
    if (!i) return false;
    i.value = String(n); i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); return true;
  }, n);
  if (!ok) for (let k = 0; k < 7; k++) await p.locator(".scaler .qk button").last().click().catch(() => {});
  await p.waitForTimeout(400);
}

mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const app = await b.newContext({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2.2 });
await app.addInitScript(([o, l]) => {
  localStorage.setItem("bb-tour3", "1"); localStorage.setItem("bb-news3", JSON.stringify("2026-11-30")); localStorage.setItem("bb-first", "2027-02-10");
  localStorage.setItem("bb-season", JSON.stringify({ off: true }));
  if (!localStorage.getItem("bb-order")) localStorage.setItem("bb-order", JSON.stringify(o));
  if (!localStorage.getItem("bb-learn")) localStorage.setItem("bb-learn", JSON.stringify(l));
}, [ORDER, LEARN]);
const p = await app.newPage();
await p.clock.setFixedTime(new Date("2027-02-10T08:30:00"));
await p.route(/fonts\.gstatic\.com|accounts\.google\.com/, (r) => r.abort());
const frame = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
for (const [name, hash, l1, l2, prep] of SHOTS) {
  await p.goto(BASE + hash); await p.waitForLoadState("networkidle"); await p.waitForTimeout(hash.startsWith("#cook") ? 3200 : 1400);
  if (prep) { await prep(p); await p.waitForTimeout(500); }
  const png = (await p.screenshot()).toString("base64");
  await frame.setContent(`<html><body style="margin:0;width:1080px;height:1920px;overflow:hidden;background:linear-gradient(180deg,#2B3038,#111316 60%);font-family:Inter,system-ui,sans-serif">
    <div style="position:absolute;left:90px;top:112px;color:#C8CDD4;font:600 34px Inter,sans-serif;display:flex;align-items:center;gap:14px"><i style="width:18px;height:18px;border-radius:50%;background:#FF7A33;display:inline-block"></i>Toquebook</div>
    <div style="position:absolute;left:90px;top:176px;right:60px;font:800 84px/1.08 Inter,sans-serif;letter-spacing:-3px;color:#fff">${l1}<br><span style="color:#FF7A33">${l2}</span></div>
    <div style="position:absolute;left:100px;top:500px;width:880px;height:1520px;border-radius:64px;background:#0B0C0E;box-shadow:0 30px 80px rgba(0,0,0,.5)"></div>
    <img src="data:image/png;base64,${png}" style="position:absolute;left:111px;top:511px;width:858px;border-radius:54px">
  </body></html>`);
  await frame.waitForTimeout(300);
  await frame.screenshot({ path: `${OUT}/${name}.png` });
  console.log("ok", name);
}
await b.close();
