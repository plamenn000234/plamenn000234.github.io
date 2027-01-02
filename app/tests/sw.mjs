// Offline worker tests on a server that answers like Cloudflare Pages: /v3/index.html -> 308 to /v3/.
// 05.12.2026 the saved copy of a redirected page stopped the app from opening (net::ERR_FAILED): never again.
// Also checks the emergency reset (/v3/ok.json). Run from app/: node tests/sw.mjs (CI: .github/workflows/v3.yml).
import { createRequire } from "module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { join, extname } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = new URL("../../", import.meta.url).pathname, PORT = 8771;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm", ".riv": "application/octet-stream", ".ttf": "font/ttf" };
let reset = "a", down = false, busy = false;
const srv = createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname.endsWith("/index.html")) { res.writeHead(308, { Location: u.pathname.slice(0, -10) || "/" }); return res.end(); }
  if (down && u.pathname === "/v3/") { res.writeHead(503); return res.end("down"); }
  if (u.pathname === "/v3/ok.json") { res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }); return res.end(JSON.stringify({ reset })); }
  if (busy && /jspdf|lessons\/|\/learn\//.test(u.pathname)) { res.writeHead(503); return res.end("busy"); }
  let f = join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith("/")) f += "index.html";
  try { const b = await readFile(f); res.writeHead(200, { "Content-Type": TYPES[extname(f)] || "application/octet-stream" }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
}).listen(PORT);

let failed = 0; const out = [];
async function test(name, fn) { try { await fn(); out.push("ok   " + name); } catch (e) { failed++; out.push("FAIL " + name + "\n     " + String(e?.message || e).split("\n")[0]); } }
const assert = (c, m) => { if (!c) throw new Error(m); };
const b = await chromium.launch();
const ctx = await b.newContext();
await ctx.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|toquebook\.app/, (r) => r.abort());
await ctx.addInitScript(() => { localStorage.setItem("bb-tour3", "1"); localStorage.setItem("bb-fuego", JSON.stringify({ on: false })); localStorage.setItem("cs-api", "http://localhost:1"); });
const p = await ctx.newPage();
const URL0 = `http://localhost:${PORT}/v3/`;
const opens = async () => { await p.goto(URL0); await p.waitForSelector("main .page:not(.boot)", { timeout: 20000 }); };
const controlled = () => p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });

await test("first open, then the worker takes over", async () => { await opens(); await p.reload(); await controlled(); });
await test("opens from the saved copy although index.html redirects (05.12 bug)", async () => {
  await opens(); assert(await p.evaluate(() => !!navigator.serviceWorker.controller), "not controlled");
  const hit = await p.evaluate(async () => { const r = await caches.match("./"); return r ? [r.status, r.redirected] : null; });
  assert(hit && hit[0] === 200, "saved page " + JSON.stringify(hit));
});
await test("opens while the server is down", async () => { down = true; try { await opens(); } finally { down = false; } });
await test("a new reset id drops the worker and its saved copies, the data stays", async () => {
  reset = "b"; await p.goto(URL0); // this open sees the new id in the background
  await p.waitForFunction(async () => (await navigator.serviceWorker.getRegistrations()).length === 0, null, { timeout: 15000, polling: 300 });
  // (the open page registers a fresh worker again at once; it saves fresh copies from the network)
  const seen = await p.evaluate(async () => { const r = await (await caches.open("cs3-meta")).match("reset"); return r && r.text(); });
  assert(seen === "b", "reset id kept: " + seen);
  assert(await p.evaluate(() => localStorage.getItem("bb-tour3")) === "1", "saved data must stay");
  await opens(); // and the app still opens, from the network
});
// The Spanish words (0.4 MB) are saved only where they are read: a Spanish phone, or an older version that has saved them
const saved = async (locale, before) => {
  const c = await b.newContext({ locale }); await c.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|toquebook\.app/, (r) => r.abort());
  await c.addInitScript(() => { localStorage.setItem("bb-tour3", "1"); localStorage.setItem("bb-fuego", JSON.stringify({ on: false })); localStorage.setItem("cs-api", "http://localhost:1"); });
  const q = await c.newPage(); if (before) { await q.goto(URL0 + "ok.json"); await q.evaluate(before); }
  await q.goto(URL0); await q.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  const n = await q.evaluate(async () => { let n = 0; for (const k of await caches.keys()) if (k !== "cs3-old") n += (await (await caches.open(k)).keys()).filter((r) => /\/assets\/(es|esNames|esSets)-/.test(r.url)).length; return n; });
  await c.close(); return n;
};
await test("an English phone does not download the Spanish words", async () => { const n = await saved("en-GB"); assert(n === 0, n + " saved"); });
await test("a Spanish phone has them offline", async () => { const n = await saved("es-MX"); assert(n === 3, n + " saved"); });
await test("an update keeps Spanish offline for a cook who switched to it", async () => { const n = await saved("en-GB", async () => { await (await caches.open("cs3-old")).put("/v3/assets/es-old.js", new Response("x")); }); assert(n === 3, n + " saved"); });
// The shared drawings are the DISH list of the app; the rest (3 MB) are saved when they are seen, not at the first start; an update keeps the seen ones
const DISH = JSON.parse(readFileSync(new URL("../src/core/constants.ts", import.meta.url), "utf8").match(/export const DISH=(\[[^\]]*\])/)[1]);
const pics = async (before) => {
  const c = await b.newContext(); await c.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|toquebook\.app/, (r) => r.abort());
  const q = await c.newPage(); if (before) { await q.goto(URL0 + "ok.json"); await q.evaluate(before); }
  await q.goto(URL0 + "#tools"); await q.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  const n = await q.evaluate(async () => { const n = []; for (const k of await caches.keys()) if (k !== "cs3-old") n.push(...(await (await caches.open(k)).keys()).map((r) => (r.url.match(/img\/dish\/([\w-]+)\.webp/) || [])[1]).filter(Boolean)); return n; });
  await c.close(); return n;
};
await test("the first start saves the shared drawings, not those of single home dishes", async () => { const n = await pics(), no = DISH.filter((d) => !n.includes(d)); assert(DISH.length > 50 && !no.length, `${n.length} saved, missing: ${no}`); assert(!n.includes("goulash") && !n.includes("madras"), "home drawings saved at once"); });
await test("an update keeps the drawings of the dishes this phone has shown", async () => { const n = await pics(async () => { await (await caches.open("cs3-old")).put("/img/dish/madras.webp", new Response("x")); }); assert(n.includes("madras") && !n.includes("goulash"), "kept: " + n.includes("madras")); });
// A home cook gets the drawings of the home dishes with the recipes, quietly, once
await test("at home the drawings of every home dish are saved for offline", async () => {
  const c = await b.newContext(); await c.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|toquebook\.app/, (r) => r.abort());
  await c.addInitScript(() => { localStorage.setItem("bb-tour3", "1"); localStorage.setItem("bb-role", '"home"'); localStorage.setItem("bb-fuego", JSON.stringify({ on: false })); localStorage.setItem("cs-api", "http://localhost:1"); });
  const q = await c.newPage(); await q.goto(URL0 + "#settings-offline"); await q.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  await q.click("button:has-text('Save all recipes now')");
  const has = (u) => q.waitForFunction(async (x) => !!(await caches.match(x)), u, { timeout: 60000, polling: 500 });
  await has("/r/breakfast.json"); await has("/img/dish/lasagne.webp"); await c.close();
});
// The PDF parts and the pictures and texts of the lessons (1.4 MB) do not hold up the first start: the worker saves them right after it
await test("lessons and the PDF parts are saved after the first start and do not block it", async () => {
  const c = await b.newContext(); await c.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|toquebook\.app/, (r) => r.abort());
  const has = (q) => q.evaluate(async () => { const all = []; for (const k of await caches.keys()) all.push(...(await (await caches.open(k)).keys()).map((r) => r.url)); return ["/assets/jspdf", "Inter-Bold-pdf.ttf", "/lessons/", "/learn/fridge.webp"].map((x) => all.some((u) => u.includes(x))); });
  let q; busy = true;
  try { q = await c.newPage(); await q.goto(URL0 + "#tools"); await q.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 }); } finally { busy = false; }
  await q.goto(URL0 + "#settings"); await q.reload(); // the next start finds what is missing
  for (let i = 0; i < 60 && (await has(q)).includes(false); i++) await q.waitForTimeout(500);
  const n = await has(q); await c.close(); assert(!n.includes(false), "saved: " + n);
});
await b.close(); srv.close();
console.log(out.join("\n") + `\n\n${failed ? failed + " failed" : "all " + out.length + " passed"}`);
process.exit(failed ? 1 : 0);
