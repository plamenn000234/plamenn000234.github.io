// Google Play phone screenshot 1, v10 (1080 x 1920): "recipe scaler" first, a real tech card scaled to 300 guests.
// Run from the repo root with the repo served locally:
//   python3 -m http.server 8765 &   node tools/store_shot_scale.mjs   -> store/screenshots-v10/01_scale.png
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync, readFileSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:8765/v3/";
const OUT = process.env.OUT || "store/screenshots-v10";
const DISH = "d6c7599a"; // Bœuf Bourguignon
const PAX = 300;
const CARDS = Math.floor(Object.keys(JSON.parse(readFileSync("index.json", "utf8")).r).length / 100) * 100; // 8,700+

mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const app = await b.newContext({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2.2 });
await app.addInitScript(() => {
  localStorage.setItem("bb-tour3", "1"); localStorage.setItem("bb-news3", JSON.stringify("2026-11-30")); localStorage.setItem("bb-first", "2027-02-10");
  localStorage.setItem("bb-season", JSON.stringify({ off: true }));
});
const p = await app.newPage();
await p.clock.setFixedTime(new Date("2027-02-10T08:30:00"));
await p.route(/fonts\.gstatic\.com|accounts\.google\.com/, (r) => r.abort());
await p.goto(BASE + "#r-" + DISH); await p.waitForLoadState("networkidle"); await p.waitForTimeout(1400);
const base = await p.evaluate((n) => {
  const i = document.querySelector(".scaler input"); if (!i) return null;
  const was = i.value; i.value = String(n); i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); return was;
}, PAX);
await p.waitForTimeout(6000); // let the "That's a banquet, chef" toast go, it would cover the grams
await p.evaluate(() => {
  const s = document.querySelector(".scaler"), h = document.querySelector("header, .top, .bar");
  const top = (h ? h.getBoundingClientRect().bottom : 70) + 14;
  if (s) scrollBy(0, s.getBoundingClientRect().top - top);
  document.querySelectorAll(".toast, [role=status]").forEach((e) => (e.style.display = "none"));
});
await p.waitForTimeout(500);
const png = (await p.screenshot()).toString("base64");
const frame = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
await frame.setContent(`<html><body style="margin:0;width:1080px;height:1920px;overflow:hidden;background:linear-gradient(180deg,#2B3038,#111316 60%);font-family:Inter,system-ui,sans-serif">
  <div style="position:absolute;left:90px;top:104px;color:#C8CDD4;font:600 34px Inter,sans-serif;display:flex;align-items:center;gap:14px"><i style="width:18px;height:18px;border-radius:50%;background:#FF7A33;display:inline-block"></i>Toquebook · recipe scaler</div>
  <div style="position:absolute;left:90px;top:166px;right:60px;font:800 92px/1.04 Inter,sans-serif;letter-spacing:-3px;color:#fff">Scale any recipe<br><span style="color:#FF7A33">to ${PAX} guests</span></div>
  <div style="position:absolute;left:90px;top:392px;color:#C8CDD4;font:500 36px Inter,sans-serif">${CARDS.toLocaleString("en")}+ tech cards in grams · offline</div>
  <div style="position:absolute;left:100px;top:500px;width:880px;height:1520px;border-radius:64px;background:#0B0C0E;box-shadow:0 30px 80px rgba(0,0,0,.5)"></div>
  <img src="data:image/png;base64,${png}" style="position:absolute;left:111px;top:511px;width:858px;border-radius:54px">
  <div style="position:absolute;left:640px;top:660px;padding:18px 34px;border-radius:999px;background:#FF7A33;color:#fff;font:800 56px Inter,sans-serif;letter-spacing:-1px;box-shadow:0 14px 40px rgba(255,122,51,.45);transform:rotate(-4deg)">×${PAX / Number(base || 10)}</div>
</body></html>`);
await frame.waitForTimeout(300);
await frame.screenshot({ path: `${OUT}/01_scale.png` });
console.log("ok 01_scale, base portions", base);
await b.close();
