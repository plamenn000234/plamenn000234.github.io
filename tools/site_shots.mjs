// Phone screenshots of Toquebook 3.0 for the website and the store listing (1080 x 1920, caption + app).
// Run from the repo root with the site served locally:
//   python3 -m http.server 8765 &   node tools/site_shots.mjs   -> store/screenshots-v5/*.png
// The app opens with a sample order (Gala dinner, 80 guests) so the screens look like a working shift.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:8765/v3/";
const OUT = "store/screenshots-v5";
const SHOTS = [
  ["01_today", "#today", "Your whole shift", "at a glance"],
  ["02_recipe", "#r-ba966d23", "6,945 pro tech cards,", "scaled in one tap"],
  ["03_kitchen", "#kitchen", "Orders, prep lists", "and labels"],
  ["04_cook", "#cook-ba966d23", "Cook mode:", "one step at a time"],
  ["05_tools", "#tool-yield", "Kitchen tools that", "work offline"],
  ["06_learn", "#learn", "Learn, earn ranks,", "beat your brigade"],
  ["07_season", "#season-new-year-2027", "Holiday packs with", "gala menus"],
];
const ORDER = { name: "Gala dinner", date: "2026-12-31", pax: 80, reserve: 10, sid: null,
  lines: ["ba966d23", "0c385889", "2cb1dc4a", "1b695f7f", "43fc74fc"].map((id) => ({ id, pax: null, mode: "plated", gpg: null, pre: null, k: 1 })) };

mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const app = await b.newContext({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2.2 });
await app.addInitScript((o) => {
  localStorage.setItem("bb-tour3", "1");
  if (!localStorage.getItem("bb-order")) localStorage.setItem("bb-order", JSON.stringify(o));
}, ORDER);
const p = await app.newPage();
await p.clock.setFixedTime(new Date("2026-12-02T08:30:00"));
await p.route(/fonts\.gstatic\.com|accounts\.google\.com/, (r) => r.abort());
const frame = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
for (const [name, hash, l1, l2] of SHOTS) {
  await p.goto(BASE + hash); await p.waitForLoadState("networkidle"); await p.waitForTimeout(hash.startsWith("#cook") ? 3200 : 1200);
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
