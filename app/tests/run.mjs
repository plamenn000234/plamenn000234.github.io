// Smoke tests for Toquebook 3.0. Serve the repo root on PORT (default 8765), then: npm test
// Run in CI on every PR (see .github/workflows/v3.yml).
import { createRequire } from "module";
import { readFileSync } from "fs";
const { chromium } = createRequire(import.meta.url)("playwright"); // global install locally, npm i in CI
const BASE = `http://localhost:${process.env.PORT || 8765}/v3/`;
const SHOTS = process.env.SHOTS || "";
const results = [];
let failed = 0, seen = 0;
const [SH, SHN] = (process.env.SHARD || "1/1").split("/").map(Number); // SHARD="2/4" runs every 4th test from the 2nd: parts can run side by side
const opened = [];
async function test(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return; // ONLY="part of a name" runs just those tests
  if (seen++ % SHN !== SH - 1) return;
  try { await fn(); results.push("ok   " + name); }
  catch (e) { failed++; results.push("FAIL " + name + "\n     " + String(e?.message || e).split("\n")[0] + " " + ((String(e?.stack || "").match(/run\.mjs:\d+/g) || [])[0] || "") + (process.env.STACK ? "\n" + e.stack : "")); }
  // every page a test opened is closed after it: pages left open slowed the end of the run until cold starts timed out
  finally { for (const c of opened.splice(0)) await c.close().catch(() => {}); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const SETS = JSON.parse(readFileSync(new URL("../src/core/sets.json", import.meta.url), "utf8"));
const HOME = Object.fromEntries(Object.values(JSON.parse(readFileSync(new URL("../src/core/sets.json", import.meta.url), "utf8")).r).map((r) => [r.k, r.nu])); // home dish -> [protein, fat, carbs, kcal]: the amounts of a dish may change
const NU = ([p, f, c, k]) => `${k} kcal.*${p} g Protein.*${f} g Fat.*${c} g Carbs`;

// The account tests need the local API: start it here when nobody runs it (node server/dev.mjs does the same by hand)
try { await fetch("http://localhost:8787/"); } catch { await (await import("../../server/dev.mjs")).serve(8787); }
const b = await chromium.launch();
async function page(opts = {}) {
  const ctx = await b.newContext({ viewport: opts.vp || { width: 390, height: 844 }, deviceScaleFactor: process.env.SHOTS ? 2 : 1, colorScheme: opts.dark ? "dark" : "light" });
  opened.push(ctx);
  const p = await ctx.newPage();
  await p.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com/, (r) => r.abort());
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message));
  await p.addInitScript(() => { if (!localStorage.getItem("cs-api")) localStorage.setItem("cs-api", "http://localhost:8787"); });
  if (!opts.tour) await p.addInitScript(() => localStorage.setItem("bb-tour3", "1"));
  // Fuego and the small Rive animations draw with WebGL, which is software-rendered and slow in headless CI: only their own tests turn them on
  if (!opts.fuego) await p.addInitScript(() => { if (!localStorage.getItem("bb-fuego")) localStorage.setItem("bb-fuego", JSON.stringify({ on: false, anim: false })); });
  if (opts.init) await p.addInitScript(opts.init, opts.arg);
  return p;
}
// 30 s: the full run keeps many pages open and the Rive tests draw in software, so a cold start can be slow on CI
const ready = (p) => p.waitForSelector("main .page:not(.boot)", { timeout: 30000 });
const noHScroll = async (p) => { const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert(w[0] <= w[1], `horizontal scroll ${w[0]} > ${w[1]}`); };

await test("cold start shows Today without errors", async () => {
  const p = await page(); await p.goto(BASE); await ready(p);
  assert(await p.locator("h1").first().innerText().then((t) => /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/.test(t.trim())), "no weekday heading");
  assert(p.errors.length === 0, p.errors.join("; ")); await noHScroll(p);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/today.png" });
});

await test("a home dish opens with a large drawing standing on the rail, and with the small one when the large is missing", async () => {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 860 }]) {
    const p = await page({ vp, init: () => localStorage.setItem("bb-role", '"home"') }); await p.goto(BASE + "#h-goulash"); await ready(p);
    await p.waitForFunction(() => { const i = document.querySelector(".pic img"); return i?.complete && i.naturalWidth >= 300 && !i.getAnimations().some((a) => a.playState !== "finished"); });
    const r = await p.evaluate(() => { const b = (s) => { const x = document.querySelector(s).getBoundingClientRect(); return { w: x.width, h: x.height, top: x.top, bottom: x.bottom }; }; return { img: b(".pic img"), mast: b(".mast"), cook: b("a[href^='#session-h:']"), vh: innerHeight }; });
    assert(r.img.w >= 200 && r.img.h >= 150, `small: ${r.img.w} x ${r.img.h}`); assert(Math.abs(r.img.bottom - r.mast.bottom) <= 12, `not on the rail: ${r.img.bottom} ${r.mast.bottom}`);
    assert(r.cook.bottom < r.vh - 70, "Cook is under the fold: " + r.cook.bottom); await noHScroll(p); assert(p.errors.length === 0, p.errors.join("; "));
  }
  const p = await page(); await p.route(/img\/dish-l\//, (r) => r.abort()); await p.goto(BASE + "#h-goulash"); await p.waitForFunction(() => { const i = document.querySelector(".pic img"); return i?.complete && i.naturalWidth === 192 && /img\/dish\//.test(i.src); });
});

await test("a line of a recipe list is never cut in the middle of a word", async () => {
  const p = await page(); await p.goto(BASE + "#c-french"); await p.waitForSelector(".row .meta");
  const bad = await p.evaluate(() => [...document.querySelectorAll(".row .meta")].flatMap((m) => { const b = m.getBoundingClientRect(); return [...m.children].filter((c) => { const r = c.getBoundingClientRect(); return r.top < b.bottom - 2 && (r.right > b.right + 1 || c.scrollWidth > c.clientWidth + 1); }).map((c) => c.textContent); }));
  assert(bad.length === 0, "cut: " + bad.slice(0, 4).join(" / "));
});
await test("the message about the week does not cover the bar of the week", async () => {
  const p = await page({ init: () => localStorage.setItem("bb-role", '"home"') }); await p.goto(BASE + "#dinners"); await p.waitForSelector("main li button"); await p.locator("main li button").first().click(); await p.waitForSelector(".toast"); await p.waitForSelector(".wb"); await p.waitForTimeout(350);
  const [t, w] = await p.evaluate(() => [".toast", ".wb"].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.top, r.bottom]; })); assert(t[1] <= w[0], `toast ${t} over the bar ${w}`);
});
await test("cook mode of a dish that is not in the library says so", async () => {
  const p = await page(); await p.goto(BASE + "#cook-nosuchdish"); await p.waitForSelector(".cook >> text=This dish is not on the menu"); await p.click(".cook a"); await p.waitForSelector("h1:has-text('Recipes')"); assert(!(await p.locator(".cook").count()), "still in cook mode");
  await p.goto(BASE + "#session-h:nosuchdish"); await p.waitForSelector("text=This dish is not on the menu"); await p.goto(BASE + "#list-"); await p.waitForSelector("text=The list did not open");
});
await test("home dishes: sorted by time, protein, calories and name, filters on one line on a phone", async () => {
  const p = await page({ init: () => localStorage.setItem("bb-role", '"home"') }); await p.goto(BASE + "#dinners"); await p.waitForSelector("main li small");
  const col = (re) => p.evaluate((s) => [...document.querySelectorAll("main li a small:first-of-type")].map((x) => Number((new RegExp(s).exec(x.textContent) || [])[1])), re), sorted = (a, d) => a.every((x, i) => !i || (x - a[i - 1]) * d >= 0);
  const chips = await p.locator(".chips button").evaluateAll((l) => new Set(l.map((b) => Math.round(b.getBoundingClientRect().top))).size); assert(chips === 1, chips + " rows of filters"); await noHScroll(p);
  await p.selectOption(".so select", "1"); assert(sorted(await col("(\\d+) g"), -1), "by protein"); await p.selectOption(".so select", "2"); assert(sorted(await col("(\\d+) kcal"), 1), "by calories");
  await p.selectOption(".so select", "3"); const n = await p.locator("main li b").allTextContents(); assert(n.join() === [...n].sort((a, b) => a.localeCompare(b, "en")).join(), "by name");
  await p.locator("main li a").first().click(); await p.waitForSelector(".ing"); await p.goBack(); await p.waitForSelector(".so"); assert((await p.locator(".so select").inputValue()) === "3", "the order is forgotten after Back");
});
await test("the home dishes turn to Spanish when the language is changed, and keep the English words without the Spanish file", async () => {
  const p = await page({ init: () => { localStorage.setItem("bb-role", '"home"'); } }); const got = []; p.on("request", (r) => { if (/esSets-/.test(r.url())) got.push(1); });
  await p.goto(BASE + "#h-goulash"); await p.waitForSelector(".ing"); assert(got.length === 0, "an English phone loads the Spanish texts");
  await p.goto(BASE + "#settings-look"); await p.click("button:has-text('Español')"); await p.goto(BASE + "#h-goulash"); await p.waitForFunction(() => /cebolla/i.test(document.querySelector(".ing")?.textContent || "")); assert(got.length === 1, got.length + " requests");
  const q = await page({ init: () => localStorage.setItem("cs-lang", "es") }); await q.route(/esSets-/, (r) => r.abort()); await q.goto(BASE + "#h-goulash"); await q.waitForFunction(() => /onion/i.test(document.querySelector(".ing")?.textContent || "")); assert(q.errors.length === 0, q.errors.join("; "));
});

await test("dish drawings are never shown as a negative, in any theme", async () => {
  for (const theme of ["light", "dark"]) for (const h of ["#today", "#recipes", "#set-comfort", "#h-goulash", "#tool-yield"]) {
    const p = await page({ init: (t) => { localStorage.setItem("bb-role", '"home"'); localStorage.setItem("bb-theme", JSON.stringify(t)); }, arg: theme });
    await p.goto(BASE + h); await ready(p);
    await p.waitForSelector("img[src*='img/dish'], img[src*='img/tool/']", { timeout: 10000 });
    const bad = await p.evaluate(() => [...document.querySelectorAll("img")].filter((i) => { for (let e = i; e; e = e.parentElement) if (getComputedStyle(e).filter.includes("invert")) return true; return false; }).map((i) => i.getAttribute("src")));
    assert(bad.length === 0, `${theme} ${h}: inverted ${bad.slice(0, 3).join(", ")}`);
  }
});

await test("lesson diagrams: pictures load, no page errors, no sideways scroll", async () => {
  const p = await page({ vp: { width: 360, height: 780 } });
  for (const id of ["beef-cuts", "pork-lamb", "poultry-breakdown", "fish-prep", "sharpening", "combi-oven", "blast-chiller", "vacuum-kit", "fryer-small", "foams-siphon", "spherification", "shaping-baking", "mise-en-place", "five-rules", "standard-cuts"]) {
    await p.goto(BASE + "#l-" + id); await p.reload(); await ready(p); await p.waitForSelector(".art .lart", { timeout: 10000 });
    const bad = await p.evaluate(async () => { const ims = [...document.querySelectorAll(".art image, .art img")].map((i) => i.getAttribute("href") || i.getAttribute("src"));
      const r = await Promise.all(ims.map((u) => fetch(u).then((x) => x.ok).catch(() => false))); return ims.filter((_, i) => !r[i]); });
    assert(bad.length === 0, id + ": missing " + bad.join(", ")); await noHScroll(p);
  }
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("my week: any recipe, cook once, freezer and fridge, plan, shopping, labels", async () => {
  const p = await page(); await p.goto(BASE + "#week"); await ready(p); await p.waitForSelector("h1:has-text('My week')");
  const add = async (q, name) => { await p.fill(".add input", q); await p.locator(".hits button", { hasText: name }).first().click(); await p.waitForSelector(".ln:has-text('" + name + "')"); };
  // the plain English name leads, the French one stays under it
  await add("joues de boeuf", "Braised Beef Cheeks"); assert((await p.locator(".ln .lt small").first().innerText()).includes("Joues de Bœuf"), "original name lost");
  assert(await p.locator(".ln .dy .dd").count() === 2, "a dish that keeps should take two evenings");
  await add("minute steak frites", "Minute Steak Frites");
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).items.map((x) => x.days)); assert(JSON.stringify(st) === "[[1,2],[3]]" || JSON.stringify(st) === "[[1,2],[4]]", "days " + JSON.stringify(st));
  await p.locator(".ln").first().locator("text=Change").click(); await p.locator(".ln").first().locator(".dd button").nth(6).click(); assert((await p.locator(".ln .st").first().innerText()).includes("from the freezer"), "no freezer for a late evening");
  await noHScroll(p);
  await p.click(".seg button:has-text('Plan')"); await p.waitForSelector("text=in the freezer"); await p.waitForSelector("text=thaw");
  await p.locator(".pd li .ck").first().click(); assert(await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).done.length) === 1, "tick not saved");
  const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 20000 }), p.click("text=Print labels")]); assert(/Labels/.test(dl.suggestedFilename()), "no labels file");
  await p.click(".seg button:has-text('Shopping')"); assert(await p.locator(".shop li").count() > 10, "short shopping list"); await noHScroll(p);
  await p.goto(BASE + "#today"); await p.waitForSelector(".wkt:has-text('My week')");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("recipe: add to my week, small batches show spoons", async () => {
  const p = await page({ vp: { width: 360, height: 780 } }); await p.goto(BASE + "#r-6f0f657e"); await ready(p); await p.waitForSelector(".ing");
  await p.click(".scaler .qk button:has-text('2') >> nth=0"); assert(/tsp|pinch/.test(await p.locator(".ing").first().innerText() + await p.locator(".body").innerText()), "no spoons at 2 portions");
  await p.click(".wkl button"); await p.waitForSelector(".wkl a[href='#week']"); await noHScroll(p);
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); // further down the bar shows only the stepper
  await p.waitForSelector(".scaler:not(.stuck)"); // a click while it is still short scrolls the page to look for the button, and that keeps it short
  await p.click(".scaler .qk button:has-text('100')"); assert(!/tsp/.test(await p.locator(".body").innerText()), "spoons at 100 portions");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a collection opens by subsections: chips, the row says the subsection, Back keeps the choice, Spanish", async () => {
  const p = await page({ vp: { width: 390, height: 800 } }); await p.goto(BASE + "#c-french"); await ready(p); await p.waitForSelector(".tags .chip");
  const n = async () => parseInt((await p.locator(".count").innerText()).replace(/\D/g, " ")), all = await n();
  assert((await p.locator(".tags .chip").count()) > 8 && all > 300, "no subsections in French");
  assert(!/^French$/m.test(await p.locator(".row .meta").first().innerText()), "the row repeats the name of the collection");
  await p.click(".tags .chip:has-text('Soups')"); await p.waitForFunction((a) => parseInt(document.querySelector(".count").innerText) < a / 5, all); const soups = await n();
  await p.locator(".row").first().click(); await p.waitForSelector(".steps"); await p.goBack(); await p.waitForSelector(".tags .chip.on:has-text('Soups')");
  assert((await n()) === soups, "Back lost the subsection");
  await p.click(".count a[href^='#book-']"); await p.waitForSelector("h1:has-text('Card book')"); assert((await p.inputValue("input[type=text], input:not([type])")) === "French: Soups", "the card book is not of the subsection");
  await p.goto(BASE + "#c-italian"); await p.waitForSelector("h1:has-text('Italian')"); assert((await p.locator(".tags .chip.on").innerText()).trim() === "All", "the choice of French went over to Italian");
  await noHScroll(p); assert(p.errors.length === 0, p.errors.join("; "));
  const e = await page({ init: () => localStorage.setItem("cs-lang", "es") }); await e.goto(BASE + "#c-french"); await ready(e); await e.waitForSelector(".tags .chip:has-text('Sopas')"); assert(e.errors.length === 0, e.errors.join("; "));
});

await test("recipe: at the end four dishes like this one, a tap opens the next card from its top", async () => {
  const p = await page({ vp: { width: 390, height: 800 } }); await p.goto(BASE + "#r-cf920c6f"); await ready(p);
  await p.waitForSelector(".near .row"); assert((await p.locator(".near .row").count()) === 4, "not four dishes");
  const to = await p.locator(".near .row").first().getAttribute("href"), name = (await p.locator(".near .row b").first().innerText()).trim();
  await p.locator(".near .row").first().click(); await p.waitForSelector(`h1:has-text("${name}")`);
  assert((await p.evaluate(() => location.hash)) === to && (await p.evaluate(() => scrollY)) < 5, "the next card does not open from its top");
  // the mark in the order button keeps its place beside the letters (it used to lie on them on phones up to 400 px)
  const gap = await p.evaluate(() => { const b = document.querySelector(".acts .btn"), m = b.querySelector(".om").getBoundingClientRect(), r = document.createRange(); r.selectNodeContents([...b.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).pop()); return r.getBoundingClientRect().left - m.right; });
  assert(gap >= 6, "order mark on the letters: " + gap);
  await noHScroll(p); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("recipe for other portions: pieces in the steps are counted, notes say they are for the full batch", async () => {
  const p = await page(); await p.goto(BASE + "#r-cf920c6f?p=30"); await ready(p); await p.waitForSelector(".steps");
  assert(/For 30 portions: 60 patties/.test(await p.locator(".steps").first().innerText()), "patties of a 30-portion batch not counted");
  assert(/Full batch of 10:/.test(await p.locator(".body").innerText()), "batch note does not say what it is for");
  await p.click(".scaler .qk button:has-text('10') >> nth=0"); assert(!/Full batch of|For \d+ portions:/.test(await p.locator(".body").innerText()), "notes left on the full batch");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("Spanish: results in tools use a decimal comma, an empty own collection says what to do", async () => {
  const p = await page({ init: () => localStorage.setItem("cs-lang", "es") }); await p.goto(BASE + "#tool-thaw"); await ready(p);
  await p.waitForFunction(() => /\d,\d días/.test(document.querySelector("main")?.innerText || ""), null, { timeout: 30000 });
  await p.goto(BASE + "#c-__mine"); await p.waitForSelector("text=Aún no tienes recetas propias");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("menu idea: format, suggest, lock, shuffle, swap, add to the order", async () => {
  const p = await page(); await p.goto(BASE + "#kitchen"); await ready(p);
  await p.click("text=Suggest a menu"); await p.waitForSelector("h1:has-text('Suggest a menu')");
  await p.click("button.fm:has-text('Wedding buffet')"); await noHScroll(p);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/menu-brief.png", fullPage: true });
  await p.click(".go button"); await p.waitForSelector("h1:has-text('Menu idea')");
  assert(await p.locator(".it").count() === 16, "wedding buffet should give 16 dishes");
  const first = await p.locator(".it a b").first().innerText();
  await p.locator(".it .ib").first().click(); // lock the first dish
  await p.click("text=Shuffle the rest");
  assert(await p.locator(".it a b").first().innerText() === first, "the locked dish should stay");
  const last = p.locator(".it").last(), before = await last.locator("a b").innerText();
  await last.locator(".ib").nth(1).click();
  assert(await p.locator(".it").last().locator("a b").innerText() !== before, "swap should change the dish");
  await noHScroll(p);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/menu-idea.png", fullPage: true });
  await p.click("text=Add to the order"); await p.waitForURL(/#kitchen$/);
  await p.waitForSelector(".ln");
  assert(await p.locator(".ln").count() === 16, "the order should hold the 16 dishes");
  assert(await p.locator(".ln input").count() === 0, "a long order should show short rows");
  await p.locator(".ln .ed").first().click(); await p.locator(".ln input").first().fill("50");
  await p.locator(".ln .ed").first().click(); assert(await p.locator(".ln input").count() === 0, "the row should close again");
  assert(p.errors.length === 0, p.errors.join("; "));
});

for (const [h, sel] of [["#tools", "text=Salt & brine"], ["#kitchen", "text=The order is empty"], ["#recipes", "text=Cuisines"], ["#learn", "text=Start Here"], ["#tool-salt", "text=Fine salt"], ["#tool-glossary", "text=English"]]) {
  await test(`screen ${h}`, async () => {
    for (const vp of [{ width: 390, height: 844 }, { width: 1100, height: 800 }]) for (const dark of [false, true]) {
      const p = await page({ vp, dark }); await p.goto(BASE + h); await ready(p); await p.waitForSelector(sel, { timeout: 10000 });
      assert(p.errors.length === 0, p.errors.join("; ")); await noHScroll(p);
      if (SHOTS && vp.width === 390) await p.screenshot({ path: `${SHOTS}/${h.slice(1)}${dark ? "-dark" : ""}.png`, fullPage: false });
      await p.context().close();
    }
  });
}

await test("tools compute: salt 1000 g at 2 % = 20 g", async () => {
  const p = await page(); await p.goto(BASE + "#tool-salt"); await ready(p); await p.waitForSelector("text=Fine salt");
  const ins = p.locator(".tool-body input[type=number]");
  await ins.nth(0).fill("1000"); await ins.nth(1).fill("2");
  const v = await p.locator(".outs b").first().innerText(); assert(/^20\b/.test(v), "got " + v);
});

await test("search: one letter is not a search, the words are searched after a short stop, Clear brings the page back", async () => {
  const p = await page(); await p.goto(BASE + "#recipes"); await ready(p); const f = p.locator("input[aria-label='Search recipes']");
  await f.pressSequentially("b"); await p.waitForTimeout(400); assert(await p.locator(".empty").count() === 0 && /collections/.test(await p.locator(".count.note").innerText()), "one letter opened a list");
  await f.pressSequentially("eef stew", { delay: 30 }); await p.waitForSelector("a.row"); assert(/beef|stew/i.test(await p.locator("a.row").first().innerText()), "wrong first card");
  await f.fill("tomatoe soup"); await f.press("Enter"); await p.waitForFunction(() => /tomato/i.test(document.querySelector("a.row")?.innerText ?? ""));
  for (const [q, card] of [["zuchini", /courgette|zucchini/i], ["lasange", /lasagne/i], ["gravy", /gravy/i]]) { await f.fill(q); await f.press("Enter"); await p.waitForFunction(([x, i]) => new RegExp(x, i).test(document.querySelector("a.row")?.innerText ?? ""), [card.source, card.flags]); }
  await p.click("button[aria-label='Clear']"); assert(await f.inputValue() === "", "text stays"); await p.waitForFunction(() => /collections/.test(document.querySelector(".count.note")?.innerText ?? "")); await p.close();
});

let rid = "43fc74fc"; // so a part of the run (ONLY, SHARD) has a card too
await test("recipe workbench: scale, add to order, supplier list", async () => {
  const p = await page(); await p.goto(BASE + "#recipes"); await ready(p);
  await p.fill("input[aria-label='Search recipes']", "risotto"); await p.waitForSelector("a.row");
  const href = await p.locator("a.row").first().getAttribute("href"); rid = href.slice(3);
  await p.goto(BASE + href); await p.waitForSelector(".ing li");
  const before = await p.locator(".ing li b").first().innerText();
  const base = Number(await p.locator(".stp input").inputValue());
  await p.locator(".stp input").fill(String(base * 2)); await p.locator(".stp input").press("Enter"); await p.waitForTimeout(150);
  const after = await p.locator(".ing li b").first().innerText();
  assert(before !== after, `amount did not change: ${before}`);
  await p.click("text=Add to order"); await p.waitForSelector("text=In the order");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/recipe.png" });
  await p.click("nav.tabs.bottom a[href='#kitchen']"); await p.waitForSelector(".ticket li");
  const n = await p.locator(".ticket li").count(); assert(n > 2, "supplier list has " + n);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-order")).lines.length); assert(saved === 1, "bb-order not saved");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/kitchen-order.png", fullPage: true });
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("tool opens from the recipe with the batch filled in", async () => {
  const p = await page(); await p.goto(BASE + "#r-" + rid); await p.waitForSelector(".ing li");
  // two tools up front, the rest under "More tools"
  assert(await p.locator(".strip > button:not(.more)").count() <= 2, "too many tools up front");
  await p.click(".strip .more"); await p.click(".strip button:has-text('Salt')"); await p.waitForSelector("text=Fine salt");
  assert(await p.locator("text=For ").count() > 0, "no 'For recipe' tag");
  const w = Number(await p.locator(".tool-body input[type=number]").first().inputValue()); assert(w > 0 && w !== 1000, "weight not from recipe: " + w);
});

await test("2.x data is kept and migrated", async () => {
  const p = await page({ init: () => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.clear();
    localStorage.setItem("bb-saved", JSON.stringify([{ id: "l1", kind: "order", name: "Old", pax: 20, reserve: 10, lines: [] }]));
    localStorage.setItem("bb-favs", JSON.stringify(["zzz"])); localStorage.setItem("bb-theme", JSON.stringify("night")); } } });
  await p.goto(BASE); await ready(p);
  const s = await p.evaluate(() => ({ saved: JSON.parse(localStorage.getItem("bb-saved")), schema: localStorage.getItem("bb-schema"), favs: localStorage.getItem("bb-favs"), theme: document.documentElement.dataset.theme }));
  assert(s.schema === "1", "schema " + s.schema); assert(s.saved[0].updatedAt > 0 && s.saved[0].name === "Old", "saved not migrated");
  assert(s.favs === '["zzz"]', "favs changed"); assert(s.theme === "dark", "old Warm night theme not shown as dark: " + s.theme);
});

await test("old links: #order → #kitchen, #fav → favourites", async () => {
  const p = await page(); await p.goto(BASE + "#order"); await ready(p); assert((await p.evaluate(() => location.hash)) === "#kitchen", "no redirect");
  await p.goto(BASE + "#fav"); await p.waitForSelector("h1:has-text('Favourites')");
});

await test("global search finds tools and recipes", async () => {
  const p = await page(); await p.goto(BASE); await ready(p);
  await p.click(".sbtn"); await p.fill(".panel input", "brine"); await p.waitForSelector(".panel a[href='#tool-salt']");
  await p.fill(".panel input", "risotto"); await p.waitForSelector(".panel a.row");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/search.png" });
});

await test("global search: guests open the card at that number, a screen of the app is found, nothing found still gives a way on", async () => {
  const p = await page({ vp: { width: 390, height: 844 } }); await p.goto(BASE + "#kitchen"); await ready(p); await p.click(".sbtn");
  await p.fill(".panel input", "allergens"); await p.waitForSelector(".panel a[href='#kitchen']");
  await p.fill(".panel input", "fridge temp"); await p.waitForSelector(".panel a[href='#haccp']"); assert(!(await p.locator(".panel a.row").count()), "no dishes for half of the words");
  await p.fill(".panel input", "qqqq wwww"); await p.click(".panel a[href='#recipes-have']"); await p.waitForSelector("h1:has-text('What can I cook?')"); await p.click(".sbtn");
  await p.fill(".panel input", "beef stew for 80 guests"); await p.click(".panel a.row[href$='?p=80'] >> nth=0"); await p.waitForSelector(".steps li"); assert(/[?&]p=80/.test(p.url()) && (await p.locator("input[type=number]").first().inputValue()) === "80", "the card is at 80 portions");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("cooking at home: a step shows its own share, what was weighed before is not weighed again, a step done twice has one clock", async () => {
  const p = await page({ vp: { width: 390, height: 844 } }); await p.goto(BASE + "#session-h:butterchicken?p=4"); await p.waitForSelector("h1:has-text('Step 1')");
  const row = (s) => p.locator(".use li", { hasText: s }).first().innerText(); const garlic = await row("Garlic"); assert(/2½ cloves/.test(garlic), garlic);
  await p.click(".ab button:has-text('Done, start 30 min')"); await p.waitForSelector("h1:has-text('Step 2')"); assert(/2½ cloves/.test(await row("Garlic")), "the rest of the garlic");
  await p.click("button[aria-label='Step back']"); await p.waitForSelector("h1:has-text('Step 1')"); await p.click(".ab button:has-text('Done, start 30 min')"); await p.waitForSelector("h1:has-text('Step 2')");
  const clocks = () => p.evaluate(() => JSON.parse(localStorage.getItem("cs-timers") || "[]").length); assert((await clocks()) === 1, "one clock, not " + (await clocks()));
  // the time in the text started by hand: the button only goes on
  await p.click(".big .tm"); await p.waitForSelector(".ab button:text-is('Done')"); await p.click(".ab button:has-text('Done')"); await p.waitForSelector("h1:has-text('Step 3')"); assert((await clocks()) === 2, "two clocks, not " + (await clocks()));
  assert(/from step 1/.test(await row("Chicken")), await row("Chicken")); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("timer starts from a recipe step", async () => {
  const p = await page(); await p.goto(BASE + "#r-" + rid); await p.waitForSelector(".steps li");
  const tm = p.locator(".steps .tm").first();
  if (await tm.count()) { await tm.click(); await p.waitForSelector(".tbar .t"); }
});

// An order with two dishes, shared by the kitchen tests below.
async function withOrder() {
  const p = await page(); await p.goto(BASE + "#recipes"); await ready(p);
  const ids = ["9054d9a8", "cdd4727b"]; // two salmon cards with butter in them, whatever order the search puts them in
  await p.evaluate((ids) => { localStorage.setItem("bb-order", JSON.stringify({ name: "Test banquet", date: "2026-12-05", pax: 40, reserve: 10, sid: null,
    lines: ids.map((id) => ({ id, pax: null, mode: "plated", gpg: null, pre: null, k: 1 })) })); }, ids);
  return { p, ids };
}
const download = async (p, click) => { const [d] = await Promise.all([p.waitForEvent("download", { timeout: 20000 }), click()]); return d.suggestedFilename(); };

await test("prep list, labels and order PDF, CSV", async () => {
  const { p } = await withOrder(); await p.goto(BASE + "#prep"); await p.reload(); await p.waitForSelector(".pd li");
  await p.locator(".pd li button").first().click(); assert(await p.locator(".pd li.got").count() === 1, "tick did not work");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/prep.png" });
  let f = await download(p, () => p.click("button:has-text('PDF')")); assert(/^Prep_List_Test_banquet_2026-12-05\.pdf$/.test(f), f);
  f = await download(p, () => p.click("button:has-text('Labels')")); assert(/^Labels_.*\.pdf$/.test(f), f);
  await p.goto(BASE + "#kitchen"); await p.waitForSelector(".ticket li");
  f = await download(p, () => p.click("#k-files button:has-text('PDF')")); assert(/^Order_List_.*\.pdf$/.test(f), f);
  f = await download(p, () => p.click("#k-files button:has-text('CSV')")); assert(/\.csv$/.test(f), f);
  f = await download(p, () => p.click("#k-files button:has-text('Service cards')")); assert(/^Service_Cards_/.test(f), f);
  await p.click("#k-files button:has-text('Allergen matrix')"); await p.waitForSelector(".mx tbody tr");
  f = await download(p, () => p.click(".mx button:has-text('PDF')")); assert(/^Allergen_Matrix_/.test(f), f);
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("event flow: steps, add a dish inline, prep plan by day with dates", async () => {
  const { p } = await withOrder(); await p.goto(BASE + "#kitchen"); await p.reload(); await p.waitForSelector(".steps button");
  assert(await p.locator(".steps button").count() === 5, "five steps");
  await p.fill("input[aria-label='Add a dish']", "beef bourguignon"); await p.waitForSelector(".hits button");
  await p.locator(".hits button:not([disabled])").first().click();
  assert(await p.locator(".ln").count() === 3, "dish not added inline");
  await p.click(".steps button:has-text('Prep plan')"); await p.waitForSelector(".day h2");
  const h = await p.locator(".day h2").allInnerTexts();
  assert(h.some((x) => /Service day · Sat 5 Dec/.test(x)), h.join(" | "));
  assert(h.some((x) => /The day before · Fri 4 Dec/.test(x)), h.join(" | "));
  await p.click(".seg button:has-text('By dish')"); await p.waitForSelector(".pd h2 a");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("suppliers: add one, assign a product, order grouped by supplier", async () => {
  const { p } = await withOrder(); await p.goto(BASE + "#suppliers"); await p.reload(); await ready(p);
  await p.fill("input[aria-label='New supplier']", "Metro"); await p.fill("input[aria-label='New supplier phone']", "+359 88 123 4567"); await p.click("button:has-text('Add supplier')");
  await p.waitForSelector("input[aria-label='Supplier name']");
  await p.goto(BASE + "#kitchen"); await p.waitForSelector(".ticket li"); await p.click(".ticket button:has-text('By supplier')");
  await p.waitForSelector("h3:has-text('No supplier')"); await p.locator(".si select").first().selectOption({ label: "Metro" });
  await p.waitForSelector("h3:has-text('Metro')"); assert(await p.locator("a[href^='https://wa.me/359881234567']").count() === 1, "no WhatsApp link");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/kitchen-suppliers.png", fullPage: true });
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-sup"))); assert(s.list.length === 1 && Object.keys(s.map).length === 1, "bb-sup " + JSON.stringify(s));
});

await test("prices: set a price, food cost appears; save as menu and delete it", async () => {
  const { p } = await withOrder(); await p.goto(BASE + "#prices"); await p.reload(); await ready(p);
  await p.waitForSelector(".pr input"); const inp = p.locator(".pr input").first(); await inp.fill("4.5"); await inp.press("Tab");
  const pr = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-prices"))); assert(Object.values(pr)[0] === 4.5, "price not saved");
  await p.goto(BASE + "#kitchen"); await p.waitForSelector("text=Food cost");
  await p.click("button:has-text('Save as menu')"); await p.goto(BASE + "#kitchen-saved"); await p.waitForSelector("text=Test banquet");
  const del = p.locator("button[aria-label='Delete menu Test banquet']"); await del.click();
  const n = () => p.evaluate(() => JSON.parse(localStorage.getItem("bb-menus")).length); await p.waitForTimeout(200); assert(await n() === 0, "menu not deleted"); await p.click("button:has-text('Undo')"); await p.waitForTimeout(200); assert(await n() === 1, "Undo did not bring the menu back");
});

await test("guest allergens: QR in the allergen matrix, link opens a clean page, table cards PDF", async () => {
  const { p } = await withOrder(); await p.goto(BASE + "#kitchen"); await p.reload(); await p.waitForSelector(".ticket li");
  await p.click("#k-files button:has-text('Allergen matrix')"); await p.click("button:has-text('QR for guests')"); await p.waitForSelector(".qimg svg");
  const link = await p.getAttribute(".qt a:has-text('Preview')", "href"); assert(/#guest\?d=/.test(link), link);
  const f = await download(p, () => p.click("button:has-text('Table cards PDF')")); assert(/^Allergen_QR_/.test(f), f);
  const g = await page({ tour: true }); await g.goto(link); await g.waitForSelector(".gp li");
  assert(await g.locator("nav.tabs").count() === 0 && await g.locator(".tour, [role=dialog]").count() === 0, "app chrome or tour on the guest page");
  assert(await g.locator(".gp li").count() === 2, "dishes"); assert((await g.locator(".gp h1").innerText()) === "Test banquet", "name");
  const a = await g.locator(".tags span").first().innerText();
  if (a && !/None/.test(a)) { await g.click(`.al button:has-text('${a}')`); await g.waitForSelector(".gp li.bad"); }
  if (SHOTS) await g.screenshot({ path: SHOTS + "/guest.png", fullPage: true });
  assert(g.errors.length === 0 && p.errors.length === 0, g.errors.concat(p.errors).join("; "));
});

await test("recipe PDF and service card", async () => {
  const { p, ids } = await withOrder(); await p.goto(BASE + "#r-" + ids[0]); await p.waitForSelector(".ing li");
  await p.click("button[aria-label='More']");
  let f = await download(p, () => p.click("button[aria-label='PDF']")); assert(/p\.pdf$/.test(f), f);
  f = await download(p, () => p.click("button[aria-label='Service card']")); assert(/^Service_Card_/.test(f), f);
});

await test("editor: semi-finished, a dish that uses it, edit and delete", async () => {
  const p = await page(); await p.goto(BASE + "#new-semi"); await ready(p);
  await p.fill("#ed-name", "House demi-glace"); await p.fill("input[aria-label='Ingredient 1']", "Butter"); await p.fill("input[aria-label='Amount 1']", "500");
  // the names know more than the ticks: butter without Milk is asked about, one tap adds it
  await p.click("button:has-text('Add ingredient')"); await p.fill("input[aria-label='Ingredient 2']", "Harina de trigo");
  const hint = p.locator(".miss"); assert(/Gluten, Milk/.test(await hint.innerText()), "hint: " + await hint.innerText()); await hint.locator("button").click();
  assert(await p.locator(".al .chip.on").count() === 2 && !(await hint.count()), "the two are ticked");
  await p.click("button:has-text('Save recipe')"); await p.waitForSelector("h1:has-text('House demi-glace')");
  await p.goto(BASE + "#new"); await p.waitForSelector("#ed-name");
  await p.fill("#ed-name", "Steak with demi"); await p.fill("input[aria-label='Ingredient 1']", "House demi-glace"); await p.fill("input[aria-label='Amount 1']", "200");
  await p.click(".chip:has-text('Milk')"); await p.click("button:has-text('Save recipe')"); await p.waitForSelector("h1:has-text('Steak with demi')");
  const m = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-mine"))); assert(m.length === 2 && m[1].semi === true && m[0].algs.includes(7), "bb-mine " + JSON.stringify(m));
  const id = m[0].id; await p.goto(BASE + "#edit-" + id); await p.waitForSelector("#ed-name");
  assert((await p.inputValue("#ed-name")) === "Steak with demi", "editor not filled");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/editor.png", fullPage: true });
  await p.click("button:has-text('Delete')"); await p.waitForURL(/#c-/);
  assert((await p.evaluate(() => JSON.parse(localStorage.getItem("bb-mine")).length)) === 1, "not deleted");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("make it mine: copy a library recipe, note carried over; notes show in cook mode", async () => {
  const p = await page(); await p.goto(BASE + "#r-" + rid); await p.waitForSelector(".ing li");
  await p.click("button:has-text('Add a note')"); await p.fill(".notes textarea", "Plate on 28 cm."); await p.click("button:has-text('Save note')");
  await p.waitForSelector(".notes .nt:has-text('Plate on 28 cm.')");
  const n = await p.evaluate((rid) => JSON.parse(localStorage.getItem("bb-notes"))[rid].t, rid); assert(n === "Plate on 28 cm.", "bb-notes " + n);
  await p.goto(BASE + "#cook-" + rid); await p.waitForSelector(".cn:has-text('Plate on 28 cm.')");
  await p.goto(BASE + "#r-" + rid); await p.waitForSelector(".ing li");
  const nIng = await p.locator(".ing li:not(.yl)").count();
  await p.click("button[aria-label='More']"); await p.click("a[aria-label='Make it mine']"); await p.waitForSelector("h1:has-text('Make it mine')");
  await p.waitForFunction(() => document.querySelector("#ed-name").value.length > 0);
  const rows = await p.locator(".ir").count(); assert(rows > 0 && rows <= nIng, `rows ${rows} vs ${nIng}`);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/make-mine.png", fullPage: true });
  await p.click("button:has-text('Save recipe')"); await p.waitForURL(/#r-u/);
  const m = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-mine"))[0]); assert(m.from === rid && m.ing.length === rows, "bb-mine " + JSON.stringify(m).slice(0, 200));
  await p.waitForSelector(".notes .nt:has-text('Plate on 28 cm.')");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("learn: lesson with diagram, mark done, test, mistakes, card of the day, task link", async () => {
  const p = await page(); await p.goto(BASE + "#learn"); await ready(p); await p.waitForSelector(".mods li");
  const mid = await p.$eval(".mods a", (a) => a.getAttribute("href").slice(3));
  await p.click(".mods a"); await p.waitForSelector(".ls a");
  await p.goto(BASE + "#l-standard-cuts?by=Chef%20Ivan&due=2030-01-01"); await p.waitForSelector(".lart .ci img");
  assert((await p.evaluate(() => location.hash)) === "#l-standard-cuts", "query not stripped");
  await p.waitForSelector("text=From Chef Ivan");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/lesson.png", fullPage: true });
  // check yourself: three questions under the lesson, answered at once; a wrong one goes to Repeat mistakes
  assert((await p.locator(".chk li").count()) === 3, "lesson check");
  for (let i = 0; i < 3; i++) await p.locator(".chk li").nth(i).locator(".opts button").last().click();
  await p.waitForSelector(".chk .res");
  const lm = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("bb-learn")).miss));
  assert(lm.every((k) => k.startsWith("l:standard-cuts:")), "lesson misses " + lm);
  await p.click("button:has-text('Mark as done')"); await p.waitForTimeout(300);
  const lp = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-learn")));
  assert(lp.done["standard-cuts"] > 0 && lp.tasks["l:standard-cuts"].by === "Chef Ivan", "bb-learn " + JSON.stringify(lp).slice(0, 200));
  await p.goto(BASE + "#quiz-" + mid); await p.waitForSelector(".one .opts button");
  assert(/^Question 1 of 15$/.test((await p.locator(".one .cnt").innerText()).trim()), "one question of 15 at a time: " + await p.locator(".one .cnt").innerText());
  for (let i = 0; i < 15; i++) { await p.locator(".one .opts button").first().click(); assert(await p.locator(".one .opts .right").count() === 1, "the right answer shows at once"); if (i === 4) { await p.reload(); await p.waitForSelector(".one .opts button"); } await p.locator(".one .nx .btn").click(); }
  await p.waitForSelector(".res"); assert(await p.locator(".qz li").count() === 15, "the list of all answers at the end");
  const q = await p.evaluate((mid) => JSON.parse(localStorage.getItem("bb-learn")).quiz[mid], mid); assert(q && typeof q.best === "number", "quiz not saved");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/quiz.png" });
  await p.goto(BASE + "#learn"); await p.waitForSelector("#daily .opts button");
  await p.locator("#daily .opts button").first().click(); await p.waitForSelector(".dres");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/learn.png", fullPage: true });
  const miss = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("bb-learn")).miss).length);
  if (miss) { await p.goto(BASE + "#review"); await p.waitForSelector(".one .opts button"); await p.locator(".one .opts button").first().click(); await p.waitForSelector(".one .nx p"); }
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("station practice, level exam and skills passport", async () => {
  const p = await page(); await p.goto(BASE + "#l-standard-cuts"); await ready(p); await p.waitForSelector(".sp .cr li");
  // the sign-off waits until every point is ticked; the tech cards to practise on are listed
  assert(await p.locator(".sp button:has-text('Chef sign-off')").isDisabled(), "sign-off before ticks");
  await p.waitForSelector(".sp .group a"); const nc = await p.locator(".sp .cr li").count();
  for (let i = 0; i < nc; i++) await p.locator(".sp .cr li button").nth(i).click();
  await p.click(".sp button:has-text('Chef sign-off')"); await p.fill(".sp input[placeholder^='Name and role']", "Chef Ana Ruiz"); await p.click(".sp button:has-text('Accept the work')");
  await p.waitForSelector(".sp .sg:has-text('Accepted by Chef Ana Ruiz')");
  const pr = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-learn")).prac["standard-cuts"]); assert(pr.by === "Chef Ana Ruiz" && pr.c.length === nc, "prac " + JSON.stringify(pr));
  // level exam: 40 questions from the level, a timer, one attempt a day
  await p.goto(BASE + "#exam-l3"); await p.click("button:has-text('Start the exam')"); await p.waitForSelector(".tm b");
  const n = await p.locator(".nums button").count(); assert(n === 40, "exam has 40 questions, got " + n);
  for (let i = 0; i < n; i++) { await p.locator(".nums button").nth(i).click(); await p.locator(".one .opts button").first().click(); }
  assert(await p.locator(".nums .an").count() === n, "an answered number is not marked"); assert(!(await p.locator(".right, .wrong").count()), "the exam shows the marks before the end");
  await p.setViewportSize({ width: 390, height: 844 }); await p.locator(".nums button").nth(6).click(); await p.evaluate(() => scrollTo({ top: 400, behavior: "instant" })); await p.waitForTimeout(150);
  const hid = await p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.querySelector(".tm").getBoundingClientRect().top - document.querySelector("header.top").getBoundingClientRect().bottom]); assert(hid[0] <= 0 && hid[1] >= 0, "exam on a phone: sideways " + hid[0] + ", the clock under the head " + hid[1]);
  await p.click("button:has-text('Finish the exam')"); await p.waitForSelector(".res b");
  const ex = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-learn")).exam.l3); assert(typeof ex.last === "number" && ex.day, "exam " + JSON.stringify(ex));
  await p.reload(); await p.waitForSelector("text=Next attempt tomorrow"); assert(!(await p.locator("button:has-text('Start the exam')").count()), "second try the same day");
  await p.goto(BASE + "#learn"); await p.waitForSelector(".exm"); await p.waitForSelector(".pp:has-text('Skills signed: 1')");
  await p.fill(".pp input", "Lena Cook"); const f = await download(p, () => p.click(".pp button:has-text('Passport PDF')")); assert(/^Skills_passport_Lena_Cook\.pdf$/.test(f), f);
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("offline: service worker caches 3.0 and it opens without internet", async () => {
  const p = await page(); await p.goto(BASE); await ready(p);
  await p.evaluate(async () => { await navigator.serviceWorker.ready; });
  await p.reload(); await ready(p);
  assert(await p.evaluate(() => !!navigator.serviceWorker.controller), "no controller");
  await p.context().setOffline(true);
  await p.reload(); await ready(p); await p.goto(BASE + "#learn"); await p.waitForSelector(".mods li", { timeout: 10000 });
  await p.goto(BASE + "#tool-salt"); await p.waitForSelector("text=Fine salt");
  await p.context().setOffline(false);
});

await test("cook mode: steps, swipe keys, ingredients, exit", async () => {
  const p = await page(); await p.goto(BASE + "#recipes"); await ready(p);
  await p.fill("input[aria-label='Search recipes']", "risotto"); await p.waitForSelector("a.row");
  const id = (await p.locator("a.row").first().getAttribute("href")).slice(3);
  await p.goto(BASE + "#r-" + id); await p.waitForSelector(".ing li");
  await p.click("a[href^='#cook-']"); await p.waitForSelector(".cook .tx");
  assert(/Step 1 of \d+/i.test(await p.locator(".cook .n").innerText()), "no step 1");
  assert(await p.evaluate(() => document.documentElement.classList.contains("cooking")), "no cooking class");
  await p.keyboard.press("ArrowRight"); await p.waitForSelector("text=/Step 2 of/i");
  await p.click("button[aria-label='Ingredients']"); await p.waitForSelector(".cook .ing li");
  await p.click("text=Back to the steps"); await p.keyboard.press("Escape"); await p.waitForSelector(".ing li");
  // a call in the middle: the step is still there, also after the app was closed; a finished dish starts from the top
  await p.goto(BASE + "#cook-" + id); await p.reload(); await p.waitForSelector("text=/Step 2 of/i"); await p.keyboard.press("ArrowLeft"); await p.waitForSelector("text=/Step 1 of/i"); await p.goto(BASE + "#r-" + id); await p.goto(BASE + "#cook-" + id); await p.waitForSelector("text=/Step 1 of/i"); await p.keyboard.press("Escape"); await p.waitForSelector(".ing li");
  assert(!(await p.evaluate(() => document.documentElement.classList.contains("cooking"))), "cooking class left");
  assert(p.errors.length === 0, p.errors.join("; ")); if (SHOTS) await p.screenshot({ path: SHOTS + "/cook.png" });
});

await test("settings: back up everything and restore it", async () => {
  const p = await page({ init: () => { if (!localStorage.getItem("bb-favs")) localStorage.setItem("bb-favs", JSON.stringify(["43fc74fc"])); } });
  await p.goto(BASE + "#settings-data"); await ready(p); await p.waitForSelector("text=Your data");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/settings.png" });
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("text=Back up everything")]);
  assert(/^Toquebook_Backup_\d{4}-\d\d-\d\d\.json$/.test(d.suggestedFilename()), d.suggestedFilename());
  const path = await d.path(); const j = JSON.parse(await (await import("fs")).promises.readFile(path, "utf8"));
  assert(j.app === "chefsheet" && j.data["bb-favs"][0] === "43fc74fc", "backup content");
  j.data["bb-favs"] = ["43fc74fc", "a781489f"];
  await p.setInputFiles("input[type=file]", { name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(j)) });
  await p.waitForEvent("load"); await ready(p);
  assert((await p.evaluate(() => localStorage.getItem("bb-favs"))).includes("a781489f"), "not restored");
  await p.setInputFiles("input[type=file]", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await p.waitForSelector("text=not a Toquebook backup");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("what can I cook: any chicken + cream finds recipes", async () => {
  const p = await page(); await p.goto(BASE + "#recipes-have"); await ready(p);
  await p.fill("#pq", "chick"); await p.waitForSelector("text=Any chicken"); await p.keyboard.press("Enter");
  await p.fill("#pq", "cream"); await p.waitForSelector(".sg button"); await p.keyboard.press("Enter");
  await p.waitForSelector("a.row .hint"); const h = await p.locator("a.row .hint").first().innerText();
  assert(/USES 2 OF 2/i.test(h), h); await noHScroll(p);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/have.png" });
});

await test("holiday pack: card on Today in the window, pack page, hide, Settings switch", async () => {
  // a fixed date inside the Christmas 2026 window
  const p = await page({ init: () => { const T = new Date("2026-12-10T10:00:00").getTime(); const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } }; } });
  await p.goto(BASE); await ready(p); await p.waitForSelector(".sea");
  assert(/days to 24\.12/.test(await p.locator(".sea").innerText()), "no countdown");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/season-today.png" });
  await p.click(".sea .go"); await p.waitForSelector(".page h1:has-text('Christmas 2026')");
  const n = await p.locator("a.row").count(); assert(n >= 50, "only " + n + " recipes");
  await noHScroll(p); if (SHOTS) await p.screenshot({ path: SHOTS + "/season-pack.png" });
  await p.goto(BASE + "#recipes"); await ready(p); await p.waitForSelector(".chip.sea");
  await p.goto(BASE); await ready(p); await p.click(".sea .hide"); await p.waitForSelector(".sea.xmas", { state: "detached" });
  // the next open pack (New Year's Eve) takes its place; Christmas stays hidden after a reload
  await p.reload(); await ready(p); await p.waitForSelector(".sea.newyear"); assert(!(await p.locator(".sea.xmas").count()), "hidden pack came back");
  await p.goto(BASE + "#settings-sections"); await ready(p); await p.click("text=Holiday packs");
  await p.goto(BASE + "#recipes"); await ready(p); await p.waitForTimeout(300); assert(!(await p.locator(".chip.sea").count()), "chip shown with packs off");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("holiday pack: outside the window nothing shows, but the link works", async () => {
  const p = await page({ init: () => { const T = new Date("2026-11-10T10:00:00").getTime(); const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } }; } });
  await p.goto(BASE); await ready(p); await p.waitForTimeout(300); assert(!(await p.locator(".sea").count()), "pack shown out of season");
  await p.goto(BASE + "#season-christmas-2026"); await ready(p); await p.waitForSelector("a.row");
});

await test("visual: tool tile on Today shows the last result; tablet rail; skeleton gone", async () => {
  const p = await page(); await p.goto(BASE + "#tool-salt"); await ready(p); await p.waitForSelector(".outs b");
  await p.goto(BASE); await ready(p); await p.waitForSelector(".tile.compact");
  const t = await p.locator(".tile.compact", { hasText: "Salt" }).innerText(); assert(/\d/.test(t), "no last result: " + t);
  assert(!(await p.locator(".boot").count()), "skeleton still shown");
  const q = await page({ vp: { width: 820, height: 1180 } }); await q.goto(BASE + "#recipes"); await ready(q);
  const box = await q.locator("nav.tabs.bottom").boundingBox(); assert(box && box.width < 120 && box.x < 40, "no side rail " + JSON.stringify(box));
  await noHScroll(q); if (SHOTS) await q.screenshot({ path: SHOTS + "/tablet-rail.png" });
  assert(p.errors.length === 0 && q.errors.length === 0, p.errors.concat(q.errors).join("; "));
});

await test("holiday pack: New Year's Eve gala menu into the order, timeline, test passed", async () => {
  const p = await page({ init: () => { const T = new Date("2026-12-28T10:00:00").getTime(); const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } }; } });
  await p.goto(BASE); await ready(p); await p.waitForSelector(".sea.newyear");
  await p.click(".sea .go"); await p.waitForSelector(".plan li");
  assert(await p.locator(".menu li").count() >= 6, "menu too short");
  const rights = [1, 2, 0, 1, 1];
  for (let i = 0; i < rights.length; i++) await p.locator(".qz > li").nth(i).locator(".opts button").nth(rights[i]).click();
  await p.click("button:has-text('Check answers')"); await p.waitForSelector(".res.pass");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/season-ny.png", fullPage: true });
  await p.click("button:has-text('Use as my order')"); await p.waitForURL(/#kitchen/);
  const o = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-order"))); assert(o.lines.length >= 6 && /gala/i.test(o.name), JSON.stringify(o).slice(0, 120));
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("holiday packs 2027: Lunar New Year first, Ramadan next, Valentine's, Easter, menus and tests", async () => {
  const p = await page({ init: () => { const T = new Date("2027-02-01T10:00:00").getTime(); const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } }; } });
  await p.goto(BASE); await ready(p); await p.waitForSelector(".sea.lunar");
  assert(/days to 6\.02/.test(await p.locator(".sea").innerText()), "no countdown");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/season-lunar-today.png" });
  await p.click(".sea .go"); await p.waitForSelector(".plan li");
  const n = await p.locator("a.row").count(); assert(n >= 50, "only " + n + " recipes");
  const rights = [2, 0, 1, 3, 1];
  for (let i = 0; i < rights.length; i++) await p.locator(".qz > li").nth(i).locator(".opts button").nth(rights[i]).click();
  await p.click("button:has-text('Check answers')"); await p.waitForSelector(".res.pass"); await noHScroll(p);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/season-lunar.png", fullPage: true });
  await p.click("button:has-text('Use as my order')"); await p.waitForURL(/#kitchen/);
  const o = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-order"))); assert(o.lines.length >= 8 && /reunion/i.test(o.name), JSON.stringify(o).slice(0, 120));
  await p.goto(BASE); await ready(p); await p.click(".sea .hide"); await p.waitForSelector(".sea.lunar", { state: "detached" }); await p.reload(); await ready(p); await p.waitForSelector(".sea.ramadan");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/season-ramadan-today.png" });
  await p.goto(BASE + "#season-valentines-2027"); await ready(p); await p.waitForSelector(".plan li");
  const v = await p.locator("a.row").count(); assert(v >= 45, "only " + v + " Valentine recipes");
  const vr = [0, 1, 2, 1, 3];
  for (let i = 0; i < vr.length; i++) await p.locator(".qz > li").nth(i).locator(".opts button").nth(vr[i]).click();
  await p.click("button:has-text('Check answers')"); await p.waitForSelector(".res.pass");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/season-love.png", fullPage: true });
  for (const [id, min, rs] of [["ramadan-2027", 55, [0, 1, 2, 3, 1]], ["easter-2027", 40, [1, 2, 0, 3, 2]]]) {
    await p.goto(BASE + "#season-" + id); await ready(p); await p.waitForSelector(".plan li");
    await p.waitForFunction((m) => document.querySelectorAll("a.row").length >= m, min, { timeout: 5000 }).catch(() => {});
    const k = await p.locator("a.row").count(); assert(k >= min, id + ": only " + k);
    for (let i = 0; i < rs.length; i++) await p.locator(".qz > li").nth(i).locator(".opts button").nth(rs[i]).click();
    await p.click("button:has-text('Check answers')"); await p.waitForSelector(".res.pass"); await noHScroll(p);
    if (SHOTS) await p.screenshot({ path: SHOTS + "/season-" + id + ".png", fullPage: true });
  }
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("holiday packs repeat in 2028 and 2029 with their own dates", async () => {
  const at = (iso) => ({ init: new Function(`const T = new Date("${iso}T10:00:00").getTime(); const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };`) });
  for (const [day, cls, text] of [["2028-01-20", "lunar", /Monkey[\s\S]*26\.01/], ["2029-03-31", "spring", /1 April[\s\S]*1\.04/], ["2027-12-20", "xmas", /24\.12/], ["2029-01-05", "ramadan", /16\.01/]]) {
    const p = await page(at(day)); await p.goto(BASE); await ready(p); await p.waitForSelector(".sea." + cls);
    const t = await p.locator(".sea." + cls).innerText(); assert(text.test(t), day + ": " + t);
    assert(p.errors.length === 0, p.errors.join("; ")); await p.close();
  }
  const p = await page(); await p.goto(BASE + "#season-valentines-2028"); await ready(p); await p.waitForSelector(".plan li");
  assert(!/2027|Sunday/.test(await p.locator(".page").innerText()), "2027 text left in the 2028 pack");
});

await test("holiday packs: Mardi Gras, St Patrick's, Holi and Passover with menus and tests, their own dates", async () => {
  const at = (iso) => ({ init: new Function(`const T = new Date("${iso}T10:00:00").getTime(); const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };`) });
  for (const [day, cls, text] of [["2027-02-09", "carnival", /9 february/i], ["2027-03-12", "shamrock", /17\.03/], ["2027-03-19", "holi", /22\.03/], ["2027-04-10", "spring", /Passover[\s\S]*21\.04/],
    ["2028-02-27", "carnival", /29\.02/], ["2029-02-28", "holi", /1\.03/], ["2028-04-01", "spring", /10\.04/], ["2028-03-12", "shamrock", /17\.03/]]) {
    const p = await page(at(day)); await p.goto(BASE); await ready(p);
    await p.waitForSelector(".sea." + cls, { timeout: 8000 }).catch(async () => { throw new Error(day + ": " + await p.locator(".sea").first().getAttribute("class").catch(() => "no card")); });
    const t = await p.locator(".sea." + cls).innerText(); assert(text.test(t), day + ": " + t);
    assert(p.errors.length === 0, p.errors.join("; ")); await p.close();
  }
  const p = await page();
  for (const [id, min, rs, re] of [["mardi-gras-2027", 50, [1, 1, 2, 2, 1], /party/i], ["st-patricks-2027", 35, [1, 2, 1, 1, 1], /pub/i], ["holi-2027", 40, [1, 1, 2, 1, 1], /holi/i], ["passover-2027", 15, [1, 1, 1, 1, 2], /seder/i]]) {
    await p.goto(BASE + "#season-" + id); await ready(p); await p.waitForFunction((m) => document.querySelectorAll("a.row").length >= m && document.querySelector(".plan li"), min, { timeout: 10000 }).catch(() => {});
    const k = await p.locator("a.row").count(); assert(k >= min, id + ": only " + k);
    for (let i = 0; i < rs.length; i++) await p.locator(".qz > li").nth(i).locator(".opts button").nth(rs[i]).click();
    await p.click("button:has-text('Check answers')"); await p.waitForSelector(".res.pass"); await noHScroll(p);
    if (SHOTS) await p.screenshot({ path: SHOTS + "/season-" + id + ".png", fullPage: true });
    await p.click("button:has-text('Use as my order')");
    await p.waitForURL(/#kitchen/);
    const o = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-order"))); assert(o.lines.length >= 8 && re.test(o.name), id + " " + JSON.stringify(o).slice(0, 100));
  }
  await p.goto(BASE + "#season-holi-2029"); await ready(p); await p.waitForFunction(() => /in 2029 the colour day is 1 March/.test(document.querySelector(".page")?.textContent || ""), null, { timeout: 10000 });
  assert(!/2027|22 March/.test(await p.locator(".page").innerText()), "2027 text left in Holi 2029");
  assert(p.errors.length === 0, p.errors.join("; ")); await p.close();
});

await test("holiday packs: Mother's Day, Eid al-Adha, summer grill and Mid-Autumn with menus and tests, their own dates", async () => {
  const at = (iso) => ({ init: new Function(`const T = new Date("${iso}T10:00:00").getTime(); const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };`) });
  for (const [day, cls, text] of [["2027-05-05", "love", /9\.05/], ["2027-05-12", "ramadan", /16\.05/], ["2027-06-20", "warm", /4th of July/i], ["2027-09-01", "lunar", /15\.09/],
    ["2028-05-01", "ramadan", /5\.05/], ["2028-05-10", "love", /14\.05/], ["2029-09-10", "lunar", /22\.09/], ["2028-09-20", "lunar", /3\.10/]]) {
    const p = await page(at(day)); await p.goto(BASE); await ready(p);
    await p.waitForSelector(".sea." + cls, { timeout: 8000 }).catch(async () => { throw new Error(day + ": " + await p.locator(".sea").first().getAttribute("class").catch(() => "no card")); });
    const t = await p.locator(".sea." + cls).innerText(); assert(text.test(t), day + ": " + t);
    assert(p.errors.length === 0, p.errors.join("; ")); await p.close();
  }
  const p = await page();
  for (const [id, min, rs, re] of [["mothers-day-2027", 40, [1, 2, 1, 1, 1], /brunch/i], ["eid-al-adha-2027", 38, [1, 1, 1, 2, 1], /eid/i], ["summer-grill-2027", 45, [1, 1, 1, 1, 1], /cookout/i], ["mid-autumn-2027", 33, [1, 2, 1, 1, 1], /reunion/i]]) {
    await p.goto(BASE + "#season-" + id); await ready(p); await p.waitForFunction((m) => document.querySelectorAll("a.row").length >= m && document.querySelector(".plan li"), min, { timeout: 10000 }).catch(() => {});
    const k = await p.locator("a.row").count(); assert(k >= min, id + ": only " + k);
    for (let i = 0; i < rs.length; i++) await p.locator(".qz > li").nth(i).locator(".opts button").nth(rs[i]).click();
    await p.click("button:has-text('Check answers')"); await p.waitForSelector(".res.pass"); await noHScroll(p);
    if (SHOTS) await p.screenshot({ path: SHOTS + "/season-" + id + ".png", fullPage: true });
    await p.click("button:has-text('Use as my order')");
    await p.waitForURL(/#kitchen/);
    const o = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-order"))); assert(o.lines.length >= 8 && re.test(o.name), id + " " + JSON.stringify(o).slice(0, 100));
  }
  await p.goto(BASE + "#season-mid-autumn-2028"); await ready(p); await p.waitForFunction(() => /In 2028 it is on 3 October/.test(document.querySelector(".page")?.textContent || ""), null, { timeout: 10000 });
  assert(!/2027|15 September/.test(await p.locator(".page").innerText()), "2027 text left in Mid-Autumn 2028");
  assert(p.errors.length === 0, p.errors.join("; ")); await p.close();
});

await test("holiday packs: Oktoberfest, Diwali, Halloween & Día de Muertos and Hanukkah with menus and tests, their own dates", async () => {
  const at = (iso) => ({ init: new Function(`const T = new Date("${iso}T10:00:00").getTime(); const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };`) });
  for (const [day, cls, text] of [["2027-09-20", "okto", /3\.10/], ["2027-10-20", "diwali", /29\.10/], ["2027-10-30", "spooky", /31\.10/], ["2027-11-28", "hanukkah", /24\.12/],
    ["2028-10-10", "diwali", /17\.10/], ["2029-11-03", "diwali", /5\.11/], ["2029-11-24", "hanukkah", /1\.12/], ["2029-09-25", "okto", /7\.10/]]) {
    const p = await page(at(day)); await p.goto(BASE); await ready(p);
    await p.waitForSelector(".sea." + cls, { timeout: 8000 }).catch(async () => { throw new Error(day + ": " + await p.locator(".sea").first().getAttribute("class").catch(() => "no card")); });
    const t = await p.locator(".sea." + cls).innerText(); assert(text.test(t), day + ": " + t);
    assert(p.errors.length === 0, p.errors.join("; ")); await p.close();
  }
  const p = await page();
  for (const [id, min, rs, re] of [["oktoberfest-2027", 38, [2, 1, 1, 1, 1], /oktoberfest/i], ["diwali-2027", 40, [1, 1, 1, 1, 0], /diwali/i], ["halloween-2027", 35, [1, 1, 1, 1, 1], /halloween/i], ["hanukkah-2027", 18, [2, 1, 1, 1, 1], /hanukkah/i]]) {
    await p.goto(BASE + "#season-" + id); await ready(p); await p.waitForFunction((m) => document.querySelectorAll("a.row").length >= m && document.querySelector(".plan li"), min, { timeout: 10000 }).catch(() => {});
    const k = await p.locator("a.row").count(); assert(k >= min, id + ": only " + k);
    for (let i = 0; i < rs.length; i++) await p.locator(".qz > li").nth(i).locator(".opts button").nth(rs[i]).click();
    await p.click("button:has-text('Check answers')"); await p.waitForSelector(".res.pass"); await noHScroll(p);
    if (SHOTS) await p.screenshot({ path: SHOTS + "/season-" + id + ".png", fullPage: true });
    await p.click("button:has-text('Use as my order')");
    await p.waitForURL(/#kitchen/);
    const o = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-order"))); assert(o.lines.length >= 8 && re.test(o.name), id + " " + JSON.stringify(o).slice(0, 100));
  }
  await p.goto(BASE + "#season-oktoberfest-2029"); await ready(p); await p.waitForFunction(() => /In 2029 it runs from 22 September to 7 October/.test(document.querySelector(".page")?.textContent || ""), null, { timeout: 10000 });
  assert(!/2027|18 September/.test(await p.locator(".page").innerText()), "2027 text left in Oktoberfest 2029");
  assert(p.errors.length === 0, p.errors.join("; ")); await p.close();
});

await test("holiday packs: Thanksgiving full pack, Christmas 2027 with menu, plan and test", async () => {
  const at = (iso) => ({ init: new Function(`const T = new Date("${iso}T10:00:00").getTime(); const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };`) });
  let p = await page(at("2027-11-05")); await p.goto(BASE); await ready(p); await p.waitForSelector(".sea.harvest");
  assert(/25\.11/.test(await p.locator(".sea").innerText()), "no Thanksgiving countdown");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/season-thanks-today.png" });
  await p.click(".sea .go"); await p.waitForSelector(".plan li");
  await p.waitForFunction(() => document.querySelectorAll("a.row").length >= 45, null, { timeout: 5000 }).catch(() => {});
  const n = await p.locator("a.row").count(); assert(n >= 45, "only " + n + " Thanksgiving recipes");
  const rs = [1, 0, 2, 1, 2];
  for (let i = 0; i < rs.length; i++) await p.locator(".qz > li").nth(i).locator(".opts button").nth(rs[i]).click();
  await p.click("button:has-text('Check answers')"); await p.waitForSelector(".res.pass"); await noHScroll(p);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/season-thanks.png", fullPage: true });
  await p.click("button:has-text('Use as my order')"); await p.waitForURL(/#kitchen/);
  const o = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-order"))); assert(o.lines.length >= 8 && /thanksgiving/i.test(o.name), JSON.stringify(o).slice(0, 120));
  assert(p.errors.length === 0, p.errors.join("; ")); await p.close();
  p = await page(); await p.goto(BASE + "#season-christmas-2027"); await ready(p); await p.waitForSelector(".plan li");
  const xr = [1, 0, 1, 0, 2];
  for (let i = 0; i < xr.length; i++) await p.locator(".qz > li").nth(i).locator(".opts button").nth(xr[i]).click();
  await p.click("button:has-text('Check answers')"); await p.waitForSelector(".res.pass");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/season-xmas27.png", fullPage: true });
  await p.goto(BASE + "#season-thanksgiving-2029"); await ready(p); await p.waitForFunction(() => /falls on 22 November/.test(document.querySelector(".page")?.textContent || ""), null, { timeout: 10000 });
  const t = await p.locator(".page").innerText(); assert(!/2027|falls on 25/.test(t) && /falls on 22 November/.test(t), "2027 text left in the 2029 pack");
  assert(p.errors.length === 0, p.errors.join("; ")); await p.close();
  p = await page(at("2028-11-05")); await p.goto(BASE); await ready(p); await p.waitForSelector(".sea.harvest");
  assert(/23\.11/.test(await p.locator(".sea").innerText()), "2028 date"); await p.close();
});

await test("games: rank on Learn, weekly challenge, result link to the team table, blitz, badges, cook card", async () => {
  const p = await page({ init: () => localStorage.setItem("bb-learn", JSON.stringify({ done: { a: 1, b: 2 }, quiz: { m3: { best: 100, pass: true, at: 1 } }, name: "Ana", miss: {}, streak: { last: "", n: 0 }, tasks: {} })) });
  await p.goto(BASE + "#learn"); await ready(p); await p.waitForSelector(".rk h2");
  assert(/Commis/.test(await p.locator(".rk h2").innerText()), "rank"); assert(/190/.test(await p.locator(".xp").innerText()), await p.locator(".xp").innerText());
  if (SHOTS) await p.screenshot({ path: SHOTS + "/learn-rank.png" });
  await p.click("a:has-text('Weekly challenge')"); await p.waitForSelector(".one .opts button");
  // one question at a time, the right answer at once; leaving in the middle keeps the answers
  for (let i = 0; i < 10; i++) {
    assert((await p.locator(".one .cnt").innerText()).trim() === `Question ${i + 1} of 10`, await p.locator(".one .cnt").innerText());
    await p.locator(".one .opts button").first().click(); assert(await p.locator(".one .opts .right").count() === 1, "the right answer shows at once");
    if (i === 3) { await p.reload(); await p.waitForSelector(".one .opts button"); assert(await p.locator(".one .dots .ok, .one .dots .no").count() === 4, "the answers are lost after a reload"); } else await p.click(".one .nx .btn");
  }
  await p.waitForSelector(".res .num");
  const g = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-learn")).game); assert(Object.keys(g.week).length === 1 && g.goal.n >= 1, JSON.stringify(g));
  // a cook's result link adds a row to the chef's table; a forged one does not
  const w = Object.keys(g.week)[0];
  await p.goto(BASE + "#challenge?n=Ivan&w=" + w + "&s=9&t=10&c=bad"); await ready(p); await p.waitForSelector(".team");
  assert(!(await p.locator(".board li:has-text('Ivan')").count()), "forged result accepted");
  // blitz
  await p.goto(BASE + "#blitz"); await ready(p); await p.click("button:has-text('Start')"); await p.waitForSelector(".bq");
  for (let i = 0; i < 5; i++) await p.locator(".bq .opts button").first().click();
  await p.click(".acts button:text-is('Stop')"); await p.waitForSelector(".res .num");
  // badges: food safety (m3 passed) and perfect test are earned
  await p.goto(BASE + "#badges"); await ready(p); await p.waitForSelector(".bgrid");
  assert(await p.locator(".bd:not(.off)").count() >= 4, "badges " + await p.locator(".bd:not(.off)").count());
  if (SHOTS) await p.screenshot({ path: SHOTS + "/badges.png" });
  const f = await download(p, () => p.click("button:has-text('Save my cook card')")); assert(/^Toquebook_Cook_Card_Ana\.png$/.test(f), f);
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("games: a valid result link from a cook lands in the team table", async () => {
  const p = await page(); await p.goto(BASE + "#learn"); await ready(p); await p.waitForSelector(".rk");
  const url = await p.evaluate(() => { const s = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h % 1679616).toString(36).padStart(4, "0"); };
    return `#challenge?n=Ivan&w=2026-W49&s=9&t=10&c=${s("Ivan" + "2026-W49" + 9 + 10)}`; });
  await p.goto(BASE + url.replace("#challenge?", "#challenge?") ); await ready(p); await p.waitForSelector(".team");
  const t = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-learn")).game.team["2026-W49"]); assert(t && t[0].name === "Ivan" && t[0].s === 9, JSON.stringify(t));
});

await test("games: one missed day is bridged by the weekly streak freeze", async () => {
  const p = await page({ init: () => { const d = new Date(Date.now() - 2 * 864e5); const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    if (!sessionStorage.f) { sessionStorage.f = 1; localStorage.setItem("bb-learn", JSON.stringify({ done: {}, quiz: {}, name: "", miss: {}, streak: { last: k, n: 6 }, tasks: {} })); } } });
  await p.goto(BASE + "#learn"); await ready(p); await p.waitForSelector("#daily .opts button");
  assert(/6-day streak/.test(await p.locator(".xp").innerText()), "streak not kept: " + await p.locator(".xp").innerText());
  await p.locator("#daily .opts button").first().click(); await p.waitForSelector(".dres");
  const v = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-learn"))); assert(v.streak.n === 7 && v.game.freeze && v.game.cards === 1, JSON.stringify(v.streak) + JSON.stringify(v.game));
});

await test("the cooking day: today instead of Sunday, on the set and in the year", async () => {
  const p = await page({ vp: { width: 320, height: 640 }, init: () => localStorage.setItem("bb-role", '"home"') });
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  await p.goto(BASE + "#set-comfort"); await ready(p); await p.waitForSelector(".cd button"); assert(await p.locator(".cd button").count() === 7 && await p.locator(".cd [aria-pressed='true']").count() === 1, "seven days, one chosen"); await noHScroll(p);
  await p.locator(".cd button").first().click(); await p.click(".go .btn"); await p.waitForSelector("text=Buy the food");
  assert(await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).start) === day(0), "does not start today");
  await p.evaluate(() => localStorage.removeItem("bb-week")); await p.goto(BASE + "#year"); await p.reload(); await p.waitForSelector(".tk .cd"); await p.locator(".cd button").nth(2).click(); await p.click(".tk .btn.pri"); await p.waitForSelector("text=Buy the food");
  assert(await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).start) === day(2), "the year does not keep the chosen day"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("ready sets: pick one for 3 people, plan, shopping, cook by the minute", async () => {
  const p = await page(); await p.goto(BASE + "#sets"); await ready(p); assert(await p.locator(".page a.set, .page .sc").count() >= 8 || await p.locator("a[href^='#set-']").count() === 52, "not 52 sets"); await noHScroll(p);
  await p.click(".chips button:has-text('Meat-free')"); assert(await p.locator("a[href='#set-plant']").count() === 1 && await p.locator("a[href='#set-comfort']").count() === 0, "the meat-free sets"); await p.click(".chips button:has-text('All')");
  await p.click("a[href='#set-comfort']"); await p.waitForSelector("h1:has-text('Comfort classics')"); await p.waitForSelector("text=Put into my week"); await noHScroll(p);
  await p.locator(".ticket button[aria-label^='More']").click(); await p.click("text=Put into my week"); await p.waitForSelector("h1:has-text('My week')");
  const w = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week"))); assert(w.people === 3 && w.set === "comfort" && w.items.length === 3 && w.items.every((x) => x.s === 1), "set not in the week: " + JSON.stringify(w));
  await p.goto(BASE + "#week?v=2"); await p.waitForSelector(".shop li"); assert(await p.locator("text=Check at home").count() === 1, "no list of what is at home"); await noHScroll(p);
  await p.goto(BASE + "#session"); await p.click("text=Start cooking"); await p.waitForSelector("h1:has-text('Step 1')"); await noHScroll(p);
  // on a phone the step has the whole screen, and "Done" is in sight without scrolling
  const seen = () => p.evaluate(() => { const r = document.querySelector(".ab .btn").getBoundingClientRect(); return scrollY === 0 && r.bottom <= innerHeight && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(".ab .btn") !== null; }); await p.setViewportSize({ width: 360, height: 600 }); await p.waitForTimeout(350); assert(await seen() && !(await p.locator("nav.tabs.bottom").isVisible()), "Done is out of sight"); await p.setViewportSize({ width: 390, height: 844 });
  let n = 0; while (!(await p.locator("h1:has-text('All cooked')").count()) && n++ < 40) { await p.locator(".hang .btn.pri").click(); await p.waitForTimeout(60); }
  // the timers stand on the wall above the step; nothing floats over the next button
  assert(await p.locator(".trow li").count() > 2 && await p.locator(".tbar").count() === 0, "the timers of the session"); await noHScroll(p);
  assert(await p.locator("h1:has-text('All cooked')").count() === 1, "session does not end after " + n); assert(await p.locator("nav.tabs.bottom").isVisible(), "the tabs do not come back"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("wide window: the set, the list and the step stand in two columns, the bar stays on the page", async () => {
  for (const vp of [{ width: 1024, height: 768 }, { width: 1280, height: 800 }]) {
    const p = await page({ vp, init: () => localStorage.setItem("bb-role", '"home"') });
    const two = async (l, r, what) => { const [a, b] = [await p.locator(l).first().boundingBox(), await p.locator(r).first().boundingBox()]; assert(b.x >= a.x + a.width && b.y < a.y + a.height, what + " is not in two columns at " + vp.width); await noHScroll(p); };
    await p.goto(BASE + "#set-comfort"); await p.waitForSelector("text=Put into my week"); await two(".tk", ".dl", "the set");
    await p.click("text=Put into my week"); await p.waitForSelector(".bxs"); await two(".pd.ticket", ".bxs", "the week");
    await p.goto(BASE + "#week?v=2"); await p.waitForSelector(".shop li"); await two(".shop ul", ".shop h3:has-text('Check at home')", "the list");
    await p.goto(BASE + "#session"); await p.click("text=Start cooking"); await p.waitForSelector("h1:has-text('Step 1')"); await two(".nowt", "ol", "the step");
    assert(p.errors.length === 0, p.errors.join("; "));
  }
  const p = await page({ vp: { width: 768, height: 1024 }, init: () => localStorage.setItem("bb-role", '"home"') }); await p.goto(BASE + "#dinners"); await p.waitForSelector("main li button"); await p.locator("main li button").first().click();
  const [bar, main] = [await p.locator(".wb").boundingBox(), await p.locator(".page").boundingBox()]; assert(Math.abs(bar.x + bar.width / 2 - main.x - main.width / 2) < 2 && bar.y + bar.height > 990, "the bar is off the page: " + JSON.stringify(bar));
});
await test("what you don't eat: sets change, a dish is swapped, the side and the breakfast are on the list", async () => {
  const p = await page(); await p.goto(BASE + "#sets"); await ready(p); await p.click(".eb"); await p.click("dialog button:has-text('Pork')"); await p.click("dialog button:has-text('Milk')"); await p.click("text=Show the sets"); await p.waitForSelector(".eb:has-text('Without: pork, milk')");
  await p.goto(BASE + "#set-winter"); await p.waitForSelector("text=Changed for you"); assert(!(await p.locator(".dl").innerText()).match(/pork|ham|chorizo/i), "pork is still in the set"); await noHScroll(p);
  const before = await p.locator(".dl b").first().innerText(); await p.locator(".dl button").first().click(); await p.waitForSelector("dialog li"); const name = await p.locator("dialog li b").first().innerText(); await p.locator("dialog li button").first().click();
  await p.waitForSelector(`.dl b:has-text("${name}")`); assert(before !== name && /\?d=/.test(p.url()), "the swap is not in the address: " + p.url());
  await p.click(".ses"); await p.waitForSelector(".st0"); assert((await p.locator(".st0").innerText()).includes(name), "the cooking plan has the old dish"); await p.goBack(); await p.waitForSelector(`.dl b:has-text("${name}")`);
  await p.click("text=Put into my week"); await p.waitForSelector("text=Buy the food"); await p.click(".seg button:has-text('Shopping')"); const n = await p.locator(".shop li").count(); await p.locator(".shop li button").first().click(); await p.waitForSelector("text=In the basket"); assert(await p.locator(".shop li").count() === n, "a bought product left the list");
  await p.click(".seg button:has-text('Dishes')"); await p.locator(".ac button:has-text('Swap')").first().click(); await p.waitForSelector("dialog li"); const two = await p.locator("dialog li b").nth(1).innerText(); await p.locator("dialog li button").nth(1).click(); await p.waitForSelector(`.ln:has-text("${two}")`);
  await p.click(".ex"); await p.click("dialog li button:has-text('energy balls')"); await p.click("dialog button:has-text('Done')"); await p.waitForSelector(".ln:has-text('energy balls')"); assert(await p.locator(".ln").count() === 4, "no breakfast in the week");
  await p.click(".seg button:has-text('Shopping')"); await p.waitForSelector(".shop li:has-text('Medjool')"); await noHScroll(p);
  await p.goto(BASE + "#h-goulash"); await p.waitForSelector("h1:has-text('Beef goulash')"); await p.goto(BASE + "#h-mash"); await p.waitForSelector("text=You said you do not eat: milk"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("all home dishes: find by a product, filter, put into the week as a home recipe, Back keeps the search", async () => {
  const p = await page(); await p.goto(BASE + "#sets"); await ready(p); await p.click("a[href='#dinners']"); await p.waitForSelector("h1:has-text('All home dishes')"); await noHScroll(p);
  const num = async () => Number((await p.locator(".ct").innerText()).match(/^\d+/)[0]), all = await num(); assert(all >= 90 && await p.locator(".page li").count() === all, "dinners: " + all);
  await p.fill(".sq input", "chicken, leeks"); await p.waitForSelector(".us:has-text('Leek')"); const few = await num(); assert(few > 0 && few < 10, "chicken and leeks: " + few);
  await p.fill(".sq input", "chicken"); await p.click(".chips button:has-text('Freezes well')"); const n = await num(); assert(n > few && Number((await p.locator(".chips button[aria-pressed='true'] small").innerText())) === n, "the number on the filter");
  const name = await p.locator(".page li b").first().innerText(); await p.locator(".page li button").first().click(); await p.waitForSelector(".wb:has-text('1 dish')"); assert(await p.locator(".page li button").first().getAttribute("aria-pressed") === "true", "not marked as in the week");
  const w = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week"))); assert(w.items.length === 1 && w.items[0].s === 1 && w.items[0].sd, "not a home recipe with a side: " + JSON.stringify(w.items));
  await p.locator(".page li a").first().click(); await p.waitForSelector(`h1:has-text("${name}")`); await p.goBack(); await p.waitForSelector(".wb"); assert(await p.inputValue(".sq input") === "chicken" && await num() === n, "Back lost the search");
  await p.locator(".page li button").first().click(); await p.waitForSelector(".wb", { state: "detached" }); await p.fill(".sq input", "zzxq"); await p.waitForSelector("text=No home dish has all of this"); await p.click("text=Search the whole library"); await p.waitForSelector("h1:has-text('Recipes')");
  await p.goto(BASE + "#sets"); await p.click(".eb"); await p.click("dialog button:has-text('Milk')"); await p.click("text=Show the sets"); await p.goto(BASE + "#dinners"); await p.waitForSelector("text=without what you do not eat"); assert(await num() < all, "milk is still there");
  // a dish of the other tab: the empty list says where it is
  await p.fill(".sq input", "falafel"); await p.click(".no button"); await p.waitForSelector("li:has-text('falafel')"); await p.fill(".sq input", "");
  await p.click(".seg button:has-text('Breakfast, lunch, sweet')"); await p.waitForSelector("li:has-text('energy balls')"); await noHScroll(p); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("at home: home dishes come first in every search, at work the library stays as it was", async () => {
  const p = await page(); await p.goto(BASE + "#recipes?q=leek"); await ready(p); await p.waitForSelector(".list .row"); assert(await p.locator(".hh").count() === 0, "home dishes at work");
  await p.evaluate(() => localStorage.setItem("bb-role", '"home"')); await p.goto(BASE + "#today"); await p.reload(); await p.goto(BASE + "#recipes?q=leek"); await p.waitForSelector(".hh"); assert(await p.locator(".hh").count() <= 3 && await p.locator(".list .row").count() > 20, "home dishes and the library"); await noHScroll(p);
  await p.goto(BASE + "#recipes-have"); await p.fill("#pq", "chicken"); await p.click(".any"); await p.waitForSelector(".hh:has-text('Uses 1 of 1')"); await p.locator(".hh").first().click(); await p.waitForSelector("ol"); assert(p.url().includes("#h-"), p.url());
  await p.goto(BASE + "#week"); await p.click(".al"); await p.waitForSelector("h1:has-text('All home dishes')"); await p.goto(BASE + "#today"); await p.goto(BASE + "#dinners?q=oats"); await p.waitForSelector(".seg button[aria-pressed='true']:has-text('Breakfast'), .seg [aria-checked='true']:has-text('Breakfast'), .page li:has-text('oats')"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a link to the screen that is already open: the new search, portions and tab are taken", async () => {
  const p = await page(); await p.goto(BASE + "#today"); await ready(p); await p.evaluate(() => localStorage.setItem("bb-role", '"home"')); await p.reload(); await ready(p);
  const wrong = [], go = (h) => p.evaluate((x) => { location.hash = x; }, h);
  const shows = async (from, to, what, fn, arg) => { await go(from); await p.waitForTimeout(700); await go(to); try { await p.waitForFunction(fn, arg, { timeout: 5000 }); } catch { wrong.push(`${from} -> ${to}: ${what}`); } };
  await shows("#dinners", "#dinners?q=oats", "the search", () => document.querySelector("main input")?.value === "oats");
  await shows("#dinners?q=oats", "#dinners?q=leek", "the next search", () => document.querySelector("main input")?.value === "leek");
  await shows("#h-goulash?p=3", "#h-goulash?p=6", "portions of a home dish", () => document.querySelector("main .stp input")?.value === "6");
  await shows("#r-1b695f7f?p=40", "#r-1b695f7f?p=80", "portions of a card", () => [...document.querySelectorAll("main input")].some((x) => x.value === "80"));
  await go("#stock"); await p.click("main button.pri, main .ea button"); await p.waitForSelector("main .seg");
  await shows("#stock", "#stock?t=waste", "the write-offs tab", () => document.querySelector("main .seg button:nth-child(2)")?.getAttribute("aria-pressed") === "true");
  assert(!wrong.length, wrong.join("; ")); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a link that tidies its address leaves the next screen's address alone", async () => {
  const p = await page(); await p.goto(BASE + "#challenge"); await ready(p); await p.waitForSelector(".one"); const wrong = [];
  for (const [link, first] of [["#challenge?n=Ivan&w=2026-W53&s=9&t=10&c=bad", "#challenge"], ["#welcome?d=bad", "#tools"]]) for (const ms of [0, 15, 30, 45, 60, 80, 100, 130]) {
    await p.evaluate(async ([link, first, ms]) => { const w = (t) => new Promise((r) => setTimeout(r, t)); location.hash = first; await w(350); location.hash = link; await w(ms); location.hash = "#blitz"; await w(500); }, [link, first, ms]);
    const h = await p.evaluate(() => location.hash); if (h !== "#blitz") wrong.push(`${link} left after ${ms} ms: ${h}`);
  }
  assert(!wrong.length, wrong.join("; "));
});

await test("two tabs: what one saves the other shows, and neither wipes the other's change", async () => {
  const p = await page(); await p.goto(BASE + "#h-goulash"); await ready(p);
  const q = await p.context().newPage(); await q.goto(BASE + "#h-lasagne"); await ready(q);
  const star = (x) => x.getByRole("button", { name: /favourite/i }).first().click();
  await star(p); await star(q);
  await p.waitForFunction(() => JSON.parse(localStorage.getItem("bb-favs") || "[]").length === 2, null, { timeout: 4000 });
  await p.click("button:has-text('Add to my week')"); await p.waitForFunction(() => JSON.parse(localStorage.getItem("bb-week")).items.length === 1);
  await q.click("button:has-text('Add to my week')"); await q.waitForFunction(() => JSON.parse(localStorage.getItem("bb-week")).items.length === 2, null, { timeout: 4000 });
  await p.evaluate(() => { location.hash = "#week"; }); await p.waitForSelector("main :text('Beef goulash')"); await p.waitForSelector("main a[href^='#h-lasagne']", { timeout: 4000 });
});
await test("a full phone: the warning stays until there is room, then the change is saved", async () => {
  const p = await page(); await p.goto(BASE + "#h-goulash"); await ready(p);
  await p.evaluate(() => { const set = Storage.prototype.setItem; window.__full = true; Storage.prototype.setItem = function (k, v) { if (window.__full && k.startsWith("bb-")) throw new DOMException("full", "QuotaExceededError"); return set.call(this, k, v); }; });
  await p.getByRole("button", { name: /favourite/i }).first().click(); await p.click("button:has-text('Add to my week')");
  await p.waitForSelector("[role=alert]:has-text('Not saved')"); await p.waitForTimeout(3500); assert(await p.isVisible("[role=alert]:has-text('Not saved')"), "the warning went away");
  await p.evaluate(() => { window.__full = false; });
  await p.evaluate(() => { location.hash = "#settings-look"; }); await p.click("main button:has-text('Dark')");
  await p.waitForFunction(() => JSON.parse(localStorage.getItem("bb-favs") || "[]").length === 1 && JSON.parse(localStorage.getItem("bb-week")).items.length === 1, null, { timeout: 4000 });
  assert(!await p.isVisible("[role=alert]:has-text('Not saved')"), "the warning is still there");
});
await test("keys and screen readers: the focus goes with the screen, the step and the question, and the tab has the name of the screen", async () => {
  const p = await page(); await p.goto(BASE + "#learn"); await ready(p); const on = () => p.evaluate(() => { const e = document.activeElement; return e.tagName + " " + e.textContent.replace(/\s+/g, " ").trim().slice(0, 40); });
  await p.waitForFunction(() => document.title === "Learn · Toquebook"); assert(/^BODY/.test(await on()), "the first screen takes the focus: " + await on());
  const row = p.locator("main a[href='#m-m3']").first(); await row.focus(); await row.press("Enter");
  await p.waitForFunction(() => document.title === "Food Safety & Allergens · Toquebook" && document.activeElement.tagName === "H1");
  await p.goBack(); await p.waitForFunction(() => document.activeElement.getAttribute("href") === "#m-m3");
  await p.goto(BASE + "#quiz-m3"); await p.waitForSelector(".one .opts button"); const q1 = await p.locator(".one h2").innerText();
  await p.locator(".one .opts button").first().press("Enter"); await p.locator(".one .nx button").press("Enter"); await p.waitForFunction((q) => document.activeElement.tagName === "H2" && document.activeElement.textContent !== q, q1);
  await p.goto(BASE + "#today"); await p.waitForFunction(() => document.title === "Toquebook"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("at home: a search in everyday words, in English and in Spanish", async () => {
  const p = await page(); await p.goto(BASE + "#today"); await ready(p); await p.evaluate(() => localStorage.setItem("bb-role", '"home"')); await p.reload(); await ready(p);
  await p.goto(BASE + "#recipes?q=air%20fryer%20chicken"); await p.waitForSelector(".hh:has-text('chicken')"); await p.waitForSelector("text=No recipe has all of these words"); assert(await p.locator(".list .row").count() > 10, "air fryer chicken");
  await p.fill(".sq input", "easy dinner"); await p.waitForSelector("text=These dinners can be cooked ahead"); await p.waitForSelector(".hh"); assert(await p.locator(".list .row").count() > 10, "easy dinner");
  await p.fill(".sq input", "soup 30 minutes"); await p.waitForSelector("text=The tech cards give no total time"); assert(await p.locator(".list .row").count() > 5, "no soups"); // minutes are known only for the home dishes
  await p.fill(".sq input", "fried rice"); await p.waitForFunction(() => /fried rice/i.test(document.querySelector(".list .row")?.textContent || "")); assert(await p.locator("text=No recipe has all").count() === 0, "a note on a plain search");
  await p.fill(".sq input", "arroz con pollo"); await p.waitForFunction(() => /chicken/i.test(document.querySelector(".list .row")?.textContent || "")); await noHScroll(p);
});

await test("shopping list: your own lines, what has run out at home, and they stay for the next week", async () => {
  const p = await page(); await p.goto(BASE + "#set-comfort"); await ready(p); await p.click("text=Put into my week"); await p.waitForSelector("text=Buy the food"); await p.click(".seg button:has-text('Shopping')"); await p.waitForSelector(".hm button");
  const left = async () => Number((await p.locator(".shop [role=status]").innerText()).match(/^\d+/)[0]), n = await left(), home = await p.locator(".hm button").count();
  await p.fill(".add input", "milk,  coffee"); await p.press(".add input", "Enter"); await p.waitForSelector(".shop li:has-text('Coffee')"); assert(await left() === n + 2 && await p.locator(".add input").inputValue() === "", "two lines are not counted");
  // milk stands with the eggs, foil has no place among the food; the copied list says the same, and a line names the dishes that need it
  { await p.fill(".add input", "kitchen foil"); await p.press(".add input", "Enter"); const of = (t) => p.evaluate((x) => { const li = [...document.querySelectorAll(".shop li")].find((e) => e.textContent.includes(x)); return li.parentElement.previousElementSibling.textContent; }, t); assert(await of("Milk") === "Dairy & eggs" && await of("Kitchen foil") === "Also buy", "sections: " + await of("Milk") + ", " + await of("Kitchen foil"));
    assert(await p.locator(".shop li small").count() > 5, "no dish names under the products"); await p.locator(".shop li:has-text('Kitchen foil') .rm").click(); }
  await p.fill(".add input", "MILK"); await p.click(".add button"); assert(await left() === n + 2, "milk is on the list twice");
  await p.locator(".hm button").first().click(); assert(await left() === n + 3 && await p.locator(".hm button").count() === home - 1, "what has run out did not move to the list"); await noHScroll(p);
  await p.click(".shop li:has-text('Coffee') button >> nth=0"); await p.waitForSelector(".got:has-text('Coffee')"); assert(await left() === n + 2, "bought coffee still counts");
  // another cooking day: what is bought stays bought
  await p.locator(".shop li button").first().click(); const l = await left(); await p.click(".sum"); { const was = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).start); await p.locator(".cd button[aria-pressed='false']").last().click(); assert((await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).start)) !== was, "the day did not change"); } assert(await left() === l, "the new cooking day cleared the basket");
  await p.goto(BASE + "#set-curry"); await p.click("text=Put into my week"); await p.click("text=Replace the week you have"); await p.waitForSelector("text=Buy the food"); await p.click(".seg button:has-text('Shopping')"); await p.waitForSelector(".shop li:has-text('Milk')");
  assert(await p.locator(".shop li:has-text('Coffee')").count() === 0, "bought coffee came back"); const all = await p.locator(".rm").count(); await p.locator(".shop li:has-text('Milk') .rm").click(); assert(await p.locator(".rm").count() === all - 1, "a line cannot be removed"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("shopping list for two: a link without an account, ticks from both phones, offline, closed by its owner", async () => {
  const a = await page(); await a.goto(BASE + "#set-comfort"); await ready(a); await a.click("text=Put into my week"); await a.waitForSelector("text=Buy the food"); await a.click(".seg button:has-text('Shopping')"); await a.waitForSelector(".hm button");
  await a.fill(".add input", "Coffee"); await a.press(".add input", "Enter"); await a.locator(".shop li button").first().click();
  const count = async (p) => (await p.locator(".shop [role=status]").first().innerText()).trim();
  const li = (p, n) => p.locator(".shop li").filter({ has: p.locator("span", { hasText: new RegExp("^" + n + "$") }) }), names = (p) => p.locator(".shop li:not(.got) span").allInnerTexts();
  await a.click(".two"); await a.click("text=Create the link"); await a.waitForSelector("dialog .u"); const url = "http://" + (await a.locator("dialog .u").innerText()).trim(); assert(/#list-[\w-]{16}$/.test(url), "link: " + url);
  if (SHOTS) await a.screenshot({ path: SHOTS + "/list-share.png" }); await a.click("dialog .x"); await a.waitForSelector("text=Shared list");
  // the second phone: no account, no tour, the same list with the same ticks
  const b2 = await page({ tour: true }); await b2.goto(url); await b2.waitForSelector(".shop li"); assert(await b2.locator(".tour").count() === 0, "the tour covers the list"); await noHScroll(b2);
  assert(await count(a) === await count(b2), "counts differ: " + await count(a) + " / " + await count(b2)); assert(String(await names(a)) === String(await names(b2)), "lines differ");
  if (SHOTS) await b2.screenshot({ path: SHOTS + "/list-guest.png", fullPage: true });
  const [one, two] = await names(b2);
  await li(b2, one).locator("button").first().click(); await b2.fill(".add input", "Tea"); await b2.press(".add input", "Enter");
  await a.waitForSelector(`.got:has-text('${one}')`, { timeout: 12000 }); await li(a, "Tea").waitFor({ timeout: 12000 });
  // no connection on the second phone: it goes on, and both sets of ticks are there afterwards
  await b2.context().setOffline(true); await li(b2, two).locator("button").first().click(); await b2.waitForSelector("text=No connection. Your ticks are kept"); await li(a, "Tea").locator("button").first().click(); await a.waitForSelector(".got:has-text('Tea')");
  await b2.context().setOffline(false); await b2.waitForSelector(".got:has-text('Tea')", { timeout: 15000 }); await a.waitForSelector(`.got:has-text('${two}')`, { timeout: 15000 }); await a.waitForTimeout(500);
  assert(await count(a) === await count(b2), "counts differ after offline"); assert((await b2.locator(".got span").allInnerTexts()).sort().join() === (await a.locator(".got span").allInnerTexts()).sort().join(), "baskets differ");
  // the owner's own link opens the week; the next week keeps the link and what was not bought
  await a.goto(url); await a.waitForSelector(".two:has-text('Shared list')");
  await a.goto(BASE + "#set-curry"); await a.click("text=Put into my week"); await a.click("text=Replace the week you have"); await a.waitForSelector("text=Buy the food"); await a.click(".seg button:has-text('Shopping')"); await a.waitForSelector(".two:has-text('Shared list')");
  const fresh = (await names(a)).join(); await b2.waitForFunction((x) => [...document.querySelectorAll(".shop li:not(.got) span")].map((e) => e.textContent).join() === x, fresh, { timeout: 15000 });
  await a.click(".two"); await a.click("text=Stop sharing"); await a.click("text=Tap again to stop"); await a.waitForSelector(".two:has-text('Shop together')"); await b2.waitForSelector("text=This list is closed", { timeout: 15000 });
  assert(await a.locator(".shop li").count() > 5, "the owner lost the list"); assert(a.errors.length + b2.errors.length === 0, a.errors.concat(b2.errors).join("; "));
});

await test("a screen that is being left does not take the address of the next one", async () => {
  const id = "AbCdEfGhIjKlMnOp", p = await page({ init: () => { if (!localStorage.getItem("bb-week")) localStorage.setItem("bb-week", JSON.stringify({ start: new Date().toISOString().slice(0, 10), people: 4, set: "comfort", items: [{ id: "goulash", days: [2, 4] }], done: [], own: [], sh: { id: "AbCdEfGhIjKlMnOp", w: "w", rev: 1, h: "", b: { own: [], done: [] } } })); } });
  await p.route(/:8787\//, (r) => r.abort()); await p.goto(BASE + "#list-" + id); await ready(p); await p.waitForFunction(() => location.hash.startsWith("#week"));
  // the link of the own list leads to the week; a tap on something else in the same moment wins
  await p.evaluate((x) => { addEventListener("hashchange", () => { location.hash = "#set-curry"; }, { once: true }); location.hash = "#list-" + x; }, id);
  await p.waitForTimeout(1200); assert(await p.evaluate(() => location.hash) === "#set-curry", "address: " + await p.evaluate(() => location.hash)); await p.waitForSelector("text=/Put into my week|Replace the week/", { timeout: 5000 });
});

await test("home recipes in the US: pounds, cups, inches and °F, grams beside them", async () => {
  const p = await page({ init: () => localStorage.setItem("bb-region", '"us"') }); await p.goto(BASE + "#h-goulash?p=4"); await ready(p); await p.waitForSelector(".ing li"); const t = await p.locator(".ing").innerText(); assert(/\d lb/.test(t) && /cups/.test(t) && /\d g/.test(t), t.slice(0, 200));
  assert(/in \(\d/.test(await p.locator("ol").innerText()), "no inches"); await p.goto(BASE + "#session-comfort"); await p.waitForSelector("text=/°F/"); await noHScroll(p); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("at home: 52 weeks of dinners, the coming week on top, one tap puts a set into the week", async () => {
  const p = await page({ init: () => { if (localStorage.getItem("bb-role")) return; localStorage.setItem("bb-role", '"home"'); const d = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10); localStorage.setItem("bb-weeks", JSON.stringify([14, 21, 28].map((n, i) => ({ start: d(n), people: 2, set: ["comfort", "curry", "asian"][i], items: [] })))); } });
  await p.goto(BASE + "#today"); await ready(p); await p.click("a[href='#year']"); await p.waitForSelector(".mt li"); assert(await p.locator(".mt li").count() === 51 && await p.locator(".tk52 .on").count() === 3, "weeks"); await noHScroll(p);
  assert(await p.locator(".mt li:has-text('Cooked on')").count() >= 3, "cooked sets are not marked");
  const name = await p.locator(".tk .set > b").innerText(); await p.click(".tk .btn"); await p.waitForFunction(() => location.hash === "#week");
  const w = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week"))); assert(w.items.length === 3 && w.set, "the set is not in the week");
  await p.goto(BASE + "#year"); await p.waitForSelector(".tk .btn:has-text('Open my week')"); assert(await p.locator(".tk .set > b").innerText() === name, "another set on top");
  // a week with dishes is replaced on the second tap only
  const b = p.locator(".mt li button").nth(5); await b.click(); assert((await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).set)) === w.set, "replaced on one tap"); await p.waitForSelector(".arm button:has-text('Replace')"); await noHScroll(p); await b.click(); await p.waitForFunction((s) => JSON.parse(localStorage.getItem("bb-week")).set !== s, w.set);
  // the other half of the world: the year starts half a year later
  await p.goto(BASE + "#year"); await p.waitForSelector(".hs"); const a = await p.locator(".mt").nth(2).innerText(); await p.click(".hs button:has-text('July')"); await p.waitForFunction((x) => document.querySelectorAll(".mt")[2].innerText !== x, a); assert(await p.evaluate(() => localStorage.getItem("bb-south")) === "true", "not kept");
});

await test("at home: the tour asks where you cook, the menu changes, every recipe stays", async () => {
  const p = await page({ tour: true }); await p.goto(BASE); await ready(p); await p.click(".tour .wh .home"); await p.click("text=Choose a set"); await p.waitForSelector("a[href='#set-comfort']");
  const tabs = (await p.locator("nav.tabs a > span:not([class])").allInnerTexts()).slice(0, 4).join(); assert(tabs === "Home,My week,Recipes,Tools", "tabs: " + tabs);
  await p.goto(BASE + "#today"); await p.waitForSelector("text=Cook once, eat all week"); await noHScroll(p);
  await p.goto(BASE + "#recipes"); await p.waitForSelector("text=/(8,[7-9]\\d\\d|9,\\d{3}) recipes/");
  await p.goto(BASE + "#r-7d679b2b"); await p.waitForSelector(".ing li"); await p.click(".acts >> text=Add to my week"); await p.waitForSelector("text=Open my week"); await p.click("text=Home version"); await p.waitForSelector("h1:has-text('Beef goulash')"); await noHScroll(p);
  await p.goto(BASE + "#settings-sections"); await p.locator("select").first().selectOption("cook"); await p.waitForSelector("nav.tabs a:has-text('Kitchen'):visible"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("welcome tour on the first start, then never again", async () => {
  const p = await page({ tour: true }); await p.goto(BASE); await ready(p);
  await p.waitForSelector(".tour"); if (SHOTS) await p.screenshot({ path: SHOTS + "/tour.png" });
  await p.click(".tour .wh .work");
  await p.click("text=Start cooking"); await p.waitForSelector(".tour", { state: "detached" });
  await p.reload(); await ready(p); await p.waitForTimeout(500);
  assert(!(await p.locator(".tour").count()), "tour shown again");
});

await test("card version and \"checked by the chef\": stamp, PDF, own card version goes up and asks for a new check", async () => {
  const p = await page(); await p.goto(BASE + "#r-" + rid); await p.waitForSelector(".ver");
  assert(/tech-card standard/.test(await p.locator(".ver").innerText()), "standard line");
  await p.click("button:has-text('Mark as checked by the chef')"); await p.fill("input[aria-label='Checked by']", "Chef Ana"); await p.click(".ckf button:has-text('Checked')");
  await p.waitForSelector(".ver .ok:has-text('Chef Ana')");
  const f = await download(p, async () => { await p.click("button[aria-label='More']"); await p.click("button[aria-label='PDF']"); }); assert(/\.pdf$/.test(f), f);
  await p.goto(BASE + "#new"); await p.waitForSelector("#ed-name"); await p.fill("#ed-name", "House brine");
  await p.fill("input[aria-label='Ingredient 1']", "Water"); await p.click("button:has-text('Save recipe')"); await p.waitForSelector(".ver:has-text('Version 1')");
  await p.click("button:has-text('Mark as checked by the chef')"); await p.click(".ckf button:has-text('Checked')"); await p.waitForSelector(".ver .ok");
  const id = p.url().split("#r-")[1]; await p.goto(BASE + "#edit-" + id); await p.waitForSelector("#ed-name"); await p.click("button:has-text('Save recipe')");
  await p.waitForSelector(".ver:has-text('Version 2')"); await p.waitForSelector(".ver .ok.stale");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("home screen: iPhone Safari gets the Share steps on the second day, once; the manifest is linked", async () => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
  const p = await ctx.newPage(); p.errors = []; p.on("pageerror", (e) => p.errors.push(e.message));
  await p.addInitScript(() => { localStorage.setItem("bb-tour3", "1"); localStorage.setItem("bb-fuego", JSON.stringify({ on: false, anim: false })); if (!localStorage.getItem("bb-first")) localStorage.setItem("bb-first", "2026-01-01");
    localStorage.setItem("cs-keep", "1"); const a = JSON.parse(localStorage.getItem("cs-account") || "{}"); a.asked = true; localStorage.setItem("cs-account", JSON.stringify(a)); });
  await p.goto(BASE + "#today"); await ready(p);
  assert(await p.evaluate(() => !!document.querySelector("link[rel=manifest]") && !!document.querySelector("link[rel=apple-touch-icon]")), "manifest links");
  await p.waitForSelector(".inst:has-text('Add to Home Screen')");
  await p.click(".inst button:has-text('Got it')"); await p.waitForSelector(".inst", { state: "detached" });
  await p.reload(); await ready(p); await p.waitForTimeout(400); assert(await p.locator(".inst").count() === 0, "shown again");
  await p.goto(BASE + "#settings-install"); await p.waitForSelector("#install:has-text('Add to Home Screen')");
  assert(p.errors.length === 0, p.errors.join("; ")); await ctx.close();
});

await test("role at the end of the tour: a student lands in Learn with the games on; a pastry cook gets pastry tools on Today", async () => {
  const p = await page({ tour: true }); await p.goto(BASE); await ready(p); await p.waitForSelector(".tour");
  await p.click(".tour .wh .work");
  await p.click(".roles button:has-text('Student')"); await p.click("text=Start cooking");
  await p.waitForSelector("text=Your rank"); assert(p.url().endsWith("#learn"), p.url());
  assert(await p.evaluate(() => localStorage.getItem("bb-role")) === '"student"', "role saved");
  const q = await page({ init: () => localStorage.setItem("bb-role", '"pastry"') }); await q.goto(BASE + "#today"); await ready(q);
  await q.waitForSelector(".tile.compact"); const t = await q.locator(".tools").innerText();
  assert(/Baker/.test(t) && /Sugar/.test(t), "pastry tools: " + t.replace(/\n/g, " "));
  await q.goto(BASE + "#settings-sections"); await q.selectOption("select[aria-label='Where you cook']", "chef");
  await q.waitForTimeout(300); assert(await q.evaluate(() => localStorage.getItem("bb-role")) === '"chef"', "role changed in Settings");
  assert(p.errors.length === 0 && q.errors.length === 0, p.errors.concat(q.errors).join("; "));
});

await test("region: US shows °F and oz next to °C and grams and FDA cooling; EU stays metric", async () => {
  const q = await page({ init: () => localStorage.setItem("bb-region", '"us"') }); await q.goto(BASE + "#r-428421f0"); await ready(q);
  await q.waitForSelector("text=Storage"); const t = await q.locator("main").innerText();
  assert(/0–4 °C \(32–39 °F\)/.test(t), "no °F in storage: " + (t.match(/.{0,30}°C.{0,30}/) || [""])[0]);
  assert(/\d oz\)|\d lb\)/.test(t), "no oz/lb next to grams");
  assert(/FDA Food Code/.test(t), "no FDA rule note");
  // Learn lessons read the same region: °F next to °C and the FDA limits on top of the lesson
  await q.goto(BASE + "#l-five-rules"); await q.waitForSelector(".rg"); const l = await q.locator("main").innerText();
  assert(/0–4 °C \(32–39 °F\)/.test(l) && /FDA Food Code/.test(l), "lesson not in US units");
  await q.goto(BASE + "#settings-sections"); await q.selectOption("select[aria-label='Region and food safety rules']", "eu");
  await q.waitForTimeout(300); assert(await q.evaluate(() => localStorage.getItem("bb-region")) === '"eu"', "region saved");
  await q.goto(BASE + "#r-428421f0"); await q.waitForSelector("text=Storage"); const e = await q.locator("main").innerText();
  assert(!/°F|\d oz\)/.test(e) && !/FDA/.test(e), "EU shows US units");
  await q.goto(BASE + "#l-five-rules"); await q.waitForSelector(".key"); assert(await q.locator(".rg").count() === 0 && !/°F/.test(await q.locator("main").innerText()), "EU lesson shows US rules");
  assert(q.errors.length === 0, q.errors.join("; "));
});

await test("overnight: a shelf-life label starts the new day with today's date, a date set by hand stays", async () => {
  const p = await page(); await p.clock.install({ time: new Date("2026-12-26T22:00:00") }); await p.clock.resume();
  await p.goto(BASE + "#tool-shelf"); await p.waitForSelector("input[type=date]");
  assert((await p.inputValue("input[type=date]")) === "2026-12-26", "the label does not start today");
  await p.clock.setSystemTime(new Date("2026-12-27T07:00:00")); await p.evaluate(() => dispatchEvent(new Event("focus")));
  await p.waitForFunction(() => document.querySelector("input[type=date]").value === "2026-12-27");
  await p.fill("input[type=date]", "2026-12-25"); await p.clock.setSystemTime(new Date("2026-12-28T07:00:00")); await p.evaluate(() => dispatchEvent(new Event("focus"))); await p.waitForTimeout(400);
  assert((await p.inputValue("input[type=date]")) === "2026-12-25", "a date set by hand was changed");
  assert(!p.errors.length, p.errors.join());
});
await test("a minus typed by mistake is dropped: guests and amounts are never below zero", async () => {
  const p = await page(); await p.goto(BASE + "#tool-buffet"); const f = p.locator(".page input[type=number]").first(); await f.waitFor();
  await f.fill("-60"); assert((await f.inputValue()) === "60", "the minus stayed"); assert(!/[-−]\d/.test(await p.locator(".page .outs, .page").last().innerText()), "a negative amount");
  assert(!p.errors.length, p.errors.join());
});
await test("spanish product names: the order, a card, prices and stock say Mantequilla, the saved data says Butter", async () => {
  const p = await page({ init: () => { localStorage.setItem("cs-lang", "es"); if (!localStorage.getItem("bb-stock")) localStorage.setItem("bb-stock", JSON.stringify({ on: true, by: "", have: {}, log: [] })); } });
  await p.goto(BASE + "#prices"); await p.fill(".srch input", "mantequilla"); await p.waitForSelector(".pr:has(b:text-is('Mantequilla'))");
  await p.locator(".pr:has(b:text-is('Mantequilla')) input").first().fill("9.5"); await p.keyboard.press("Tab");
  assert(await p.evaluate(() => { const o = JSON.parse(localStorage.getItem("bb-prices")); return Object.keys(o).join() === "Butter"; }), "the price is not saved under Butter");
  await p.goto(BASE + "#stock");
  await p.waitForSelector("input[list=stock-p]"); await p.fill("input[list=stock-p]", "mantequilla"); await p.locator(".g3 input[type=number]").first().fill("3"); await p.keyboard.press("Enter");
  await p.waitForSelector(".log .row:has-text('Mantequilla')");
  assert(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("bb-stock")).have).join() === "Butter"), "the stock is not saved under Butter");
  assert(!p.errors.length, p.errors.join());
});
await test("cards in Spanish: the app in Spanish shows the Spanish text, finds it by its name and lists such cards", async () => {
  const p = await page({ init: () => localStorage.setItem("cs-lang", "es") });
  await p.goto(BASE + "#r-245c2b81?p=30"); await p.waitForSelector("ol.steps li:has-text('mantequilla')");
  assert(/Pechuga de pavo/.test(await p.locator(".hd .sub").innerText()), "no Spanish name"); assert(/recalentar/.test(await p.locator(".facts").innerText()), "no Spanish storage");
  await p.goto(BASE + "#cook-245c2b81"); await p.waitForSelector(".step .tx:has-text('pechuga')");
  await p.goto(BASE + "#recipes"); await ready(p); await p.locator(".chip:has-text('En español')").click(); await p.waitForSelector(".list .row, .list a");
  const n = Object.keys(JSON.parse(readFileSync(new URL("../../es/titles.json", import.meta.url), "utf8"))).length, shown = (await p.locator(".count").innerText()).trim();
  assert(/^[\d.,]+ recetas/.test(shown) && Number(shown.split(" ")[0].replace(/\D/g, "")) === n, `wrong number: ${shown}, ${n} cards have Spanish text`);
  await p.fill(".sbar input[type=search]", "pechuga de pavo"); await p.waitForSelector("a[href*='245c2b81']");
  assert(!p.errors.length, p.errors.join());
  const e = await page(); await e.goto(BASE + "#r-245c2b81"); await e.waitForSelector("ol.steps li:has-text('butter')"); assert(!e.errors.length, e.errors.join());
});
await test("station screen: no tabs, today's prep tasks tick and stay, big quick timers", async () => {
  const day = new Date(); const ymd = day.getFullYear() + "-" + String(day.getMonth() + 1).padStart(2, "0") + "-" + String(day.getDate()).padStart(2, "0");
  const q = await page({ vp: { width: 1180, height: 820 }, init: (d) => localStorage.getItem("bb-order") || localStorage.setItem("bb-order", JSON.stringify({ name: "Lunch", date: d, pax: 20, reserve: 0, sid: null, lines: [{ id: "428421f0", pax: "", mode: "plated", gpg: null, pre: null, k: 1 }] })), arg: ymd });
  await q.goto(BASE + "#kitchen"); await ready(q); await q.click("a.hz:has-text('Station screen')"); await q.waitForSelector(".stn h1");
  assert(await q.locator("nav.tabs").count() === 0, "tabs on the station screen");
  await q.waitForSelector(".stn .tl li"); const n = await q.locator(".stn .tl li").count(); assert(n >= 1, "no tasks");
  await q.locator(".stn .tl li button").first().click(); await q.waitForSelector(".stn .tl li.done");
  await q.click(".quick button:has-text('5')"); await q.waitForSelector(".tms li .tt b"); assert(/^[45]:\d\d$/.test((await q.locator(".tms .tt b").first().innerText()).trim()), "timer digits");
  await q.click("button:has-text('Set up')"); await q.fill("input[placeholder='e.g. Sauce, Grill, Pastry']", "Sauce"); await q.waitForSelector(".stn h1:has-text('Sauce')");
  await q.reload(); await q.waitForSelector(".stn h1:has-text('Sauce')"); await q.waitForSelector(".stn .tl li.done");
  await q.click("button:has-text('Exit')"); await q.click("button:has-text('Tap again to exit')"); await q.waitForSelector("nav.tabs");
  assert(q.errors.length === 0, q.errors.join("; ")); await noHScroll(q);
});

await test("monthly drop: Recipes shows New this month and filters to those cards", async () => {
  const q = await page(); const d = new Date(), m = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  await q.route("**/drops.json", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify([{ m, t: "This month", intro: "", hi: [], ids: ["428421f0", "43fc74fc"] }]) }));
  await q.goto(BASE + "#recipes"); await ready(q); await q.waitForSelector("a.drop:has-text('2 new tech cards')");
  await q.click("a.drop"); await q.waitForFunction(() => document.querySelectorAll("a.row").length === 2);
  assert(q.errors.length === 0, q.errors.join("; "));
});

await test("card book: favourites into one PDF with a cover, contents and one card per page", async () => {
  const q = await page({ init: () => localStorage.setItem("bb-favs", JSON.stringify(["428421f0", "43fc74fc"])) }); await q.goto(BASE + "#recipes-fav"); await ready(q);
  await q.click("a.bk:has-text('Card book PDF')"); await q.waitForSelector("h1:has-text('Card book')");
  await q.fill("input[placeholder='Shown on the cover and every page']", "Test Kitchen");
  const [d] = await Promise.all([q.waitForEvent("download", { timeout: 30000 }), q.click("button:has-text('Make the book')")]);
  assert(/^Card_Book_.*\.pdf$/.test(d.suggestedFilename()), d.suggestedFilename());
  const buf = createRequire(import.meta.url)("fs").readFileSync(await d.path()).toString("latin1"); const pages = (buf.match(/\/Type\s*\/Page[^s]/g) || []).length;
  assert(pages >= 4, "pages " + pages);
  assert(q.errors.length === 0, q.errors.join("; "));
});

await test("accessibility basics: no unnamed buttons or images", async () => {
  for (const h of ["#today", "#recipes", "#settings", "#learn"]) {
    const p = await page(); await p.goto(BASE + h); await ready(p); await p.waitForTimeout(600);
    const bad = await p.evaluate(() => [...document.querySelectorAll("button, a[href], img")].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width) return false; if (e.tagName === "IMG") return !e.hasAttribute("alt"); return !(e.getAttribute("aria-label") || e.textContent.trim() || e.getAttribute("title")); }).map((e) => e.outerHTML.slice(0, 80)));
    assert(!bad.length, h + ": " + bad.join(" | ")); await p.context().close();
  }
});

await test("tools: numbers match the tables (yield, buffet, bakers, sous-vide, cost)", async () => {
  const p = await page(); const out = async () => (await p.locator(".tool-body .outs").allInnerTexts()).join(" | ").replace(/\s+/g, " ");
  const has = async (re, not = false) => { for (let k = 0; k < 30; k++) { if (re.test(await out()) !== not) return true; await p.waitForTimeout(100); } return false; };
  // Yield: minced meat has no sous-vide figure, so the method moves to braise (88 %) and the button matches
  await p.goto(BASE + "#tool-yield"); await ready(p); await p.waitForSelector(".tool-body select");
  await p.locator(".tool-body .seg button").first().click();
  await p.selectOption(".tool-body select", { label: "Minced meat 80/20" });
  assert(await has(/COOKED 880 g/i), "got " + await out());
  assert(await p.locator(".tool-body .seg button[aria-pressed=true]").innerText().then((t) => /Braise/.test(t)), "button not moved");
  assert(await has(/BUY RAW/i, true), "empty buy raw shown");
  await p.locator(".tool-body input").nth(1).fill("9000"); assert(await has(/BUY RAW 10,227 g/i), "got " + await out());
  // Buffet: 100 guests × 92 g × K 1 × 1.1 = 10.1 kg; 2 proteins: chicken 120 g → 13.2 kg
  await p.goto(BASE + "#tool-buffet"); await p.reload(); await ready(p); await p.waitForSelector(".tool-body select");
  assert(await has(/10.1 kg/), "got " + await out());
  await p.click(".tool-body .seg button:has-text('2 proteins')"); assert(await has(/13.2 kg/), "got " + await out());
  // Bakers: pasta has no yeast line
  await p.goto(BASE + "#tool-bakers"); await p.reload(); await ready(p); await p.waitForSelector(".tool-body select");
  await p.selectOption(".tool-body select", "0"); assert(await has(/YEAST/i, true), "got " + await out());
  await p.selectOption(".tool-body select", "3"); assert(await has(/YEAST/i), "got " + await out());
  // Sous-vide: carrots have no salt figure, no broken number
  await p.goto(BASE + "#tool-sousvide"); await p.reload(); await ready(p); await p.waitForSelector(".tool-body select");
  await p.selectOption(".tool-body select", { label: "Carrots" }); await p.waitForSelector("text=No salt in the bag");
  assert(!/–\s*g|NaN/.test(await p.locator(".tool-body").innerText()), "broken salt");
  // Sous-vide by thickness (Baldwin/NSW): chicken breast 25 mm slab → 75 min + 18 min hold at 63 °C
  await p.selectOption(".tool-body select", { label: "Chicken breast" }); await p.locator(".tool-body input").first().fill("25");
  assert(await has(/CORE REACHES BATH 1 h 15 min.*HOLD AT 63 °C 18 min.*MINIMUM IN BATH 1 h 33 min/i), "sv " + await out());
  await p.click(".tool-body .seg button:has-text('Cylinder')"); assert(await has(/CORE REACHES BATH 40 min/i), "cyl " + await out());
  await p.locator(".tool-body input").first().fill("120"); await p.waitForSelector("text=past the table");
  // Cost: 3.20 at 30 % → 10.67 net, 12.80 with 20 % VAT; menu price 15 → 25.6 %
  await p.goto(BASE + "#tool-cost"); await p.reload(); await ready(p); await p.waitForSelector(".tool-body input");
  assert(await has(/10.67/) && await has(/12.80/), "got " + await out());
  await p.locator(".tool-body input").nth(3).fill("15"); assert(await has(/25.6 %/), "got " + await out());
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("recipes without a product: no mushrooms", async () => {
  const p = await page(); await p.goto(BASE + "#recipes"); await ready(p);
  await p.fill("input[aria-label='Search recipes']", "risotto"); await p.waitForSelector("a.row");
  const before = Number((await p.locator(".count").innerText()).replace(/\D/g, ""));
  await p.click("button:has-text('Filters')"); await p.fill("input[aria-label='Recipes without this product']", "mushr");
  await p.click(".sg .any"); await p.waitForSelector(".av .hc:has-text('Without mushroom')");
  const after = Number((await p.locator(".count").innerText()).replace(/\D/g, ""));
  assert(after > 0 && after < before, `risotto ${before} → ${after}`);
  const hrefs = await p.$$eval("a.row", (a) => a.map((x) => x.getAttribute("href")));
  for (const h of hrefs.slice(0, 5)) { await p.goto(BASE + h); await p.waitForSelector(".ing li"); const t = (await p.locator(".ing").allInnerTexts()).join(" "); assert(!/mushroom/i.test(t), "mushroom in " + h); }
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("what's new: card on Today for an updated app, gone after Got it; not on a first start", async () => {
  let p = await page({ tour: true }); await p.goto(BASE); await ready(p); assert(await p.locator(".news").count() === 0, "news on a first start");
  p = await page({ init: () => { if (!sessionStorage.y) { sessionStorage.y = 1; localStorage.removeItem("bb-news3"); localStorage.setItem("bb-first", "2026-01-01"); localStorage.setItem("cs-account", JSON.stringify({ asked: true })); } } }); await p.goto(BASE); await ready(p);
  await p.click(".news .nl"); await p.waitForSelector(".news li"); await p.click(".news button:has-text('Got it')"); await p.reload(); await ready(p);
  assert(await p.locator(".news").count() === 0, "news still shown"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("food safety logs in the US: °F typed, °F shown, judged by the Food Code", async () => {
  const p = await page(); await p.addInitScript(() => { localStorage.setItem("bb-region", '"us"'); if (!localStorage.getItem("bb-haccp")) localStorage.setItem("bb-haccp", '{"on":true}'); });
  await p.goto(BASE + "#haccp"); await p.waitForSelector(".unit:has-text('41 °F or colder')");
  const put = async (u, t) => { await p.fill(`input[aria-label='Temperature of ${u}']`, t); await p.click(`.unit:has-text('${u}') button:has-text('Save')`); };
  await put("Fridge 1", "41"); await put("Freezer 1", "5"); await p.waitForSelector(".log li.bad:has-text('Freezer 1'):has-text('5 °F')");
  assert(await p.locator(".log li:not(.bad):has-text('Fridge 1')").count() === 1, "41 °F is within the limit");
  const h = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-haccp"))); assert(h.temps[1].t === 5 && h.temps[0].t === -15, "kept in °C: " + JSON.stringify(h.temps));
  await p.click(".seg button:has-text('Cooling')"); await p.waitForSelector("text=70 °F within 2 h, 41 °F within 6 h"); await p.waitForSelector("button:has-text('Start cooling')");
  assert(!/\d °C(?! *\))/.test((await p.locator(".form .g2").innerText())), "°C asked in the US"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("food safety logs: off by default, turn on, temperatures, cooling, delivery, PDF", async () => {
  const p = await page(); await p.goto(BASE + "#kitchen"); await ready(p); assert(await p.locator("a[href='#haccp']").count() === 0, "logs shown while off");
  await p.goto(BASE + "#settings-sections"); await p.waitForSelector("text=Food safety logs (HACCP)"); await p.check("label.sw:has-text('Food safety logs') input");
  await p.goto(BASE + "#kitchen"); await p.waitForSelector("a.hz:has-text('2 units not checked today')");
  await p.goto(BASE + "#today"); await p.waitForSelector("text=Temperature check");
  await p.goto(BASE + "#haccp"); await p.waitForSelector(".unit");
  await p.fill(".tf.by input", "PN");
  await p.fill("input[aria-label='Temperature of Fridge 1']", "3.5"); await p.click(".unit:has-text('Fridge 1') button:has-text('Save')");
  await p.fill("input[aria-label='Temperature of Freezer 1']", "-12"); await p.click(".unit:has-text('Freezer 1') button:has-text('Save')");
  await p.waitForSelector(".log li.bad:has-text('Freezer 1')"); assert(await p.locator("em.due").count() === 0, "still due");
  await p.click(".seg button:has-text('Cooling')"); await p.fill(".form input >> nth=0", "Beef stock"); await p.click("button:has-text('Start cooling')");
  await p.waitForSelector(".cool:has-text('Beef stock')"); await p.waitForSelector(".tbar .t");
  await p.fill("input[aria-label='Core temperature of Beef stock']", "8"); await p.click("button:has-text('90 min check')");
  await p.fill("input[aria-label='Core temperature of Beef stock']", "4"); await p.click("button:has-text('Final check')");
  await p.waitForSelector(".log li:has-text('Beef stock'):has-text('OK')");
  await p.click(".seg button:has-text('Deliveries')"); await p.fill(".form input >> nth=1", "Chicken breast"); await p.fill(".form input[type=number]", "9");
  await p.waitForSelector("text=Too warm"); await p.click("button:has-text('Save delivery')"); await p.waitForSelector(".log li.bad:has-text('Rejected')");
  const h = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-haccp")));
  assert(h.on && h.temps.length === 2 && h.temps[0].by === "PN" && h.cool[0].t2 === 4 && h.recv[0].ok === false, JSON.stringify(h).slice(0, 300));
  if (SHOTS) await p.screenshot({ path: SHOTS + "/haccp.png", fullPage: true });
  const f = await download(p, () => p.click(".pdf button")); assert(/^Food_Safety_Log_\d{4}-\d{2}\.pdf$/.test(f), f);
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("onboarding: chef makes a link, cook opens it, tests become tasks, ticks are saved", async () => {
  const p = await page({ init: () => { if (!sessionStorage.z) { sessionStorage.z = 1; localStorage.setItem("bb-favs", JSON.stringify([])); } } });
  await p.goto(BASE + "#recipes"); await ready(p); await p.fill("input[aria-label='Search recipes']", "risotto"); await p.waitForSelector("a.row");
  const rid = (await p.locator("a.row").first().getAttribute("href")).slice(3);
  await p.evaluate((rid) => localStorage.setItem("bb-favs", JSON.stringify([rid])), rid);
  await p.goto(BASE + "#onboard-new"); await p.reload(); await p.waitForSelector(".ch button");
  await p.fill("input[placeholder='e.g. Chef Ivan']", "Chef Ivan"); await p.fill("input[placeholder='e.g. Cold kitchen']", "Cold kitchen");
  await p.locator(".blk").nth(1).locator(".ch button").first().click(); await p.locator(".blk").nth(2).locator(".ch button").first().click();
  await p.evaluate(() => { window.__clip = ""; navigator.clipboard.writeText = async (t) => { window.__clip = t; }; });
  await p.click("button:has-text('Copy link')"); const link = await p.evaluate(() => window.__clip); assert(/#welcome\?d=/.test(link), "link " + link);
  const c = await page(); await c.goto(link); await c.waitForSelector("h1:has-text('Welcome to Cold kitchen')"); await c.waitForSelector(".it b:has-text('Module')");
  assert((await c.evaluate(() => location.hash)) === "#welcome", "query not stripped");
  await c.locator(".ckl").first().click(); await c.locator("button[aria-label^='I know']").click();
  const s = await c.evaluate(() => ({ o: JSON.parse(localStorage.getItem("bb-onboard")), l: JSON.parse(localStorage.getItem("bb-learn")) }));
  assert(s.o.packs[0].ticks.length === 1 && s.o.packs[0].known.length === 1 && Object.values(s.l.tasks)[0].by === "Chef Ivan", JSON.stringify([s.o.packs[0].ticks, s.o.packs[0].known, s.l.tasks]));
  await c.goto(BASE + "#learn"); await c.waitForSelector("a.ob:has-text('2 of')"); await c.waitForSelector("text=Assigned to you");
  if (SHOTS) { await c.goto(BASE + "#welcome"); await c.waitForSelector(".it"); await c.screenshot({ path: SHOTS + "/welcome.png", fullPage: true }); }
  assert(c.errors.length === 0 && p.errors.length === 0, c.errors.concat(p.errors).join("; "));
});

await test("gels: gelatin sheets by bloom, roux flour and butter", async () => {
  const p = await page(); await p.goto(BASE + "#tool-gel"); await ready(p); await p.waitForSelector(".outs");
  const sel = p.locator(".tool-body select");
  await sel.nth(0).selectOption({ index: 2 }); // fruit jelly 2 %
  await sel.nth(1).selectOption({ index: 1 }); // gold sheets 2 g, 200 bloom
  await p.locator(".tool-body input[type=number]").first().fill("1000");
  let v = await p.locator(".outs b").allInnerTexts(); assert(/^20\b/.test(v[0]) && /^10\b/.test(v[1]), "gelatin " + v.join("|"));
  await sel.nth(1).selectOption({ index: 2 }); // silver 160 bloom → 20 × √1.25 = 22.4 g
  v = await p.locator(".outs b").allInnerTexts(); assert(/^22\.4\b/.test(v[0]), "silver " + v[0]);
  await p.click(".tool-body button:has-text('Starch')"); await p.locator(".tool-body select").first().selectOption({ index: 4 }); // béchamel 7 %
  v = await p.locator(".outs b").allInnerTexts(); assert(/^70\b/.test(v[0]) && /^70\b/.test(v[1]), "roux " + v.join("|"));
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("tool upgrades: doneness kinds, price rounding, brine to cover, dough water, buffet list", async () => {
  const p = await page(); const out = async () => (await p.locator(".tool-body .outs").allInnerTexts()).join(" | ").replace(/\s+/g, " ");
  const has = async (re) => { for (let k = 0; k < 30; k++) { if (re.test(await out())) return true; await p.waitForTimeout(100); } return false; };
  const open = async (t) => { await p.goto(BASE + "#tool-" + t); await p.reload(); await ready(p); await p.waitForSelector(".tool-body .outs"); };
  await open("doneness"); await p.click(".tool-body .seg button:has-text('Poultry')");
  assert(await has(/PULL AT 71 °C.*AFTER REST 75 °C/i), "poultry " + await out());
  await p.click(".tool-body .seg button:has-text('Fish')"); await p.waitForSelector("text=against parasites");
  await open("cost"); await p.click(".tool-body .seg button:has-text('.90')");
  assert(await has(/MENU PRICE, WITH VAT \$12.90/i), "round " + await out());
  await p.click(".tool-body .seg button:has-text('Exact')"); await p.click(".tool-body .seg button:has-text('By profit')");
  assert(await has(/MENU PRICE, WITH VAT \$13.44/i), "profit " + await out());
  await open("salt"); await p.click(".tool-body .seg button:has-text('Brine')");
  assert(await has(/WATER 2,000 g.*FINE SALT 60 g/i), "brine " + await out());
  await p.click(".tool-body .seg button:has-text('container')"); assert(await has(/WATER 3,000 g.*FINE SALT 90 g/i), "brine2 " + await out());
  await open("bakers"); await p.selectOption(".tool-body select", "3");
  assert(await has(/WATER AT 19 °C/i), "ddt " + await out());
  await p.click(".tool-body .seg button:has-text('Poolish')"); assert(await has(/PRE: FLOUR 453 g.*PRE: WATER 453 g/i), "poolish " + await out());
  await open("buffet"); await p.click("text=Add to the list"); await p.selectOption(".tool-body select", "1"); await p.click("text=Add to the list");
  assert(await p.locator(".tool-body .tlist > div").count() === 2, "list");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("stock: off by default, turn on, add, delivered and cooked order, write-off, undo, PDF", async () => {
  const { p } = await withOrder(); await p.evaluate(() => localStorage.setItem("bb-cur", JSON.stringify("EUR"))); // the default follows the phone's region
  await p.goto(BASE + "#kitchen"); await p.reload(); await ready(p);
  assert(await p.locator("a[href='#stock']").count() === 0, "stock shown while off");
  await p.goto(BASE + "#settings-sections"); await p.waitForSelector("text=Stock and write-offs"); await p.check(".sw:has-text('Stock and write-offs') input");
  await p.goto(BASE + "#stock"); await p.waitForSelector("text=Current order: Test banquet");
  await p.fill(".tf.wide input >> nth=0", "butter"); await p.fill(".form input[type=number] >> nth=0", "2"); await p.click(".form button:has-text('Add to stock')");
  await p.waitForSelector(".st li:has-text('Butter')");
  await p.click("button:has-text('Delivered: add to stock')"); await p.click("button:has-text('Tap again to add')");
  let st = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-stock")));
  const n = Object.keys(st.have).length; assert(n > 3 && st.have.Butter.q > 2, "after delivery " + JSON.stringify(st.have).slice(0, 200));
  await p.goto(BASE + "#kitchen"); await p.waitForSelector("a.hz:has-text('Stock and write-offs')"); await p.waitForSelector(".ticket small.sb:has-text('enough')");
  await p.goto(BASE + "#stock"); await p.click("button:has-text('Cooked: take from stock')"); await p.click("button:has-text('Tap again to take')");
  st = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-stock")));
  assert(Object.entries(st.have).every(([k, it]) => it.q === (k === "Butter" ? 2 : 0)), "not taken " + JSON.stringify(st.have).slice(0, 200));
  await p.click(".st li:has-text('Butter') button.row"); await p.fill("input[aria-label='Minimum of Butter']", "5"); await p.click("button:has-text('Set minimum')");
  await p.waitForSelector("b.bad:has-text('1 running low')");
  await p.evaluate(() => localStorage.setItem("bb-prices", JSON.stringify({ Butter: 10 })));
  await p.reload(); await ready(p);
  await p.click(".seg button:has-text('Write-off')"); await p.fill(".tf.wide input", "Butter"); await p.fill(".form input[type=number]", "0.5");
  await p.selectOption(".form select", "1"); await p.waitForSelector("text=Value €5.00"); await p.click(".form button:has-text('Write off')");
  await p.waitForSelector("h2:has-text('1 write-off · €5.00')");
  st = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-stock")));
  assert(st.have.Butter.q === 1.5 && st.log[0].k === "waste" && st.log[0].why === "Past use-by", JSON.stringify(st.log[0]));
  if (SHOTS) await p.screenshot({ path: SHOTS + "/stock.png", fullPage: true });
  await p.click(".seg button:has-text('History')"); await p.click(".log li >> nth=0 >> button.x");
  st = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-stock"))); assert(st.have.Butter.q === 2, "undo " + st.have.Butter.q);
  await p.goto(BASE + "#today"); await p.waitForSelector("text=Running low");
  await p.goto(BASE + "#stock"); const f = await download(p, () => p.click(".pdf button")); assert(/^Stock_\d{4}-\d{2}\.pdf$/.test(f), f);
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("menu engineering: classes from price, sold and cost", async () => {
  const { p, ids } = await withOrder();
  await p.evaluate((ids) => localStorage.setItem("bb-mix", JSON.stringify({ vat: 0, src: "o", rows: { [ids[0]]: { p: 20, n: 100, c: 5 }, [ids[1]]: { p: 10, n: 20, c: 6 } } })), ids);
  await p.goto(BASE + "#tool-menu"); await p.reload(); await ready(p); await p.waitForSelector(".quad");
  assert(await p.locator(".dish >> nth=0 >> em.cls").innerText() === "Star", "first not star");
  assert(await p.locator(".dish >> nth=1 >> em.cls").innerText() === "Dog", "second not dog");
  const o = (await p.locator(".tool-body .outs").innerText()).replace(/\s+/g, " ");
  assert(/PORTIONS SOLD 120/i.test(o) && /AVERAGE PROFIT \$13.17/i.test(o), o);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/menu-eng.png", fullPage: true });
  // in Spanish the message for the team is in Spanish too, with the names of the dishes
  await p.evaluate(() => { localStorage.setItem("cs-lang", "es"); window.ChefsheetApp = undefined; navigator.clipboard.writeText = async (t) => { window.copied = t; }; }); await p.reload(); await ready(p); await p.waitForSelector(".quad");
  await p.evaluate(() => { navigator.clipboard.writeText = async (t) => { window.copied = t; }; }); await p.click(".tool-body button:has-text('Copiar')"); await p.waitForFunction(() => window.copied);
  const es = await p.evaluate(() => window.copied); assert(/^INGENIERÍA DE MENÚ/i.test(es) && !/ sold|food cost|Keep it as/i.test(es), es);
  assert(p.errors.length === 0, p.errors.join("; "));
});

// The optional account against the local API (node server/dev.mjs on 8787, sign-in with dev tokens).
const API = "http://localhost:8787", RUN = Date.now().toString(36);
async function signIn(p, who, name) {
  const j = await p.evaluate(async ([api, c]) => (await fetch(api + "/auth/google", { method: "POST", body: JSON.stringify({ credential: c }) })).json(), [API, `dev:${who}${RUN}:${who}${RUN}@example.com:${name}`]);
  await p.evaluate((j) => localStorage.setItem("cs-account", JSON.stringify({ token: j.token, user: j.user, kitchens: [], syncAt: 0, auto: true, stats: true, team: true, asked: true })), j);
  return j;
}
await test("iPhone app: Sign in with Apple first, then Google; closing the sheet is quiet; the account can be deleted", async () => {
  const p = await page(); await p.addInitScript((run) => {
    window.closeSheet = true;
    window.ChefsheetApp = { platform: "ios", ready() {}, appleSignIn: async () => { if (window.closeSheet) throw Object.assign(new Error("canceled"), { code: "canceled" }); return { identityToken: "dev:ap" + run + ":ap@example.com:x", authorizationCode: "c", name: "Ana Petrova" }; },
      googleSignInIOS: async (id) => ({ idToken: "dev:gi" + run + ":gi@example.com:" + id }) };
    document.addEventListener("readystatechange", () => document.documentElement.classList.add("ios-app"), { once: true });
  }, RUN);
  await p.goto(BASE + "#account"); await ready(p); await p.waitForSelector(".gbtn.apple"); assert((await p.locator(".g .gbtn").allInnerTexts()).join("|") === "Sign in with Apple|Sign in with Google", "buttons");
  if (SHOTS) for (const th of ["light", "dark"]) { await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, th); await p.screenshot({ path: SHOTS + "/ios-signin-" + th + ".png" }); }
  await p.click(".gbtn.apple"); await p.waitForTimeout(300); assert(await p.locator("text=Something went wrong").count() === 0, "closing the sheet shows an error"); assert(await p.locator(".gbtn.apple").isEnabled(), "the button is stuck");
  await p.evaluate(() => { window.closeSheet = false; }); await p.click(".gbtn.apple"); await p.waitForSelector(".who:has-text('Ana Petrova')");
  await p.click("button:has-text('Delete account')"); await p.click("button:has-text('Tap again')"); await p.waitForSelector(".gbtn:has-text('Sign in with Google')");
  await p.click(".gbtn:has-text('Sign in with Google')"); await p.waitForSelector(".who:has-text('dev-ios')"); assert(p.errors.length === 0, p.errors.join("; "));
});
await test("account: optional, cloud copy, kitchen with code, live prep board with roles", async () => {
  const p = await page(); await p.goto(BASE + "#settings-account"); await ready(p); await p.waitForSelector("text=Send anonymous usage counts");
  await p.click("a:has-text('Sign in')"); await p.waitForSelector("text=Sign in to keep your kitchen in the cloud");
  await signIn(p, "chef", "Plamen"); await p.reload(); await p.waitForSelector(".who:has-text('Plamen')");
  await p.click("button:has-text('Save now')"); await p.waitForSelector("text=Last synced");
  await p.fill("input[placeholder='e.g. Hotel main kitchen']", "Main kitchen"); await p.click("button:has-text('Create')");
  await p.waitForSelector("h1:has-text('Main kitchen')"); const code = (await p.locator(".code b").innerText()).trim(); assert(/^[A-Z0-9]{6}$/.test(code), "code " + code);
  const kid = p.url().split("#team-")[1];
  if (SHOTS) await p.screenshot({ path: SHOTS + "/team.png", fullPage: true });
  const c = await page(); await c.goto(BASE + "#account"); await ready(c); await signIn(c, "cook", "Ivan"); await c.reload();
  await c.fill("input[placeholder='6 letters']", code.toLowerCase()); await c.click("button:has-text('Join')"); await c.waitForSelector("h1:has-text('Main kitchen')");
  assert(await c.locator(".code").count() === 0, "cook sees the code");
  await p.goto(BASE + "#board-" + kid); await p.waitForSelector("text=No tasks yet");
  await p.fill("input[placeholder='e.g. Beef stock 20 L']", "Peel onions"); await p.fill("input[placeholder='e.g. 5 kg']", "5 kg"); await p.click("button:has-text('Add task')");
  await p.waitForSelector(".tl li:has-text('Peel onions')");
  await c.goto(BASE + "#board-" + kid); await c.waitForSelector(".tl li:has-text('Peel onions')");
  assert(await c.locator("button:has-text('Add task')").count() === 0, "cook can add");
  await c.click(".tl .ck"); await c.waitForSelector(".tl li.done");
  await p.waitForSelector(".tl li.done:has-text('done by Ivan')", { timeout: 12000 });
  if (SHOTS) await p.screenshot({ path: SHOTS + "/board.png", fullPage: true });
  await p.goto(BASE + "#kitchen"); await p.waitForSelector("a.hz:has-text('Kitchen mode · Main kitchen')");
  // house cards: share with a note, the cook reads it, a change makes v2 and asks again
  await p.evaluate((rid) => localStorage.setItem("bb-mine", JSON.stringify([{ id: rid, name: "House jus " + rid, N: 10, algs: [], ing: [["Veal stock", 2000], ["Shallot", 100]], steps: ["Reduce by half"], updatedAt: 1 }])), "H" + RUN);
  await p.goto(BASE + "#team-" + kid); await p.reload(); await p.waitForSelector("h1:has-text('Main kitchen')"); await p.waitForSelector(".tl, .emp");
  await p.click(".secs button:has-text('House cards')"); await p.selectOption(".st select", "H" + RUN); await p.click(".st button:has-text('Share')");
  await p.waitForSelector(`.ms li:has-text('House jus H${RUN}') small:has-text('v1')`);
  await c.goto(BASE + "#team-" + kid); await c.reload(); await c.waitForSelector(`.ms li:has-text('House jus H${RUN}') .new`);
  await c.click(`.ms li:has-text('House jus H${RUN}') button:has-text('Read')`); await c.waitForSelector(`h1:has-text('House jus H${RUN}')`);
  await p.reload(); await p.click(".secs button:has-text('House cards')"); await p.waitForSelector(".rd:has-text('Ivan')");
  await p.evaluate((_rid) => { const m = JSON.parse(localStorage.getItem("bb-mine")); m[0].ing[1][1] = 80; localStorage.setItem("bb-mine", JSON.stringify(m)); }, "H" + RUN);
  await p.reload(); await p.click(".secs button:has-text('House cards')"); await p.selectOption(".st select", "H" + RUN); await p.fill("input[placeholder='e.g. less salt, new plating']", "less shallot"); await p.click(".st button:has-text('Share')");
  await p.waitForSelector(`.ms li small:has-text('v2 · less shallot')`);
  await c.goto(BASE + "#team-" + kid); await c.waitForSelector(`.ms li:has-text('House jus H${RUN}') .new`);
  assert(p.errors.length === 0 && c.errors.length === 0, p.errors.concat(c.errors).join("; "));
});
await test("chef page: off until public, own cards and the link; the link is unique", async () => {
  const mine = [{ id: "P" + RUN, name: "Brown butter jus " + RUN, N: 8, algs: [7], ing: [["Veal jus", 800], ["Butter", 60]], steps: ["Brown the butter", "Whisk into the jus"], updatedAt: 1 }];
  const lp = { done: {}, quiz: {}, name: "", miss: {}, streak: { last: "", n: 0 }, tasks: {}, prac: { "standard-cuts": { c: [0, 1, 2, 3, 4], by: "Chef Ivan", at: 1765000000000 } } };
  const p = await page(); await p.addInitScript(([m, l]) => { localStorage.setItem("bb-mine", m); localStorage.setItem("bb-learn", l); }, [JSON.stringify(mine), JSON.stringify(lp)]);
  await p.goto(BASE + "#account"); await ready(p); await signIn(p, "page" + RUN, "Ana Costa"); await p.reload();
  await p.click("a:has-text('Your chef page')"); await p.waitForSelector("h1:has-text('Your chef page')"); await p.waitForSelector("input[aria-label='Link']");
  const slug = "ana-costa-" + RUN; await p.fill("input[aria-label='Link']", slug);
  await p.fill("input[placeholder^='e.g. Sous-chef']", "Sous-chef · banquets");
  await p.click(`.ml label:has-text('Brown butter jus ${RUN}')`); await p.click("button:has-text('Make it public')");
  await p.waitForSelector(".live .url"); const html = await (await fetch(API + "/chef/" + slug)).text();
  assert(/Ana Costa/.test(html) && html.includes("Brown butter jus " + RUN) && /Sous-chef · banquets/.test(html) && /Make your own chef page/.test(html) && /Accepted by Chef Ivan/.test(html), "public page content");
  const q = await page(); await q.goto(BASE + "#account"); await ready(q); await signIn(q, "page2" + RUN, "Ana Other"); await q.reload();
  await q.goto(BASE + "#chefpage"); await q.waitForSelector("input[aria-label='Link']"); await q.fill("input[aria-label='Link']", slug); await q.click("button:has-text('Make it public')");
  await q.waitForSelector("text=This link is taken");
  await p.click("button:has-text('Hide the page')"); await p.waitForTimeout(400);
  assert((await fetch(API + "/chef/" + slug)).status === 404, "hidden page still public");
  assert(p.errors.length === 0 && q.errors.length === 0, p.errors.concat(q.errors).join("; "));
});
await test("teacher mode: class with a code, modules to do, the teacher sees each student's progress", async () => {
  const t = await page(); await t.goto(BASE + "#account"); await ready(t); await signIn(t, "teach", "Chef Teacher"); await t.reload();
  await t.goto(BASE + "#learn"); await t.click("button:has-text('Classes: join with a code')"); await t.fill("input[placeholder^='e.g. Culinary school']", "Group 2B"); await t.click("button:has-text('Create')");
  await t.waitForSelector("h1:has-text('Group 2B')"); const code = (await t.locator(".code b").innerText()).trim(); const cid = t.url().split("#class-")[1];
  await t.click("button:has-text('Change')"); await t.click(".ml label:has-text('Start Here')"); await t.fill("input[aria-label='Due date for Start Here']", "2030-01-31"); await t.click("button:has-text('Save')");
  await t.waitForSelector(".ml li:has-text('Due 2030-01-31')");
  const s = await page({ init: () => localStorage.setItem("bb-learn", JSON.stringify({ done: { "first-month": 1 }, quiz: { m1: { best: 90, pass: true, at: 1 } }, name: "", miss: {}, streak: { last: "", n: 0 }, tasks: {} })) });
  await s.goto(BASE + "#account"); await ready(s); await signIn(s, "stud", "Lena Student"); await s.reload();
  await s.goto(BASE + "#learn"); await s.click("button:has-text('Classes: join with a code')"); await s.fill("input[placeholder='6 letters']", code); await s.click(".cls button:has-text('Join')");
  await s.waitForSelector("h1:has-text('Group 2B')"); await s.waitForSelector(".ml li:has-text('Start Here')"); await s.waitForTimeout(800);
  await t.goto(BASE + "#class-" + cid); await t.reload(); await t.waitForSelector(".pt td:has-text('Lena Student')");
  const row = await t.locator(".pt tbody tr").first().innerText(); assert(/1\/7 · 90% ✓/.test(row), "progress row: " + row.replace(/\s+/g, " "));
  assert(t.errors.length === 0 && s.errors.length === 0, t.errors.concat(s.errors).join("; "));
});
await test("classes: single lessons, a class exam, a second teacher, a student without Google, where the class goes wrong", async () => {
  const t = await page(); await t.goto(BASE + "#account"); await ready(t); await signIn(t, "teach3", "Chef Marta"); await t.reload();
  await t.goto(BASE + "#learn"); await t.click("button:has-text('Classes: join with a code')"); await t.fill("input[placeholder^='e.g. Culinary school']", "Group 3A"); await t.click("button:has-text('Create')");
  await t.waitForSelector("h1:has-text('Group 3A')"); const code = (await t.locator(".code b").first().innerText()).trim(); const cid = t.url().split("#class-")[1];
  // one lesson and its station practice, not the whole module
  await t.click("button:has-text('Change')"); await t.click("button[aria-label='Single lessons of Sauces, Emulsions & Stocks']");
  await t.check("input[aria-label='Lesson Roux, mirepoix & thickening']"); await t.check("input[aria-label='Practice Roux, mirepoix & thickening']"); await t.click("button:has-text('Save')");
  await t.waitForSelector(".ml li:has-text('Lesson: Roux')"); await t.waitForSelector(".ml li:has-text('Station practice: Roux')");
  // a class exam on the module of those lessons, 10 questions, 10 minutes
  await t.click("button:has-text('New exam')"); await t.fill("input[placeholder^='e.g. Sauces']", "Sauce check");
  assert(await t.locator(".chip.on").count() === 1, "exam modules preset from what the class does");
  await t.selectOption("select:near(:text('Questions'))", "10"); await t.selectOption("select:near(:text('Minutes'))", "10");
  await t.click("button:has-text('Give the exam')"); await t.waitForSelector(".ml li:has-text('Sauce check')");
  // a second teacher joins with the teacher code
  await t.click("button:has-text('Invite a second teacher')"); await t.waitForSelector(".code b >> nth=1"); const tcode = (await t.locator(".code b").nth(1).innerText()).trim();
  const t2 = await page(); await t2.goto(BASE + "#account"); await ready(t2); await signIn(t2, "teach4", "Chef Ola"); await t2.reload();
  await t2.goto(BASE + "#learn"); await t2.click("button:has-text('Classes: join with a code')"); await t2.fill("input[placeholder='6 letters']", tcode); await t2.click(".cls button:has-text('Join')");
  await t2.waitForSelector("text=Class · you teach"); await t2.waitForSelector(".ml li:has-text('Chef Marta')"); assert(await t2.locator("button:has-text('Delete class')").count() === 0, "second teacher can delete");
  // a student joins with the code and a name only, and takes the exam
  const s = await page(); await s.goto(BASE + "#learn"); await ready(s); await s.click("button:has-text('Classes: join with a code')");
  await s.fill("input[placeholder='6 letters']", code); await s.fill("input[placeholder='First and last name']", "Mia Guest"); await s.click(".cls button:has-text('Join')");
  await s.waitForSelector("h1:has-text('Group 3A')"); await s.waitForSelector(".ml li:has-text('Lesson: Roux')");
  await s.click(".ml a:has-text('Class exam: Sauce check')"); await s.click("button:has-text('Start the exam')"); await s.waitForSelector(".tm b");
  const n = await s.locator(".nums button").count(); assert(n === 10, "exam has 10 questions, got " + n);
  for (let i = 0; i < n; i++) { await s.locator(".nums button").nth(i).click(); await s.locator(".one .opts button").first().click(); }
  assert(await s.locator(".nums .an").count() === n, "an answered number is not marked"); assert(!(await s.locator(".right, .wrong").count()), "the exam shows the marks before the end");
  await s.click("button:has-text('Finish the exam')"); await s.waitForSelector(".res"); await s.waitForTimeout(1000);
  await s.reload(); await s.waitForSelector(".res"); assert(await s.locator("button:has-text('Start the exam')").count() === 0, "one attempt only");
  // the teacher sees the student, the score and the questions the class got wrong
  await t.reload(); await t.waitForSelector(".pt td:has-text('Mia Guest')"); const row = await t.locator(".pt tbody tr").first().innerText();
  assert(/\d+%/.test(row), "exam score in the row: " + row.replace(/\s+/g, " ")); await t.waitForSelector(".wk li");
  if (process.env.SHOT) { await t.setViewportSize({ width: 420, height: 2600 }); await t.screenshot({ path: "/tmp/cls-t.png", fullPage: true }); await s.screenshot({ path: "/tmp/cls-s.png", fullPage: true }); }
  // leaving removes the student account made with the code
  await s.goto(BASE + "#class-" + cid); await s.click("button:has-text('Leave this class')"); await s.click("button:has-text('Tap again to leave')");
  await s.waitForTimeout(600); assert(!(await s.evaluate(() => JSON.parse(localStorage.getItem("cs-account") || "{}").token)), "student account still on the phone");
  assert(t.errors.length === 0 && t2.errors.length === 0 && s.errors.length === 0, t.errors.concat(t2.errors, s.errors).join("; "));
  for (const x of [t, t2, s]) await x.context().close();
});
await test("printables: lesson handout, worksheet, wall chart and a paper test with an answer key", async () => {
  const p = await page(); const got = [];
  for (const [h, btn] of [["#l-hollandaise", "Handout"], ["#l-core-temps", "Worksheet"], ["#l-core-temps", "Wall chart"], ["#m-m6", "Paper test"]]) {
    await p.goto(BASE + h); await ready(p); await p.waitForSelector(`button:has-text('${btn}')`);
    const [d] = await Promise.all([p.waitForEvent("download", { timeout: 30000 }), p.click(`button:has-text('${btn}')`)]);
    const f = d.suggestedFilename(), b = await (await import("node:fs/promises")).readFile(await d.path()); got.push(f);
    assert(b.subarray(0, 5).toString() === "%PDF-" && b.length > 20000, f + " is not a PDF with content (" + b.length + " bytes)");
  }
  assert(got.join() === "Hollandaise_and_bearnaise_step_by_step_handout.pdf,Safety_core_temperatures_worksheet.pdf,Safety_core_temperatures_wall_chart.pdf,Paper_test_Module_10.pdf", got.join());
  assert(p.errors.length === 0, p.errors.join("; ")); await p.context().close();
});
await test("lesson text loads per module: one file for the module, the next module's file only when its lesson opens", async () => {
  const p = await page(); const got = []; p.on("request", (r) => { const m = r.url().match(/lessons\/(m\d+)\.json/); if (m) got.push(m[1]); });
  await p.goto(BASE + "#m-m5"); await ready(p); await p.waitForSelector("text=Mussels, clams, oysters and scallops");
  assert(!got.length, "no lesson text before a lesson opens: " + got);
  await p.click("a:has-text('Mussels, clams, oysters and scallops')"); await p.waitForSelector(".pts li:has-text('health-mark')");
  await p.goto(BASE + "#l-spices"); await p.waitForSelector("h1:has-text('Buying, toasting and blooming spices')"); await p.waitForSelector(".pts li");
  assert(got.join() === "m5,m26", "files " + got.join());
  assert(p.errors.length === 0, p.errors.join("; ")); await p.context().close();
});
await test("syllabus map: City & Guilds, Commis chef and CAP units link to the modules that teach them", async () => {
  const p = await page(); await p.goto(BASE + "#learn"); await ready(p); await p.click("a:has-text('Syllabus map')");
  await p.waitForSelector("h2:has-text('7100-12')"); assert(await p.locator(".ul li").count() === 15, "15 units in C&G level 2");
  await p.click("button:has-text('CAP')"); await p.waitForSelector("h2:has-text('CAP Cuisine')");
  await p.click(".ul li >> nth=0 >> .ms a >> nth=0"); await p.waitForSelector("text=Food Safety & Allergens");
  assert(p.errors.length === 0, p.errors.join("; ")); await p.context().close();
});
await test("community recipes and the leaderboard are gone: old links land on Recipes and Learn", async () => {
  const p = await page(); await p.goto(BASE + "#community"); await ready(p); await p.waitForSelector("text=Cuisines");
  await p.goto(BASE + "#leaders"); await p.waitForSelector("text=Start Here");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("tech card by link: send, open in another browser, save", async () => {
  const mine = [{ id: "L" + RUN, name: "Beurre blanc " + RUN, N: 4, algs: [7], ing: [["Butter", 250], ["Shallot", 40]], steps: ["Reduce", "Mount"], updatedAt: 1 }];
  const p = await page({ init: () => { navigator.share = undefined; } }); await p.addInitScript((m) => localStorage.setItem("bb-mine", m), JSON.stringify(mine));
  await p.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await p.goto(BASE + "#r-L" + RUN); await ready(p); await p.click("button[aria-label='More']"); await p.click("button:has-text('Send by link')");
  await p.waitForTimeout(800); const txt = await p.evaluate(() => navigator.clipboard.readText()); const id = (txt.match(/\/s\/([a-z0-9]+)/) || [])[1]; assert(id, "link " + txt);
  const g = await page(); await g.goto(BASE + "#shared-" + id); await ready(g); await g.waitForSelector("text=Sent to you by link"); await g.waitForSelector(".ing li:has-text('Butter')");
  await g.click("button:has-text('Save to my recipes')"); await g.waitForSelector(`h1:has-text('Beurre blanc ${RUN}')`);
  assert(p.errors.length === 0 && g.errors.length === 0, p.errors.concat(g.errors).join("; "));
});
await test("report a mistake in a recipe; the admin sees it and closes it", async () => {
  const p = await page(); await p.goto(BASE + "#recipes"); await ready(p); await p.fill("input[aria-label='Search recipes']", "salmon"); await p.locator("a.row").first().click(); await p.waitForSelector("article h1");
  const name = (await p.locator("article h1").first().innerText()).trim();
  await p.click("button:has-text('Report a mistake')"); await p.click(".rfx button:has-text('Method')"); await p.fill(".rfx textarea", "Step 3 says 300 °C " + RUN); await p.click(".rfx button:has-text('Send')");
  await p.waitForSelector("text=your report was sent");
  const a = await page(); await a.goto(BASE + "#account"); await ready(a);
  const j = await a.evaluate(async (api) => (await fetch(api + "/auth/google", { method: "POST", body: JSON.stringify({ credential: "dev:9:admin@example.com:Admin" }) })).json(), API);
  await a.evaluate((j) => localStorage.setItem("cs-account", JSON.stringify({ token: j.token, user: j.user, kitchens: [], syncAt: 0, auto: false, admin: true })), j);
  await a.goto(BASE + "#admin"); await a.reload(); await a.waitForSelector(`.it:has-text('${RUN}')`);
  assert(await a.locator(`.it:has-text('${RUN}') small:has-text('Method')`).count() === 1, "kind");
  if (SHOTS) await a.screenshot({ path: SHOTS + "/admin.png", fullPage: true });
  await a.locator(`.it:has-text('${RUN}') button:has-text('Fixed')`).click(); await a.waitForSelector(`.it:has-text('${RUN}')`, { state: "detached" });
  assert(name && p.errors.length === 0 && a.errors.length === 0, p.errors.concat(a.errors).join("; "));
});
await test("sync between devices: favourites from the phone appear on the tablet, the tablet's newer note stays", async () => {
  const ph = await page(); await ph.goto(BASE + "#account"); await ready(ph); const acct = await signIn(ph, "sync", "Sam");
  const tb = await page({ vp: { width: 900, height: 1200 } }); await tb.goto(BASE + "#account"); await ready(tb);
  await tb.evaluate((j) => localStorage.setItem("cs-account", JSON.stringify({ token: j.token, user: j.user, kitchens: [], syncAt: 0, auto: true })), acct);
  await tb.evaluate(() => { localStorage.setItem("bb-notes", JSON.stringify({ x: "tablet note" })); localStorage.setItem("cs-mt", JSON.stringify({ "bb-notes": Date.now() + 60000 })); });
  await ph.goto(BASE + "#recipes"); await ph.reload(); await ready(ph); await ph.fill("input[aria-label='Search recipes']", "salmon"); await ph.locator("a.row").first().click(); await ph.waitForSelector("article h1");
  const rid = ph.url().split("#r-")[1].split("?")[0];
  await ph.click("button[aria-label='Favourite']"); await ph.evaluate(() => localStorage.setItem("bb-notes", JSON.stringify({ x: "phone note" })));
  await ph.goto(BASE + "#account"); await ph.click("button:has-text('Save now')"); await ph.waitForSelector("text=Saved to the cloud");
  await tb.reload(); await ready(tb);
  const st = await tb.evaluate(() => [JSON.parse(localStorage.getItem("bb-favs") || "[]"), JSON.parse(localStorage.getItem("bb-notes") || "{}")]);
  assert(st[0].includes(rid), "fav synced " + JSON.stringify(st[0])); assert(st[1].x === "tablet note", "newer note kept " + JSON.stringify(st[1]));
  await tb.goto(BASE + "#recipes-fav"); await tb.waitForSelector(`a[href^='#r-${rid}']`);
  assert(ph.errors.length === 0 && tb.errors.length === 0, ph.errors.concat(tb.errors).join("; "));
});
await test("overnight: the prep board and the temperature log left open turn to the new day", async () => {
  const p = await page(), night = async (d) => { await p.clock.setSystemTime(new Date(d)); await p.evaluate(() => dispatchEvent(new Event("focus"))); };
  await p.clock.install({ time: new Date("2026-12-26T22:00:00") }); await p.clock.resume();
  const asked = []; let slow = null;
  await p.route(API + "/**", async (r) => {
    const json = (j) => r.fulfill({ json: j, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" } });
    if (r.request().method() === "OPTIONS") return json({});
    const u = new URL(r.request().url()), day = u.searchParams.get("day");
    if (u.pathname === "/me") return json({ user: { id: "u", name: "Ana", email: "" }, kitchens: [{ id: "k1", name: "Main", role: "owner" }], sync: null });
    if (!day) return json(u.pathname.endsWith("/order") ? { order: null } : { kitchen: { id: "k1", name: "Main", rev: 7 }, role: "owner", members: [] });
    asked.push(day); if (slow === day) await new Promise((ok) => setTimeout(ok, 900));
    return json(u.searchParams.get("rev") === "7" ? { rev: 7, same: true } : { rev: 7, day, tasks: [{ id: day, text: "Jobs of " + day, qty: "", who: "", done: 0, by: "", at: 1, pos: 1 }] });
  });
  await p.goto(BASE + "#about"); await ready(p);
  await p.evaluate(() => { localStorage.setItem("cs-account", JSON.stringify({ token: "t", user: { id: "u", name: "Ana", email: "" }, kitchens: [{ id: "k1", name: "Main", role: "owner" }], syncAt: 1, auto: false }));
    localStorage.setItem("bb-haccp", JSON.stringify({ on: true, units: [{ id: "f1", name: "Fridge 1", kind: "fridge" }], temps: [{ id: "a", u: "f1", t: 3, at: Date.now() - 36e5 }], cool: [], recv: [] })); });
  await p.reload(); await p.goto(BASE + "#board-k1"); await p.waitForSelector("text=Jobs of 2026-12-26", { timeout: 6000 }).catch(async () => { throw new Error((await p.locator("main").innerText()) + asked + p.errors); });
  await night("2026-12-27T07:00:00"); await p.waitForSelector("text=Jobs of 2026-12-27");
  slow = "2026-12-28"; await p.click("button:has-text('Tomorrow')"); await p.waitForTimeout(150); await p.click(".bar button:has-text('Today')"); await p.waitForTimeout(1300);
  assert(await p.locator("text=Jobs of 2026-12-27").count() === 1, "a late answer for tomorrow landed under Today");
  await p.goto(BASE + "#haccp"); await p.waitForSelector("text=Fridge 1"); const was = await p.locator("main").innerText(); assert(!/Today 21:00/.test(was), "yesterday's check is called today's");
  await p.evaluate(() => { const h = JSON.parse(localStorage.getItem("bb-haccp")); h.temps.unshift({ id: "b", u: "f1", t: 4, at: Date.now() }); localStorage.setItem("bb-haccp", JSON.stringify(h)); }); await p.reload(); await p.waitForSelector("text=Today 07:00");
  await p.clock.setSystemTime(new Date("2026-12-28T07:00:00")); await p.clock.runFor(31e3); await p.waitForFunction(() => !/Today 07:0/.test(document.querySelector("main").innerText), null, { timeout: 5000 });
  assert(!p.errors.length, p.errors.join());
});
await test("kitchen order: the chef shares the order, the cook sees it on the board and can take it", async () => {
  const { p: ch } = await withOrder(); await signIn(ch, "ordc", "Olga"); const tok = JSON.parse(await ch.evaluate(() => localStorage.getItem("cs-account"))).token;
  const k = await ch.evaluate(async ([api, t]) => (await (await fetch(api + "/kitchens", { method: "POST", headers: { Authorization: "Bearer " + t }, body: JSON.stringify({ name: "Order kitchen" }) })).json()).kitchen, [API, tok]);
  await ch.goto(BASE + "#board-" + k.id); await ch.reload(); await ch.click("button:has-text('Share my current order')"); await ch.waitForSelector(".ol li");
  const n = await ch.locator(".ol li").count();
  const ck = await page(); await ck.goto(BASE + "#account"); await ready(ck); await signIn(ck, "ordk", "Pavel"); const t2 = JSON.parse(await ck.evaluate(() => localStorage.getItem("cs-account"))).token;
  await ck.evaluate(async ([api, t, code]) => fetch(api + "/kitchens/join", { method: "POST", headers: { Authorization: "Bearer " + t }, body: JSON.stringify({ code }) }), [API, t2, k.code]);
  await ck.goto(BASE + "#board-" + k.id); await ck.reload(); await ck.waitForSelector(".so:has-text('from Olga')"); assert(await ck.locator(".ol li").count() === n, "same dishes");
  assert(await ck.locator("button:has-text('Share my current order')").count() === 0, "cook can share");
  if (SHOTS) await ck.screenshot({ path: SHOTS + "/board-order.png", fullPage: true });
  await ck.click("button:has-text('Use as my order')"); await ck.waitForSelector("h1:has-text('Kitchen')");
  const lines = await ck.evaluate(() => JSON.parse(localStorage.getItem("bb-order")).lines.length); assert(lines === n, "order taken " + lines);
  assert(ch.errors.length === 0 && ck.errors.length === 0, ch.errors.concat(ck.errors).join("; "));
});
await test("own cards: import from pasted Excel rows and from an .xlsx file, allergens guessed, into My recipes", async () => {
  const p = await page(); await p.goto(BASE + "#import"); await ready(p);
  const rows = ["Dish\tPortions\tIngredient\tQty\tUnit\tMethod", "Garlic butter\t20\tButter, unsalted\t1\tkg\tSoften the butter.", "\t\tGarlic\t60\tg\tBeat in the garlic and parsley.", "\t\tParsley\t40\tg\t",
    "Fish cakes\t10\tCod fillet\t1,2\tkg\tPoach the cod.", "\t\tEggs\t3\tpcs\tMix, shape, chill 1 h."].join("\n");
  await p.fill("textarea[aria-label='Pasted rows']", rows); await p.click("button:has-text('Read the rows')"); await p.waitForSelector(".dr");
  assert(await p.locator(".dr").count() === 2, "two recipes");
  const t = await p.locator(".dl").innerText();
  assert(/Milk/.test(t) && /Fish/.test(t) && /Eggs/.test(t), "allergens guessed: " + t.replace(/\n/g, " "));
  assert(/1 amount not in grams/.test(t), "pcs flagged");
  await p.click("button:has-text('Import 2')"); await p.waitForSelector("a.row:has-text('Garlic butter')");
  const m = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-mine")));
  const gb = m.find((x) => x.name === "Garlic butter"); assert(gb && gb.N === 20 && gb.ing[0][1] === 1000 && gb.steps.length === 2, JSON.stringify(gb));
  assert(m.find((x) => x.name === "Fish cakes").ing[0][1] === 1200, "1,2 kg");
  // .xlsx: shared strings and numbers; pine nuts are not one of the EU tree nuts
  const { zipSync, strToU8 } = createRequire(import.meta.url)("fflate");
  const ss = ["Recipe", "Portions", "Ingredient", "Quantity", "Unit", "Pesto", "Basil", "g", "Pine nuts", "Parmesan"];
  const sst = '<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + ss.map((x) => "<si><t>" + x + "</t></si>").join("") + "</sst>";
  const c = (r, v, s) => s ? `<c r="${r}" t="s"><v>${v}</v></c>` : `<c r="${r}"><v>${v}</v></c>`;
  const sheet = '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
    + `<row r="1">${c("A1", 0, 1)}${c("B1", 1, 1)}${c("C1", 2, 1)}${c("D1", 3, 1)}${c("E1", 4, 1)}</row>`
    + `<row r="2">${c("A2", 5, 1)}${c("B2", 8)}${c("C2", 6, 1)}${c("D2", 120)}${c("E2", 7, 1)}</row>`
    + `<row r="3">${c("C3", 8, 1)}${c("D3", 50)}${c("E3", 7, 1)}</row><row r="4">${c("C4", 9, 1)}${c("D4", 60)}${c("E4", 7, 1)}</row></sheetData></worksheet>`;
  const xlsx = Buffer.from(zipSync({ "xl/sharedStrings.xml": strToU8(sst), "xl/worksheets/sheet1.xml": strToU8(sheet) }));
  await p.goto(BASE + "#import"); await p.waitForSelector("h1:has-text('Import recipes')");
  await p.setInputFiles("input[aria-label='Spreadsheet file']", { name: "cards.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: xlsx });
  await p.waitForSelector(".dr:has-text('Pesto')"); const x = await p.locator(".dr").innerText();
  assert(/8 portions · 3 ingredients/.test(x) && !/Nuts/.test(x) && /Milk/.test(x), x.replace(/\n/g, " "));
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a recipe from a web page: link in, weights to check, saved with its address; an unreadable page says why", async () => {
  const p = await page(); let asked = [];
  await p.route("**/recipe", async (r) => { if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" } });
    const u = r.request().postDataJSON().url; asked.push(u); const h = { "Access-Control-Allow-Origin": "*" };
    if (/none/.test(u)) return r.fulfill({ status: 404, headers: h, contentType: "application/json", body: '{"error":"no_recipe"}' });
    await r.fulfill({ headers: h, contentType: "application/json", body: JSON.stringify({ name: "Lemon pancakes", y: "4 servings", ing: ["2 cups all-purpose flour", "300 ml milk", "3 eggs", "Maple syrup, to serve"], steps: ["Whisk.", "Fry in butter."], by: "Jo", url: "https://www.example.com/pancakes" }) }); });
  await p.goto(BASE + "#c-__mine"); await ready(p); await p.click("a:has-text('Import recipes')"); await p.waitForSelector("h1:has-text('Import recipes')");
  await p.fill("input[aria-label='Address of the recipe page']", "https://e.example/none"); await p.click("button:has-text('Get the recipe')"); await p.waitForSelector("text=no recipe the app can read");
  await p.fill("input[aria-label='Address of the recipe page']", "example.com/pancakes"); await p.keyboard.press("Enter"); await p.waitForSelector("h2:has-text('Lemon pancakes')");
  const t = (await p.locator(".web").innerText()).replace(/\s+/g, " "); assert(/2 cups all-purpose flour/.test(t) && /300 g/.test(t) && /Maple syrup/.test(t) && /Gluten/.test(t) && /Milk/.test(t), t); await noHScroll(p);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/import-link.png", fullPage: true });
  await p.click("button:has-text('Save to My recipes')"); await p.waitForSelector("h1:has-text('Lemon pancakes')");
  assert(await p.locator("a[href='https://www.example.com/pancakes']").count() === 1, "no source on the card");
  let m = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-mine"))[0]); assert(m.N === 4 && m.ing[1][1] === 300 && m.src === "https://www.example.com/pancakes" && !("lines" in m), JSON.stringify(m));
  await p.goto(BASE + "#edit-" + m.id); await p.fill("#ed-name", "Our pancakes"); await p.click("button:has-text('Save')"); await p.waitForSelector("h1:has-text('Our pancakes')");
  m = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-mine"))[0]); assert(m.src === "https://www.example.com/pancakes", "editing loses the source");
  // shared from the phone's browser
  const n = asked.length; await p.goto(BASE + "#import?url=" + encodeURIComponent("https://www.example.com/pancakes")); await p.waitForSelector("h2:has-text('Lemon pancakes')"); assert(asked.length === n + 1, "asked " + (asked.length - n) + " times");
  // a second page shared while the import screen is still open
  await p.evaluate(() => { location.hash = "#import?url=" + encodeURIComponent("https://www.example.com/other") + "&t=2"; }); await p.waitForFunction(() => document.querySelector("input[aria-label='Address of the recipe page']").value.endsWith("/other"), null, { timeout: 4000 }); assert(asked.at(-1).endsWith("/other"), "the second shared page is not read");
  assert(p.errors.filter((e) => !/404/.test(e)).length === 0, p.errors.join("; "));
});

await test("reminders in the Android app: planned on the phone for the next days", async () => {
  const p = await page({ init: () => { window.__rem = []; window.ChefsheetApp = { setReminder: (id, at, t, _b) => window.__rem.push([id, at, t]), cancelReminder: () => {} }; } });
  await p.goto(BASE + "#settings-reminders"); await ready(p); await p.waitForSelector("#reminders");
  await p.check("#reminders .sw input"); await p.waitForSelector("text=Prep plan days");
  let r = await p.evaluate(() => window.__rem);
  assert(r.filter((x) => x[0].startsWith("card-")).length === 0, "card of the day without learning games " + r.length);
  // learning games on: the card of the day comes back
  await p.goto(BASE + "#settings-sections"); await p.check("label.sw:has-text('Learning games') input");
  await p.goto(BASE + "#settings-reminders"); await p.waitForSelector("text=Card of the day"); await p.waitForTimeout(500);
  r = await p.evaluate(() => window.__rem);
  assert(r.filter((x) => x[0].startsWith("card-")).length >= 6, "card reminders " + r.length);
  assert(r.every((x) => x[1] > Date.now()), "future only");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("the week after: a cooked week is kept, dishes get an answer, the same week goes on the next Sunday", async () => {
  const d = new Date(); d.setDate(d.getDate() - 8); const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const week = { start, people: 3, set: "comfort", done: [], items: [{ id: "7d679b2b", days: [2, 4], s: 1 }, { id: "9a18fab8", days: [3, 5], s: 1 }, { id: "0de43491", days: [1, 2], s: 1, l: [2] }] };
  const p = await page({ init: (w) => { if (!localStorage.getItem("bb-week")) { localStorage.setItem("bb-role", '"home"'); localStorage.setItem("bb-week", JSON.stringify(w)); } }, arg: week });
  await p.goto(BASE + "#week"); await ready(p); await p.click(".lr:has-text('Beef goulash') button:text-is('Yes')");
  assert((await p.evaluate(() => JSON.parse(localStorage.getItem("bb-diary")))).some((e) => e.k === "7d679b2b" && e.m === 1 && e.d), "no answer");
  await p.click("text=Cook this week again"); await p.waitForSelector(".ov", { state: "detached" });
  const r = await p.evaluate(() => [JSON.parse(localStorage.getItem("bb-week")), JSON.parse(localStorage.getItem("bb-weeks"))]);
  assert(r[0].start > start && r[0].people === 3 && r[0].items.length === 3 && r[1].length === 1 && r[1][0].start === start, JSON.stringify(r));
  await p.goto(BASE + "#sets"); await p.waitForSelector(".pw li"); await p.waitForSelector("a[href='#set-comfort'] .wa"); await noHScroll(p);
  await p.click(".pw button:has-text('Cook again')"); await p.click(".pw button:has-text('Replace the week')"); await p.waitForSelector("h1:has-text('My week')");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("the Saturday after: the week is over at once, a dish added now goes into the next week", async () => {
  const d = new Date(); d.setDate(d.getDate() - 6); const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const week = { start, people: 2, set: "comfort", done: [], items: [{ id: "7d679b2b", days: [2, 4], s: 1 }, { id: "9a18fab8", days: [3, 5], s: 1 }, { id: "0de43491", days: [1, 2], s: 1, l: [2] }] };
  const p = await page({ init: (w) => { if (!localStorage.getItem("bb-week")) { localStorage.setItem("bb-role", '"home"'); localStorage.setItem("bb-week", JSON.stringify(w)); } }, arg: week });
  await p.goto(BASE + "#week"); await ready(p); await p.waitForSelector(".ov:has-text('This week is over')"); assert(await p.locator("text=Boxes to label").count() === 0, "labels of a week that is over");
  // the next step is the set of the coming week, on both screens
  const nx = await p.getAttribute(".ov .btn.pri", "href"); assert(/^#set-/.test(nx), "no next set: " + nx); await p.goto(BASE + "#today"); await p.waitForSelector(".tk:has-text('This week is over')"); assert(await p.getAttribute(".tk .btn.pri", "href") === nx, "another next set on Home");
  await p.goto(BASE + "#dinners"); await p.locator("button[aria-label*='Beef goulash']").first().click();
  const r = await p.evaluate(() => [JSON.parse(localStorage.getItem("bb-week")), JSON.parse(localStorage.getItem("bb-weeks"))]);
  assert(r[0].start > start && r[0].items.length === 1 && r[0].items[0].id === "7d679b2b" && r[1][0].items.length === 3, JSON.stringify(r)); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a week from library cards: what to buy is counted, a food you do not eat is marked, a new day turns the page", async () => {
  const p = await page({ init: (w) => { if (!localStorage.getItem("bb-week")) { localStorage.setItem("bb-role", '"home"'); localStorage.setItem("bb-week", JSON.stringify(w)); localStorage.setItem("bb-eat", '{"no":"p","al":[]}'); } }, arg: { start: "2026-12-27", people: 2, set: "", done: [], items: [{ id: "59279cc7", days: [1, 2] }, { id: "293e628f", days: [3] }] } });
  await p.clock.install({ time: new Date("2026-12-26T10:00:00") }); await p.clock.resume();
  await p.goto(BASE + "#week"); await ready(p); await p.waitForSelector("text=Buy the food"); await p.click(".seg button:has-text('Dishes')");
  assert(await p.locator(".ln .no").count() === 1 && /You said you do not eat: pork/.test(await p.locator(".ln .no").innerText()), "the pork dish is not marked"); assert(!/pork|bacon|\bham\b/i.test(await p.locator(".nr").last().innerText()), "pork among the ideas"); await noHScroll(p);
  await p.goto(BASE + "#today"); await p.waitForSelector("h1:has-text('Saturday')"); await p.clock.setSystemTime(new Date("2026-12-27T08:00:00")); await p.evaluate(() => dispatchEvent(new Event("focus")));
  await p.waitForSelector("h1:has-text('Sunday')"); assert(/left to buy/.test(await p.locator(".tk").first().innerText()), "nothing to buy: " + await p.locator(".tk").first().innerText());
  await p.goto(BASE + "#r-59279cc7"); await p.waitForSelector(".noeat:has-text('pork')"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("my week reminders: buy, cook and thaw are planned on the phone, and follow the week", async () => {
  const d = new Date(); d.setDate(d.getDate() + 2); const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const week = { start, people: 2, set: "comfort", done: [], items: [{ id: "7d679b2b", days: [2, 4], s: 1 }, { id: "9a18fab8", days: [3, 5], s: 1 }, { id: "0de43491", days: [1, 2], s: 1, l: [2] }] };
  const p = await page({ init: (w) => { window.__rem = {}; window.ChefsheetApp = { setReminder: (id, at, t, b) => { window.__rem[id] = [at, t, b]; }, cancelReminder: (id) => { delete window.__rem[id]; } }; if (!localStorage.getItem("bb-week")) { localStorage.setItem("bb-role", '"home"'); localStorage.setItem("bb-week", JSON.stringify(w)); } }, arg: week });
  await p.goto(BASE + "#week"); await ready(p); await p.click("label.rm input"); await p.waitForSelector("text=Reminders are set");
  const list = () => p.evaluate(() => Object.values(window.__rem).sort((a, b) => a[0] - b[0]).map((x) => x[1] + ": " + x[2]));
  let r = await list();
  assert(/^Buy the food today/.test(r[0]) && /^Cooking day: .*\. \d h\b/.test(r[1]) && r.filter((x) => x.startsWith("Move to the fridge")).length === 3 && r.length === 5, r.join(" | "));
  await p.evaluate(() => { const w = JSON.parse(localStorage.getItem("bb-week")); w.items = w.items.slice(2); localStorage.setItem("bb-week", JSON.stringify(w)); });
  await p.reload(); await ready(p); await p.waitForTimeout(3600); r = await list();
  assert(r.length === 2 && !r.some((x) => x.startsWith("Move")), "after a change " + r.join(" | "));
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("my shift: the prep plan and an open cooling log on Today, with work reminders on the phone", async () => {
  const q = await page(); await q.goto(BASE + "#recipes"); await ready(q);
  await q.fill("input[aria-label='Search recipes']", "beef bourguignon"); await q.waitForSelector("a.row");
  const id = await q.$eval("a.row", (a) => a.getAttribute("href").slice(3));
  const p = await page({ init: (id) => {
    window.__rem = []; window.ChefsheetApp = { setReminder: (rid, at, t) => window.__rem.push([rid, at, t]), cancelReminder: () => {} };
    if (localStorage.getItem("__set")) return; localStorage.setItem("__set", "1");
    const d = new Date(); d.setDate(d.getDate() + 1); const ds = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    localStorage.setItem("bb-order", JSON.stringify({ name: "Gala", date: ds, pax: 60, reserve: 5, sid: null, lines: [{ id, pax: null, mode: "plated", gpg: null, pre: null, k: 1 }] }));
    const h = { on: true, by: "", units: [{ id: "f1", name: "Fridge 1", kind: "fridge" }], temps: [], cool: [{ id: "c1", food: "Veal stock", t0: 80, at: Date.now() - 10 * 60e3, by: "" }], recv: [] };
    localStorage.setItem("bb-haccp", JSON.stringify(h));
    const a = JSON.parse(localStorage.getItem("cs-account") || "{}"); a.rem = { on: true, card: "09:00", haccp: [], packs: false }; localStorage.setItem("cs-account", JSON.stringify(a));
  }, arg: id });
  await p.goto(BASE + "#today"); await ready(p); await p.waitForSelector(".shift .sl.hot");
  assert(/Veal stock/.test(await p.locator(".shift").innerText()), "cooling line");
  await p.waitForSelector(".shift .sh:has-text('The day before')");
  await p.waitForTimeout(3600);
  const r = await p.evaluate(() => window.__rem.map((x) => x[0]));
  assert(r.some((x) => x.startsWith("cool-c1a")), "cooling reminder " + r.join(","));
  assert(r.some((x) => x.startsWith("prep-1") || x.startsWith("prep0")), "prep reminder " + r.join(","));
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a kitchen recipe at home explains its words, on the card and in the step being cooked; kitchens see no notes", async () => {
  const p = await page({ init: () => localStorage.setItem("bb-role", '"home"') }); await p.goto(BASE + "#r-cf087f6d"); await p.waitForSelector(".kw");
  assert(!(await p.locator(".kw dl").isVisible()), "the words are open before a tap"); await p.click(".kw summary");
  assert(/fan oven at the same temperature/.test(await p.locator(".kw dl").innerText()), "no word for the combi oven");
  assert(await p.locator(".qk button:has-text('100')").count() === 0 && await p.locator("text=Mark as checked by the chef").count() === 0, "kitchen buttons at home"); await noHScroll(p);
  await p.goto(BASE + "#cook-cf087f6d?p=4"); await p.waitForSelector(".nx"); for (let i = 0; i < 3; i++) await p.click(".nx");
  await p.waitForSelector(".cook dt:has-text('Combi')");
  const k = await page(); await k.goto(BASE + "#r-cf087f6d"); await k.waitForSelector(".steps"); assert(await k.locator(".kw").count() === 0, "a kitchen gets the notes");
  assert(p.errors.length + k.errors.length === 0, p.errors.concat(k.errors).join("; "));
});

await test("tools for a home cook: cups, oven and steak first, a tin in cm or inches, no kitchen words", async () => {
  const p = await page({ init: () => localStorage.setItem("bb-role", '"home"') }); await p.goto(BASE + "#tools"); await ready(p);
  assert((await p.locator("section h2").first().innerText()) === "For a home kitchen", "home tools are not first");
  assert(await p.locator("a.tile[href='#tool-pans']").count() === 1, "a tool shows twice");
  await p.click("a.tile[href='#tool-pans']"); await p.waitForSelector("h1:has-text('Change the tin size')");
  const body = p.locator(".tool-body"); await body.locator("select").first().waitFor();
  assert(/1\.32/.test(await body.innerText()) && /661/.test(await body.innerText()), "20 to 23 cm is 1.32"); assert(!/GN/.test(await body.innerText()), "gastronorm at home");
  await body.locator("select").nth(1).selectOption({ label: "Square or rectangle, my size" }); await body.locator("input").nth(0).fill("20"); await body.locator("input").nth(1).fill("20");
  assert(/1\.27/.test(await body.innerText()), "a 20 cm square for a 20 cm round tin is 1.27");
  await p.click("button[aria-label='Pin to the top']"); await p.goto(BASE + "#tools"); await p.waitForSelector("section h2:has-text('Pinned')");
  const u = await page({ init: () => { localStorage.setItem("bb-role", '"home"'); localStorage.setItem("bb-region", '"us"'); } }); await u.goto(BASE + "#tool-pans"); await u.waitForSelector("h1:has-text('Change the pan size')");
  await u.waitForFunction(() => /1\.27/.test(document.querySelector(".tool-body").innerText)); // 8 to 9 inches
  assert(p.errors.length + u.errors.length === 0, p.errors.concat(u.errors).join("; ")); await noHScroll(p);
});

await test("new tools: converter, pans, gross & net, ratios, par, oven, thawing, sugar, shelf life", async () => {
  const p = await page(); await p.goto(BASE + "#tools"); await ready(p);
  const cases = [["convert", ["125", "g"]], ["pans", ["0.48", "1,153"]], ["trim", ["8.8", "1.2"]], ["ratios", ["333"]], ["par", ["6.6", "9.6"]], ["oven", ["160", "355", "4"]], ["thaw", ["2.1 days", "5 h"]], ["pastry", ["250", "1,250"]], ["shelf", ["3"]]];
  for (const [id, want] of cases) {
    await p.goto(BASE + "#tool-" + id); await p.waitForSelector(".outs"); await p.waitForTimeout(400);
    const t = await p.locator(".outs").first().innerText();
    for (const w of want) assert(t.includes(w), `${id}: "${w}" not in ${t.replace(/\n/g, " ")}`);
  }
  await p.goto(BASE + "#tool-shelf"); await p.waitForSelector(".dot"); assert(/Use by/.test(await p.locator(".lab").innerText()), "label");
  await p.goto(BASE + "#tools"); await p.fill("input[placeholder^='Salt, yield']", "cups"); await p.waitForSelector("text=Unit converter");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("recipes by dish: soups, then fish, then a cuisine; old Bulgarian link opens Balkans", async () => {
  const p = await page(); await p.goto(BASE + "#recipes"); await ready(p);
  await p.click("a.dt:has-text('Soups')"); await p.waitForSelector("h1:has-text('Soups')");
  const all = parseInt((await p.locator(".count").innerText()).replace(/,/g, ""));
  assert(all > 200, "soups " + all);
  await p.click(".tags button:has-text('Fish')"); await p.waitForTimeout(150);
  const fish = parseInt((await p.locator(".count").innerText()).replace(/,/g, ""));
  assert(fish > 5 && fish < all, "fish soups " + fish);
  await p.click(".tags button:has-text('Mediterranean')"); await p.waitForTimeout(150);
  const med = parseInt((await p.locator(".count").innerText()).replace(/,/g, ""));
  assert(med >= 1 && med <= fish, "med fish soups " + med);
  await noHScroll(p);
  if (SHOTS) await p.screenshot({ path: SHOTS + "/dish-soups.png" });
  await p.goto(BASE + "#c-bulgarian-classics"); await p.waitForSelector("h1:has-text('Adriatic & Balkan')");
  await p.fill("input[aria-label='Search recipes']", "banitsa"); await p.waitForSelector("a.row");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("simple screens: 4 recipe actions, the rest under More; allergens up top; 3 news items at most", async () => {
  const p = await page(); await p.goto(BASE + "#recipes"); await ready(p);
  assert(await p.locator(".chips .chip:not(.sea)").count() <= 4, "too many chips on Recipes");
  await p.fill("input[aria-label='Search recipes']", "baba ganoush"); await p.waitForSelector("a.row"); await p.click("a.row >> nth=0"); await p.waitForSelector(".ing li");
  assert(await p.locator(".acts > *").count() === 4, "recipe actions " + await p.locator(".acts > *").count());
  await p.waitForSelector(".pass .alg:has-text('Sesame')");
  assert(await p.locator(".menu").count() === 0, "menu open"); await p.click("button[aria-label='More']"); await p.waitForSelector(".menu button:has-text('Service card')");
  const n = await page({ init: () => { if (!sessionStorage.y) { sessionStorage.y = 1; localStorage.removeItem("bb-news3"); localStorage.setItem("bb-first", "2026-01-01"); localStorage.setItem("cs-account", JSON.stringify({ asked: true })); } } }); await n.goto(BASE); await ready(n);
  await n.click(".news .nl"); await n.waitForSelector(".news li"); assert(await n.locator(".news li").count() <= 3, "news items");
  assert(p.errors.length === 0 && n.errors.length === 0, p.errors.concat(n.errors).join("; "));
});

await test("error reports: a crash is sent once with version and screen, not when turned off", async () => {
  const p = await page(); await p.goto(BASE + "#tools"); await ready(p);
  await p.evaluate((m) => { setTimeout(() => { throw new Error(m); }); setTimeout(() => { throw new Error(m); }, 10); }, "test boom " + RUN); await p.waitForTimeout(800);
  const q = await page({ init: () => localStorage.setItem("cs-account", JSON.stringify({ errs: false })) }); await q.goto(BASE + "#tools"); await ready(q);
  await q.evaluate((m) => setTimeout(() => { throw new Error(m); }), "test off " + RUN); await q.waitForTimeout(800);
  const a = await p.evaluate(async (api) => (await fetch(api + "/auth/google", { method: "POST", body: JSON.stringify({ credential: "dev:9:admin@example.com:Admin" }) })).json(), API);
  const r = await p.evaluate(async ([api, t]) => (await fetch(api + "/errors", { headers: { Authorization: "Bearer " + t } })).json(), [API, a.token]);
  const e = r.errors.filter((x) => x.msg.includes("test boom " + RUN));
  assert(e.length === 1 && e[0].n === 1 && e[0].route === "#tools", JSON.stringify(e));
  assert(!r.errors.some((x) => x.msg.includes("test off " + RUN)), "sent while turned off");
});

await test("360 px phone: choices are never cut at the edge, big results stay on screen, ABV caps at 100 %", async () => {
  const p = await page({ vp: { width: 360, height: 740 } });
  for (const t of ["oven", "bar", "sousvide", "cost"]) {
    await p.goto(BASE + "#tool-" + t); await ready(p); await p.waitForTimeout(400);
    const cut = await p.evaluate(() => [...document.querySelectorAll("main .seg")].filter((e) => e.scrollWidth > e.clientWidth + 1 && !e.classList.contains("fade")).map((e) => e.textContent));
    assert(cut.length === 0, t + ": cut choices " + cut.join(" | "));
  }
  await p.goto(BASE + "#tool-bar"); await ready(p);
  const f = p.locator("main input[type=number]"); await f.nth(0).fill("99999"); await f.nth(1).fill("400");
  // the cost tool's result ($) can still be on screen for a moment after the hash change: wait for the bar's own (%)
  await p.waitForFunction(() => /%/.test(document.querySelector(".outs b")?.textContent || ""), null, { timeout: 10000 });
  const abv = await p.locator(".outs b").first().innerText();
  assert(parseFloat(abv.replace(/,/g, "")) <= 100, "ABV over 100: " + abv);
  await p.goto(BASE + "#tool-bakers"); await ready(p);
  await p.locator("main input[type=number]").first().fill("25000"); await noHScroll(p);
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("phone keyboard open: bottom tabs step aside, search results keep the space; one dish is 'dish'", async () => {
  const p = await page();
  await p.goto(BASE + "#recipes"); await ready(p);
  await p.locator('input[aria-label="Search recipes"]').focus(); await p.keyboard.type("Pickled gar");
  await p.setViewportSize({ width: 390, height: 430 }); await p.waitForTimeout(600);
  assert(await p.evaluate(() => document.documentElement.classList.contains("kb")), "tabs not hidden with the keyboard open");
  assert(!(await p.locator("nav.tabs.bottom").isVisible()), "bottom tabs still visible");
  await p.locator('input[aria-label="Search recipes"]').blur(); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(600);
  assert(await p.locator("nav.tabs.bottom").isVisible(), "tabs did not come back");
  await p.locator("main .list a").first().click(); await p.getByRole("button", { name: "Add to order" }).first().click();
  await p.goto(BASE + "#today"); await ready(p);
  const k = await p.locator(".kpi").first().innerText();
  assert(/\bdish ·/.test(k) && !/dishes/.test(k), "one dish reads: " + k);
});

await test("a running timer survives a reload; Spanish tools, toasts and counts are Spanish", async () => {
  const p = await page(); await p.goto(BASE + "#r-43fc74fc"); await p.waitForSelector(".steps li");
  const tm = p.locator(".steps .tm").first();
  if (await tm.count()) {
    await tm.click(); await p.waitForSelector(".tbar .t");
    await p.reload(); await ready(p); await p.waitForSelector(".tbar .t", { timeout: 5000 });
    await p.locator('.tbar button[aria-label="Cancel timer"]').first().click();
    assert(await p.evaluate(() => !localStorage.getItem("cs-timers")), "cancelled timer still saved");
  }
  const q = await page({ init: () => localStorage.setItem("cs-lang", "es") });
  const english = async (h, words) => { await q.goto(BASE + h); await ready(q); await q.waitForTimeout(500);
    const t = await q.locator("main").innerText(); return words.filter((w) => t.includes(w)); };
  let left = await english("#tool-trim", ["Leek, white", "Buy (gross)", "You get (net)", "I have (gross)"]); assert(!left.length, "trim: " + left);
  left = await english("#tool-shelf", ["Cooked meat and poultry", "Use by", "same day"]); assert(!left.length, "shelf: " + left);
  left = await english("#tool-doneness", ["Pull at", "After rest", "Beef & lamb"]); assert(!left.length, "doneness: " + left);
  left = await english("#tool-ratios", ["From one part", "Vinaigrette ·", "Weight of it"]); assert(!left.length, "ratios: " + left);
  left = await english("#settings", ["Optional sign-in", "Back up everything"]); assert(!left.length, "settings: " + left);
  await q.goto(BASE + "#recipes"); await ready(q);
  assert(!/\d recipes\b/.test(await q.locator("main").innerText()), "recipe counts in English");
  assert(q.errors.length === 0 && p.errors.length === 0, [...p.errors, ...q.errors].join("; "));
});

await test("site link: #r-id?p=80 opens the card scaled to 80 portions", async () => {
  const p = await page(); await p.goto(BASE + "#r-43fc74fc?p=80"); await p.waitForSelector(".ing li");
  assert(await p.locator(".scaler input").inputValue() === "80", "portions " + await p.locator(".scaler input").inputValue());
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("launch simplicity: team and community hidden until turned on; one question about usage counts", async () => {
  // asked on the first day (Plamen 09.12), after the tour and the first opened card (14.12): one thing at a time
  const d1 = await page({ tour: true }); await d1.goto(BASE + "#today"); await ready(d1); await d1.waitForSelector(".hero");
  assert(await d1.locator(".ask:has-text('Help make Toquebook better?')").count() === 0, "ask together with the tour");
  await d1.evaluate(() => localStorage.setItem("bb-tour3", "1")); await d1.goto(BASE + "#r-43fc74fc"); await d1.waitForSelector(".ing li");
  await d1.goto(BASE + "#today"); await d1.reload(); await ready(d1); await d1.waitForSelector(".ask:has-text('Help make Toquebook better?')");
  const old = { init: () => { if (!localStorage.getItem("bb-first")) { localStorage.setItem("bb-first", "2026-01-01"); localStorage.setItem("bb-recent", JSON.stringify(["43fc74fc"])); } } };
  const p = await page(old); await p.goto(BASE + "#today"); await ready(p); await p.waitForSelector(".ask:has-text('Help make Toquebook better?')");
  if (SHOTS) await p.screenshot({ path: SHOTS + "/ask-stats.png" });
  await p.click(".ask button:has-text('No, thanks')"); assert(await p.locator(".ask").count() === 0, "ask stays");
  const a = await p.evaluate(() => JSON.parse(localStorage.getItem("cs-account"))); assert(a.asked === true && a.stats === false, JSON.stringify(a));
  // a new cook sees lessons, tests and certificates; ranks and badges are a choice in Settings
  await p.goto(BASE + "#learn"); await p.waitForSelector("text=Your progress"); assert(await p.locator("a[href='#badges']").count() === 0, "badges shown");
  await p.goto(BASE + "#settings-sections"); await p.check("label.sw:has-text('Learning games') input");
  await p.goto(BASE + "#learn"); await p.waitForSelector("a[href='#badges']"); await p.waitForSelector("text=Your rank");
  // fewer tools on the Tools screen: yield & trim are one, the glossary lives in Learn, menu engineering comes with Stock
  await p.goto(BASE + "#tools"); await p.waitForSelector("text=Salt & brine");
  for (const n of ["Gross & net", "Kitchen glossary", "Menu engineering", "Buffet planner", "Par level"]) assert(await p.locator(`.page a:has-text('${n}')`).count() === 0, n + " on Tools");
  await p.goto(BASE + "#tool-trim"); await p.waitForSelector(".pair"); await p.click(".pair button:has-text('Raw')"); await p.waitForSelector("text=Cooked weight needed");
  await p.goto(BASE + "#recipes"); await p.waitForSelector("text=Cuisines"); assert(await p.locator("h2:text-is('Courses')").count() === 0, "Courses group shown");
  await p.goto(BASE + "#today"); await p.waitForSelector(".hero"); assert(await p.locator(".ask").count() === 0, "asked again");
  const q = await page(old); await q.goto(BASE + "#today"); await ready(q); await q.click(".ask button:has-text('Yes, send')");
  const b2 = await q.evaluate(() => JSON.parse(localStorage.getItem("cs-account"))); assert(b2.stats === true && b2.asked === true, JSON.stringify(b2));
  assert(p.errors.length === 0 && q.errors.length === 0, p.errors.concat(q.errors).join("; "));
});

await test("Sentry and PostHog: only through our API, only when allowed, no ids kept", async () => {
  const on = { init: () => { Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36" }); localStorage.setItem("cs-observe", "1"); if (!localStorage.getItem("cs-account")) localStorage.setItem("cs-account", JSON.stringify({ asked: true, stats: true, errs: true })); } };
  const p = await page(on), seen = [];
  p.on("request", (r) => { const u = r.url(); if (/sentry|posthog/i.test(new URL(u).hostname)) seen.push("direct " + u); else if (/:8787\/(st|ph\/)/.test(u)) seen.push(u.replace(/^.*:8787/, "")); });
  await p.goto(BASE + "#tools"); await ready(p);
  await p.waitForFunction(() => performance.getEntriesByType("resource").some((x) => /obs-sentry/.test(x.name)) && performance.getEntriesByType("resource").some((x) => /obs-posthog/.test(x.name)), null, { timeout: 15000 });
  await p.evaluate(() => setTimeout(() => { throw new Error("obs test boom"); }));
  await p.click("a[href='#today']").catch(() => {}); await p.waitForTimeout(4000);
  assert(seen.some((x) => x.startsWith("/st")), "no Sentry envelope via /st: " + seen.join(", "));
  assert(seen.some((x) => x.startsWith("/ph/")), "no PostHog batch via /ph/: " + seen.join(", "));
  assert(!seen.some((x) => x.startsWith("direct")), "talked to a service directly");
  const kept = await p.evaluate(() => Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter((k) => /^ph_|posthog|sentry/i.test(k)).concat(document.cookie ? [document.cookie] : []));
  assert(kept.length === 0, "ids kept: " + kept.join(", "));
  // both off: neither file loads
  const q = await page({ init: () => { localStorage.setItem("cs-observe", "1"); localStorage.setItem("cs-account", JSON.stringify({ asked: true, stats: false, errs: false })); } });
  await q.goto(BASE + "#tools"); await ready(q); await q.waitForTimeout(5000);
  assert(!(await q.evaluate(() => performance.getEntriesByType("resource").some((x) => /obs-/.test(x.name)))), "loaded while off");
  // "Report a problem" in Settings → Help: sent even with error reports off (the cook presses Send), as Sentry feedback only
  const env = []; q.on("request", (r) => { if (/:8787\/st/.test(r.url())) env.push(r.postData() || ""); });
  await q.goto(BASE + "#settings-help"); await q.click("button:has-text('Report a problem or send an idea')");
  await q.click(".rp .ch button:has-text('Idea')"); await q.fill(".rp textarea", "Test: please add a sous-vide table for duck");
  await q.fill(".rp input[type=email]", "chef@example.com"); await q.click(".rp button:has-text('Send')");
  await q.waitForSelector("text=Thank you, your message was sent.", { timeout: 15000 });
  const all = env.join("\n");
  assert(/"type":"feedback"/.test(all) && /sous-vide table for duck/.test(all) && /chef@example\.com/.test(all) && /"kind":"idea"/.test(all), "no feedback envelope: " + all.slice(0, 300));
  assert(!/"type":"session"|"sid":/.test(all), "session sent while error reports are off");
  assert(!/[?&]x=|"user":\{/.test(all), "query or user in feedback");
});

await test("Fuego: lives on Today, not in cook mode, files load locally, can be turned off", async () => {
  const p = await page({ fuego: true }); const ext = [];
  p.on("request", (r) => { if (/unpkg|jsdelivr|rive\.app/.test(r.url())) ext.push(r.url()); });
  await p.goto(BASE); await ready(p); await p.waitForSelector(".mast .fuego.shown", { timeout: 20000 });
  await p.mouse.move(20, 700); await p.waitForTimeout(300);
  assert(ext.length === 0, "runtime from a CDN: " + ext[0]);
  await p.goto(BASE + "#cook-" + (await p.evaluate(() => [...document.querySelectorAll("a[href^='#r-']")].map((a) => a.getAttribute("href").slice(3))[0])));
  await p.waitForSelector(".cook .sh"); await p.waitForTimeout(500); assert(await p.locator(".cook .fuego").count() === 0, "Fuego in cook mode");
  // the end of cook mode: "Service!" over the screen, then back to the recipe
  for (let k = 0; k < 60 && !(await p.locator(".svc").count()); k++) await p.keyboard.press("ArrowRight");
  await p.waitForSelector(".svc .rv.shown", { timeout: 20000 }); await p.click(".svc button:has-text('Yes, chef')"); await p.waitForSelector(".recipe, .page h1", { timeout: 5000 });
  assert(await p.locator(".svc").count() === 0, "Service! stays");
  // empty pages: the painted Rive scene (Fuego with the props of that page) instead of the drawing
  await p.goto(BASE + "#kitchen"); await p.waitForSelector(".empty .scn.shown", { timeout: 20000 });
  assert(!(await p.locator(".empty img.art").count()), "drawing shown next to Fuego");
  await p.goto(BASE + "#settings-look"); await p.uncheck("label.sw:has-text('Fuego') input");
  await p.goto(BASE + "#today"); await p.waitForSelector(".hero"); assert(await p.locator(".fuego").count() === 0, "Fuego still shown");
  await p.goto(BASE + "#kitchen"); await p.waitForSelector(".empty img.art");
  assert(p.errors.length === 0, p.errors.join("; "));
  // the welcome tour: Fuego in the card, through to the last one
  const t = await page({ fuego: true, tour: true }); await t.goto(BASE); await ready(t);
  await t.waitForSelector(".tour .fuego.shown", { timeout: 20000 });
  await t.click(".tour .wh .work");
  // last card: Fuego dresses for the station picked
  await t.waitForSelector(".tour .fa.shown", { timeout: 20000 }); await t.click(".roles button:has-text('Line cook')"); await t.waitForTimeout(400);
  await t.click("text=Start cooking"); await t.waitForSelector(".tour", { state: "detached" });
  assert(t.errors.length === 0, t.errors.join("; "));
  // a new brigade rank: the ceremony once; ranks earned before this version are only remembered
  const lp = (cards) => JSON.stringify({ done: {}, quiz: {}, name: "", miss: {}, streak: { last: "", n: 0 }, tasks: {}, game: { on: true, cards } });
  const g0 = await page({ fuego: true, init: (v) => { if (!localStorage.getItem("bb-learn")) localStorage.setItem("bb-learn", v); }, arg: lp(45) });
  await g0.goto(BASE + "#learn"); await ready(g0); await g0.waitForTimeout(800); assert(await g0.locator(".ru").count() === 0, "ceremony for a rank earned before");
  const g = await page({ fuego: true, init: (v) => { if (!localStorage.getItem("bb-learn")) localStorage.setItem("bb-learn", v); }, arg: lp(0) });
  await g.goto(BASE + "#learn"); await ready(g); await g.waitForTimeout(800); assert(await g.locator(".ru").count() === 0, "ceremony for the first rank");
  await g.evaluate(() => { const v = JSON.parse(localStorage.getItem("bb-learn")); v.game.cards = 45; localStorage.setItem("bb-learn", JSON.stringify(v)); });
  await g.reload(); await ready(g); await g.waitForSelector(".ru h2:has-text('Demi chef de partie')", { timeout: 10000 });
  await g.waitForTimeout(2500); await g.click(".ru button:has-text('Yes, chef')"); await g.waitForSelector(".ru", { state: "detached" });
  await g.reload(); await ready(g); await g.waitForTimeout(800); assert(await g.locator(".ru").count() === 0, "ceremony twice");
  await g.goto(BASE + "#settings-look"); await g.waitForSelector(".toy");
  assert(g.errors.length === 0, g.errors.join("; "));
});

await test("a home cook's first screen loads no animation runtime", async () => {
  const p = await page({ fuego: true, init: () => localStorage.setItem("bb-role", '"home"') }); const heavy = [];
  p.on("request", (r) => { if (/\.(wasm|riv)(\?|$)|\/rive-/.test(r.url())) heavy.push(r.url().split("/").pop()); });
  await p.goto(BASE); await ready(p); await p.waitForSelector("nav.tabs.bottom a:has-text('My week')"); await p.waitForTimeout(4500);
  assert(heavy.length === 0, "loaded for nothing: " + heavy.join(", "));
  assert(await p.locator("nav.tabs.bottom svg").count() >= 4, "tab icons missing"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("animated icons: one tab bar animates, recipe marks draw, tools show their engraved picture, Settings turns them off at once, fallbacks stay", async () => {
  const anim = () => { localStorage.setItem("bb-fuego", JSON.stringify({ on: false, anim: true })); };
  for (const dark of [false, true]) {
    const p = await page({ fuego: true, dark, init: anim });
    await p.goto(BASE + "#tools"); await ready(p);
    await p.waitForSelector("nav.tabs.bottom .rv.shown", { timeout: 20000 });
    await p.waitForFunction(() => document.querySelectorAll("nav.tabs.bottom .rv.shown").length === 5, null, { timeout: 20000 });
    assert(await p.locator("nav.tabs.top canvas").count() === 0, "the hidden top tab bar animates on a phone");
    await p.goto(BASE + "#tool-salt"); await p.waitForSelector(".hd .ic img[src$='img/tool/salt.webp']", { timeout: 20000 });
    assert(await p.locator(".hd .ic img").evaluate((i) => i.complete && i.naturalWidth === 192), "tool picture not loaded");
    const id = await p.evaluate(() => fetch("../index.json").then((r) => r.json()).then((d) => d.r[0][0]));
    await p.goto(BASE + "#r-" + id); await p.waitForSelector("ol.steps .rv.shown", { timeout: 20000 });
    await p.waitForSelector(".rb .rv.shown", { timeout: 20000 }); // the favourite star
    // budget: a recipe never runs more Rive animations than its steps plus the bar, the buttons and the tabs
    const n = await p.evaluate(() => [document.querySelectorAll("canvas").length, document.querySelectorAll("ol.steps li").length]);
    assert(n[0] <= n[1] + 12, `too many animations on a recipe: ${n[0]} for ${n[1]} steps`);
    await p.goto(BASE + "#settings-look"); await p.uncheck("label.sw:has-text('Animated icons') input");
    await p.waitForFunction(() => document.querySelectorAll("nav.tabs canvas").length === 0, null, { timeout: 5000 });
    assert(await p.locator("nav.tabs.bottom svg").count() >= 5, "plain tab icons missing");
    assert(p.errors.length === 0, p.errors.join("; "));
    await p.context().close();
  }
  // Spanish: Service! is said in Spanish where it is text
  const es = await page({ fuego: true, init: () => { localStorage.setItem("bb-fuego", JSON.stringify({ on: false, anim: false })); localStorage.setItem("cs-lang", "es"); } });
  await es.goto(BASE + "#today"); await ready(es);
  const rid = await es.evaluate(() => fetch("../index.json").then((r) => r.json()).then((d) => d.r[0][0]));
  await es.goto(BASE + "#cook-" + rid); await es.waitForSelector(".cook .sh");
  for (let k = 0; k < 60 && !(await es.locator(".svc").count()); k++) await es.keyboard.press("ArrowRight");
  await es.waitForSelector(".svc .word:has-text('¡Servicio!')");
  assert(es.errors.length === 0, es.errors.join("; ")); await es.context().close();
  // no WebGL2 or "reduce motion": no canvas at all, the plain icons
  const nogl = await page({ fuego: true, init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === "webgl2" ? null : g.call(this, t, ...a); }; } });
  await nogl.goto(BASE + "#today"); await ready(nogl); await nogl.waitForTimeout(1500);
  assert(await nogl.locator("nav.tabs canvas, .rv canvas").count() === 0, "Rive canvases without WebGL2");
  assert(nogl.errors.length === 0, nogl.errors.join("; ")); await nogl.context().close();
});

await test("rank-up waits for the end of a test and closes with Escape or back", async () => {
  const lp = (cards) => JSON.stringify({ done: {}, quiz: {}, name: "", miss: {}, streak: { last: "", n: 0 }, tasks: {}, game: { on: true, cards, rk: 0 } });
  const g = await page({ init: (v) => { if (!localStorage.getItem("bb-learn")) localStorage.setItem("bb-learn", v); }, arg: lp(0) });
  await g.goto(BASE + "#learn"); await ready(g);
  await g.evaluate(() => { const v = JSON.parse(localStorage.getItem("bb-learn")); v.game.cards = 45; localStorage.setItem("bb-learn", JSON.stringify(v)); });
  await g.goto(BASE + "#quiz-m1"); await g.reload(); await ready(g); await g.waitForTimeout(800);
  assert(await g.locator(".ru").count() === 0, "ceremony in the middle of a test");
  await g.goto(BASE + "#learn"); await g.waitForSelector(".ru h2", { timeout: 10000 });
  await g.keyboard.press("Escape"); await g.waitForSelector(".ru", { state: "detached" });
  assert(g.errors.length === 0, g.errors.join("; "));
});

// Plamen 15.12 (3.1.4): with many results the search could not be scrolled. On a short screen (keyboard open) the recipe
// list shrank to nothing inside the height-limited results, so there was nothing to scroll.
await test("search from the top bar changes the Recipes list that is already open", async () => {
  const p = await page({ vp: { width: 1180, height: 820 } }); await p.goto(BASE + "#recipes?q=lamb"); await ready(p); const f = p.locator(".mast label.sq input"); await f.waitFor(); assert(await f.inputValue() === "lamb", "start " + await f.inputValue());
  for (const w of ["risotto", "risotto", "duck"]) {
    await f.fill("lamb"); await p.keyboard.press("Escape"); await p.click(".sbtn"); await p.fill(".panel input", w); await p.locator(".panel a[href^='#recipes?q=']").first().click();
    await p.waitForFunction((x) => document.querySelector(".mast label.sq input")?.value === x, w, { timeout: 5000 });
  }
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("phones: a card shows grams on the first screen, a list has one search field", async () => {
  const p = await page(); await p.goto(BASE + "#r-887249ee"); await ready(p); await p.waitForSelector(".ing li"); await p.waitForTimeout(300);
  const n = await p.evaluate(() => { const foot = document.querySelector(".tabs.bottom").getBoundingClientRect().top; return [...document.querySelectorAll(".ing li")].filter((x) => x.getBoundingClientRect().bottom <= foot).length; });
  assert(n >= 3, n + " rows of grams on the first screen");
  for (const h of ["#recipes", "#tools"]) { await p.goto(BASE + h); await p.waitForSelector(".mast label.sq"); await p.locator(".sbtn").waitFor({ state: "hidden", timeout: 1000 }); // the scroll back to the top reaches the bar a frame later
    await p.evaluate(() => scrollTo({ top: 600, behavior: "instant" })); await p.locator(".sbtn").waitFor(); }
  await p.goto(BASE + "#r-887249ee"); await p.waitForSelector(".scaler"); assert(await p.locator(".sbtn").isVisible(), "no search on a card");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("cook mode reads a step aloud, ticks stay with the place, a tap on Next goes on", async () => {
  const p = await page({ init: () => { localStorage.setItem("bb-tour3", "1"); window.said = []; window.ChefsheetApp = { ready() {}, shell: () => 3, keepScreenOn() {}, speak: (t, l) => window.said.push(l + ":" + t), hush: () => window.said.push("-") }; } });
  await p.goto(BASE + "#cook-93af688b?p=50"); await p.waitForSelector(".cook .use button"); assert(!(await p.evaluate(() => window.said)).some((x) => x !== "-"), "speaks before it is asked");
  await p.click(".cook button[aria-label='Read the steps aloud']"); let s = (await p.evaluate(() => window.said)).join("|"); assert(/en:Cut the beef into 2\.5 centimetres cubes/.test(s) && /Beef chuck, 3 kilos/.test(s), s);
  await p.locator(".cook .use button").first().click(); assert(await p.locator(".cook .use button").first().getAttribute("aria-pressed") === "true", "no tick");
  await p.click(".cook .nxt"); await p.waitForSelector("text=Step 2 of"); s = (await p.evaluate(() => window.said)).join("|"); assert(/Red wine, 1\.5 kilos/.test(s), s);
  await p.reload(); await p.waitForSelector("text=Step 2 of"); await p.click(".cook .pv"); assert(await p.locator(".cook .use button").first().getAttribute("aria-pressed") === "true", "the tick is lost"); await noHScroll(p);
  await p.click(".cook button[aria-label='Read the steps aloud']"); const n = await p.evaluate(() => window.said.length); await p.click(".cook .nxt"); assert(!(await p.evaluate((k) => window.said.slice(k), n)).some((x) => x !== "-"), "speaks when off");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a card merged into another one stays in favourites and folders under the new card", async () => {
  const p = await page({ init: () => { if (localStorage.getItem("bb-folders")) return; localStorage.setItem("bb-favs", '["e9d18674","46d2f43a"]'); localStorage.setItem("bb-folders", '[{"id":"f1","n":"Old","ids":["e9d18674"]}]'); localStorage.setItem("bb-diary", '[{"k":"e9d18674","d":"2026-12-28","m":1}]'); } });
  await p.goto(BASE + "#folder-f1"); await p.waitForSelector(".list a[href^='#r-46d2f43a']", { timeout: 5000 }); await p.goto(BASE + "#recipes-fav"); await p.waitForSelector(".list a[href^='#r-46d2f43a']");
  assert(await p.evaluate(() => localStorage.getItem("bb-diary")) === '[{"k":"46d2f43a","d":"2026-12-28","m":1}]', "the diary keeps the old card"); assert(await p.evaluate(() => localStorage.getItem("bb-favs")) === '["46d2f43a"]', "favourites: " + await p.evaluate(() => localStorage.getItem("bb-favs"))); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("cooking a recipe again starts without the ticks of the last time", async () => {
  const p = await page(); await p.goto(BASE + "#cook-93af688b?p=50"); await p.waitForSelector(".cook .use button"); await p.locator(".cook .use button").first().click();
  while (await p.locator(".cook .nx:has-text('Next step')").count()) await p.click(".cook .nx"); await p.click(".cook .nx");
  await p.click("button.again"); await p.waitForSelector("text=Step 1 of"); assert(await p.locator(".cook .use button").first().getAttribute("aria-pressed") === "false", "an old tick in cook mode");
  await p.goto(BASE + "#session-h:goulash?p=4"); await p.waitForSelector("h1:has-text('Step 1')"); let k = 0; while (!(await p.locator(".use button").count())) { await p.click(".ticket button:has-text('Done')"); k++; }
  await p.locator(".use button").first().click(); while (!(await p.locator("button:has-text('Start over')").count())) await p.click(".ticket button:has-text('Done')");
  await p.click("button:has-text('Start over')"); await p.waitForSelector("h1:has-text('Step 1')"); for (let i = 0; i < k; i++) await p.click(".ticket button:has-text('Done')");
  assert(await p.locator(".use button").first().getAttribute("aria-pressed") === "false", "an old tick in the cooking plan"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("home dish: calories, protein, fat and carbs of one portion", async () => {
  const p = await page({ vp: { width: 320, height: 700 } }); await p.goto(BASE + "#h-goulash"); await p.waitForSelector(".nu"); const t = async () => (await p.locator(".nu").innerText()).replace(/\s+/g, " ").trim();
  const one = await t(); assert(new RegExp(NU(HOME.goulash)).test(one), one); await p.click(".bar button[aria-label*='ore']"); assert(await t() === one, "one portion must not grow with the portions"); await noHScroll(p);
});

await test("home dish: Cook opens step 1 for the chosen portions and ends with how to serve", async () => {
  const p = await page({ vp: { width: 360, height: 780 }, init: () => localStorage.setItem("bb-role", '"home"') }); await p.goto(BASE + "#h-goulash"); await p.waitForSelector(".bar");
  await p.click(".bar button[aria-label*='ore']"); await p.click(".do a:has-text('Cook')"); await p.waitForSelector("h1:has-text('Step 1')"); assert(/#session-h:goulash\?p=5/.test(p.url()), p.url()); await noHScroll(p);
  const all = Number((await p.locator("h1").innerText()).split("/")[1]); assert(all > 2, "steps " + all);
  for (let i = 0; i < all; i++) await p.click(".ticket button:has-text('Done')");
  await p.waitForSelector("h1:has-text('Ready')"); await noHScroll(p); await p.click("text=Back to the recipe"); await p.waitForSelector("h1:has-text('Beef goulash')");
  await p.click(".do a:has-text('Cook')"); await p.waitForSelector("h1:has-text('Step 1')"); // cooked before: from the start again
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("3.2: search with many results scrolls on a short screen, every recipe row has its height", async () => {
  const p = await page({ vp: { width: 390, height: 420 } }); await p.goto(BASE); await ready(p);
  await p.click(".sbtn"); await p.fill(".panel input", "chicken"); await p.waitForSelector(".panel .rl > *");
  const m = await p.evaluate(() => { const r = document.querySelector(".panel .res"); return { ch: r.clientHeight, sh: r.scrollHeight, rows: [...document.querySelectorAll(".panel .rl > *")].map((e) => e.getBoundingClientRect().height) }; });
  assert(m.rows.length >= 4 && m.rows.every((h) => h > 40), "recipe rows squashed: " + m.rows.join(","));
  assert(m.sh > m.ch + 200, `results do not overflow to scroll: ${m.sh} in ${m.ch}`);
  await p.mouse.move(195, 300); await p.mouse.wheel(0, 400); await p.waitForTimeout(300);
  assert(await p.evaluate(() => document.querySelector(".panel .res").scrollTop) > 100, "the results did not scroll");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("3.2: a cook lands on the recipe of the day at 50 portions after the tour; an empty search asks the chef", async () => {
  const p = await page({ tour: true }); await p.goto(BASE); await ready(p); await p.waitForSelector(".tour");
  await p.click(".tour .wh .work"); await p.click(".roles button:has-text('Line cook')"); await p.click("text=Start cooking");
  await p.waitForSelector(".ing li"); assert(/#r-[0-9a-f]{8}\?p=50$/.test(p.url()), p.url());
  assert(await p.locator(".scaler input").inputValue() === "50", "portions " + await p.locator(".scaler input").inputValue());
  await p.goto(BASE + "#recipes?q=zzqqxx"); await p.waitForSelector("a.ask");
  const h = decodeURIComponent(await p.locator("a.ask").getAttribute("href"));
  assert(h.startsWith("mailto:chef@toquebook.app") && h.includes("I searched for: zzqqxx"), h);
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("3.2: animations rest after a while with no touch and wake on the next one", async () => {
  const p = await page({ fuego: true, init: () => { window.__f = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => o((t) => { window.__f++; cb(t); }); } });
  await p.goto(BASE + "#today"); await ready(p); await p.waitForSelector(".fuego.shown", { timeout: 15000 });
  const fps = async () => { const a = await p.evaluate(() => window.__f); await p.waitForTimeout(1500); return (await p.evaluate(() => window.__f)) - a; };
  assert(await fps() > 20, "Fuego not drawing at start");
  await p.waitForTimeout(21000); assert(await fps() < 3, "still drawing after 20 s with no touch");
  await p.mouse.move(80, 300); await p.mouse.move(90, 320); await p.waitForTimeout(300); assert(await fps() > 20, "did not wake on touch");
  assert(p.errors.length === 0, p.errors.join("; "));
});

// Plamen 24.12: from the bottom of one screen the next one also opened at its bottom.
await test("every screen opens at its top, Back returns to the same place, the open tab goes up", async () => {
  const p = await page({ vp: { width: 390, height: 640 }, init: () => localStorage.setItem("bb-role", '"home"') }); await p.goto(BASE + "#today"); await ready(p);
  const y = () => p.evaluate(() => Math.round(scrollY)), h = () => p.evaluate(() => location.hash);
  const down = async (n) => { await p.waitForFunction((k) => document.documentElement.scrollHeight - innerHeight > 40 || k < 0, n); await p.evaluate((k) => scrollTo({ top: k, behavior: "instant" }), n); await p.waitForTimeout(120); return y(); };
  const settle = () => p.waitForTimeout(650);
  await p.waitForSelector("a[href^='#set-']");
  for (const to of ["#week", "#recipes", "#tools", "#today", "#recipes", "#week"]) {
    assert(await down(500) > 40, "nothing to scroll on " + await h());
    await p.click(`.tabs.bottom a[href='${to}']`); await settle();
    assert(await h() === to && await y() === 0, `${to} opened at ${await y()}`);
  }
  // deeper: list, set, dish, and back the same way
  await p.goto(BASE + "#sets"); await p.waitForSelector("a[href^='#set-']"); const a = await down(700);
  await p.evaluate(() => [...document.querySelectorAll("a[href^='#set-']")].find((x) => x.getBoundingClientRect().top > 60).click()); await settle();
  assert(/^#set-/.test(await h()) && await y() === 0, "the set opened at " + await y());
  const b2 = await down(400); await p.evaluate(() => document.querySelector("main a[href^='#h-']").click()); await settle();
  assert(await y() === 0, "the dish opened at " + await y());
  await p.goBack(); await settle(); assert(Math.abs(await y() - b2) <= 2, `back on the set at ${await y()}, left at ${b2}`);
  await p.goBack(); await settle(); assert(Math.abs(await y() - a) <= 2, `back on the sets at ${await y()}, left at ${a}`);
  await p.goForward(); await settle(); assert(Math.abs(await y() - b2) <= 2, `forward on the set at ${await y()}, left at ${b2}`);
  // a long recipe list, a recipe, back to the same row
  await p.goto(BASE + "#recipes?q=soup"); await p.waitForSelector(".rl, .list a"); await p.locator(".more button").click(); const r = await down(4200); assert(r > 3500, "list only " + r);
  await p.evaluate(() => [...document.querySelectorAll("main .list a[href^='#r-']")].find((x) => x.getBoundingClientRect().top > 60).click()); await settle();
  assert(/^#r-/.test(await h()) && await y() === 0, "the recipe opened at " + await y());
  // the portions bar on a recipe folds once it sticks to the top, so the page gets shorter under the reader
  await p.waitForSelector(".scaler"); await down(900); await settle(); const e = await y(); await p.evaluate(() => { location.hash = "#tools"; }); await settle();
  await p.goBack(); await settle(); await settle(); assert(e > 100 && Math.abs(await y() - e) <= 2, `back on the recipe at ${await y()}, left at ${e}`);
  await p.goBack(); await settle(); await settle(); assert(Math.abs(await y() - r) <= 2, `back on the list at ${await y()}, left at ${r}`);
  // an overlay closed with Back leaves the page where it is; a tap on the open tab goes to the top
  await p.click(".tabs.bottom a[href='#recipes']"); await settle(); const c = await down(300); await p.click(".sbtn"); await p.waitForSelector(".panel input"); await p.goBack(); await settle();
  assert(await p.locator(".panel input").count() === 0 && Math.abs(await y() - c) <= 2, "search closed at " + await y());
  await p.click(".tabs.bottom a[href='#recipes']"); await p.waitForFunction(() => scrollY === 0, null, { timeout: 3000 });
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("at home: dinner in 45 minutes, cook it, say if it is worth a second time, and the first screen remembers", async () => {
  const p = await page({ vp: { width: 390, height: 844 }, init: () => localStorage.setItem("bb-role", '"home"') });
  await p.goto(BASE + "#today"); await p.waitForSelector("h2:has-text('Dinner in 45 minutes')"); const first = await p.locator(".sw a").first().getAttribute("href"); assert(await p.locator(".sw a").count() === 6, "six dinners");
  await p.click(".sw a"); await p.waitForSelector(".bar"); assert((await p.evaluate(() => location.hash)) === first, "the card opens its dish");
  await p.click(".do a:has-text('Cook')"); await p.waitForFunction(() => /^#session/.test(location.hash));
  await p.click("button:has-text('Start cooking')").catch(() => {});
  for (let i = 0; i < 40 && !(await p.locator("a:has-text('Back to the recipe')").count()); i++) { await p.locator(".nt, .ab .btn").first().click(); await p.waitForTimeout(60); }
  await p.waitForSelector("a:has-text('Back to the recipe')"); const d = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-diary"))); assert(d.length === 1 && d[0].m === undefined, "the diary has it: " + JSON.stringify(d));
  await p.goto(BASE + first); await p.waitForSelector(".log"); assert(/Times cooked: 1/.test(await p.locator(".log").innerText()), "the dish knows it was cooked");
  await p.click(".log .ag button:has-text('Yes')"); await p.reload(); await p.waitForSelector(".log .ag button[aria-pressed='true']"); assert(await p.locator(".log .ag button[aria-pressed='true']").innerText() === "Yes", "the answer is kept");
  await p.goto(BASE + "#today"); await p.waitForSelector("h2:has-text('Recently opened')"); assert((await p.locator(".rl a").first().getAttribute("href")) === first, "the home dish is in Recently opened, as a home dish");
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("at home: the cooking diary by months, one tap on a dish writes it, a wrong line goes away", async () => {
  const p = await page({ vp: { width: 390, height: 844 }, init: () => localStorage.setItem("bb-role", '"home"') });
  await p.goto(BASE + "#diary"); await p.waitForSelector("text=Nothing cooked yet");
  await p.goto(BASE + "#h-goulash"); await p.click(".log button:has-text('I cooked it today')"); await p.waitForSelector(".log button:has-text('Cooked today')"); await p.click(".log .ag button:has-text('Yes')");
  await p.click(".log a:has-text('Cooking diary')"); await p.waitForSelector("h1:has-text('Cooking diary')"); await p.waitForSelector("section li"); const s = await p.locator("section li").innerText(); assert(/oulash/i.test(s) && /Cook it again/.test(s), "the line: " + s);
  assert(/Cooked 1 time, 1 dish/.test(await p.locator(".mast").innerText()), "one is one: " + await p.locator(".mast").innerText());
  await p.click("section li a"); await p.waitForFunction(() => location.hash === "#h-goulash"); await p.goBack(); await p.waitForSelector("h1:has-text('Cooking diary')");
  await p.click("button:text-is('Edit')"); await p.click("section li button"); await p.waitForSelector("text=Nothing cooked yet"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("at home: a dish answered with No leaves the ready set, and a week that is over asks about its dishes", async () => {
  const s = SETS.sets[0], bad = SETS.r[s.r[1]];
  const p = await page({ vp: { width: 390, height: 844 }, init: () => localStorage.setItem("bb-role", '"home"') });
  await p.goto(BASE + "#set-" + s.id); await p.waitForSelector(".dl a"); await p.evaluate((k) => localStorage.setItem("bb-diary", JSON.stringify([{ k, d: "2026-12-01", m: -1 }])), s.r[1]); await p.reload();
  await p.waitForSelector(".dl a"); assert(!(await p.locator(`.dl a[href^='#h-${bad.k}?']`).count()), "the dish is still in the set"); assert(/Changed for you/.test(await p.locator(".chg").innerText()), "it says so");
  await p.evaluate((id) => { const d = new Date(); d.setDate(d.getDate() - 9); localStorage.setItem("bb-week", JSON.stringify({ start: d.toISOString().slice(0, 10), people: 2, items: [{ id, days: [1, 3] }], done: [] })); }, s.r[0]);
  await p.goto(BASE + "#week"); await p.reload(); await p.waitForSelector(".ov .ag"); await p.click(".ov .ag button:text-is('Yes')"); const l = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-diary"))), w = await p.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).start);
  assert(l[0].k === s.r[0] && l[0].m === 1 && l[0].d === w, "kept for its cooking day: " + JSON.stringify(l[0])); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a recipe: compare it with another version, by portion and by the kilo", async () => {
  const p = await page(); await p.goto(BASE + "#r-1b695f7f"); await p.click(".cmp"); await p.waitForSelector(".bo li"); assert(/Butter/.test(await p.locator(".bo").innerText()) && /Eggs/.test(await p.locator(".bo").innerText()), "in both: butter and eggs");
  const one = await p.locator(".bo li").first().innerText(); await p.click("button:has-text('In 1 kg of the mix')"); assert((await p.locator(".bo li").first().innerText()) !== one, "the kilo changes the grams");
  await p.click("button:has-text('Another card')"); await p.fill(".add input", "tiramisu"); await p.click(".hits button"); await p.waitForFunction(() => !/dcb65bc3/.test(location.hash)); await p.waitForSelector(".two .hd:nth-child(2) b:has-text('iramis')"); await noHScroll(p);
  await p.click(".bk"); await p.waitForFunction(() => location.hash === "#r-1b695f7f"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("prep plan and shopping: a tick stays after a restart, more guests open the line again with what is missing", async () => {
  const d = new Date(); d.setDate(d.getDate() + 1); const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const p = await page(); await p.goto(BASE + "#prep"); await p.evaluate((ds) => localStorage.setItem("bb-order", JSON.stringify({ name: "Gala", date: ds, pax: 100, reserve: 0, sid: null, lines: ["1b695f7f", "ba966d23"].map((id) => ({ id, pax: null, mode: "plated", gpg: null, pre: null, k: 1 })) })), ds);
  await p.reload(); await p.waitForSelector(".day li"); await p.click(".day li button >> nth=0"); await p.waitForSelector(".day li.got"); const n = await p.locator(".day li").count(); assert((await p.locator(".pg").innerText()).includes(`${n - 1} of ${n} tasks left`), "count: " + await p.locator(".pg").innerText());
  await p.reload(); await p.waitForSelector(".day li.got"); await p.goto(BASE + "#kitchen"); await p.click("#k-shop li button >> nth=0"); await p.reload(); await p.waitForSelector("#k-shop li.got");
  await p.evaluate(() => { const o = JSON.parse(localStorage.getItem("bb-order")); o.pax = 150; localStorage.setItem("bb-order", JSON.stringify(o)); }); await p.reload(); await p.waitForSelector("#k-shop .mr:has-text('more to buy')"); assert(!(await p.locator("#k-shop li.got").count()), "the line is open again");
  await p.goto(BASE + "#prep"); await p.waitForSelector(".day .mr:has-text('more to make')"); await noHScroll(p); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("an event of last week with a new date starts without ticks; a moved date of a coming event keeps them; the plan clears in two taps", async () => {
  const p = await page(); const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const put = async (date) => { await p.goto(BASE + "#tools"); await p.evaluate((ds) => localStorage.setItem("bb-order", JSON.stringify({ name: "Gala", date: ds, pax: 100, reserve: 0, sid: null, lines: [{ id: "1b695f7f", pax: null, mode: "plated", gpg: null, pre: null, k: 1 }], done: { "bX|g": 5, "dY": 7 } })), date); await p.reload(); await p.goto(BASE + "#kitchen"); await p.waitForSelector("input[type=date]"); };
  const done = () => p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("bb-order")).done || {}).length);
  await put(day(3)); await p.fill("input[type=date]", day(5)); await p.waitForTimeout(100); assert(await done() === 2, "a moved event lost its ticks");
  await put(day(-6)); await p.fill("input[type=date]", day(2)); await p.waitForTimeout(100); assert(await done() === 0, "last week's ticks are still there");
  await p.goto(BASE + "#prep"); await p.click(".day li button >> nth=0"); await p.waitForSelector(".day li.got"); await p.click(".pg button"); await p.waitForSelector(".pg", { state: "detached" }); assert(await done() === 0, "not cleared"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a recipe: portions and ticks are there after the phone closed the app, and go away in one tap", async () => {
  const p = await page(); await p.goto(BASE + "#r-1b695f7f?p=80"); await p.waitForSelector(".ing li"); await p.click(".ing li button >> nth=1"); await p.waitForSelector(".ing li.got");
  await p.goto(BASE + "#today"); await p.reload(); await p.goto(BASE + "#r-1b695f7f"); await p.waitForSelector(".ing li.got"); assert(/160 g/.test(await p.locator(".ing li").first().innerText()), "80 portions: " + await p.locator(".ing li").first().innerText());
  await p.click(".clr"); await p.waitForSelector(".ing li.got", { state: "detached" }); await p.reload(); await p.waitForSelector(".ing li"); assert(!(await p.locator(".ing li.got").count()), "the tick came back"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("at home: yesterday's dinner is asked about once, and a dish nobody wants again leaves the dinners", async () => {
  const p = await page({ vp: { width: 390, height: 844 }, init: () => localStorage.setItem("bb-role", '"home"') });
  await p.goto(BASE + "#today"); await p.waitForSelector(".sw a"); const k = (await p.locator(".sw a").first().getAttribute("href")).slice(3), id = Object.entries(SETS.r).find(([, r]) => r.k === k)[0];
  await p.evaluate((id) => { const d = new Date(); d.setDate(d.getDate() - 1); localStorage.setItem("bb-diary", JSON.stringify([{ k: id, d: new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }])); }, id);
  await p.reload(); await p.waitForSelector(".hw .ag"); await p.click(".hw button:text-is('No')"); await p.waitForSelector(".hw", { state: "detached" });
  assert(!(await p.locator(`.sw a[href='#h-${k}']`).count()), "it is still offered"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a home dish: what to use instead, a note, a photo of the plate, share", async () => {
  const p = await page({ vp: { width: 390, height: 844 }, init: () => { localStorage.setItem("bb-role", '"home"'); navigator.share = (d) => { window.__sh = d; return Promise.resolve(); }; } });
  await p.goto(BASE + "#h-goulash"); await p.waitForSelector(".mis"); await p.click(".mis"); await p.waitForSelector("dialog dl"); { const s = await p.locator("dialog dl").innerText(); assert(/caraway|paprika|Beef stock/i.test(s), "answers: " + s.slice(0, 200)); }; await p.keyboard.press("Escape"); await p.waitForSelector("dialog", { state: "detached" });
  await p.click(".log button:has-text('Add a note')"); await p.fill(".log textarea", "Less caraway"); await p.click("button:has-text('Save note')"); await p.waitForSelector(".log .nt:has-text('Less caraway')");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8Dwn4EIAAAyEQIBrIxQ9gAAAABJRU5ErkJggg==", "base64");
  await p.setInputFiles(".log input[type=file]", { name: "plate.png", mimeType: "image/png", buffer: png }); await p.waitForSelector(".log figure img"); assert(/^data:image\/jpeg/.test(await p.locator(".pic img").getAttribute("src")), "the photo stands in the header");
  await p.reload(); await p.waitForSelector(".log figure img"); await p.click("button:has-text('Remove the photo')"); await p.waitForSelector(".log figure", { state: "detached" });
  await p.click("button[aria-label='Share the recipe']"); await p.waitForFunction(() => window.__sh || document.querySelector(".toast")); const s = await p.evaluate(() => window.__sh?.text || ""); assert(!s || (/Beef chuck: 650 g/.test(s) && /\/meal-prep\/recipes\/[a-z-]+\/\?p=4/.test(s)), "shared: " + s.slice(0, 80));
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("tools: what to use instead finds a product by a word", async () => {
  const p = await page({ vp: { width: 390, height: 844 } }); await p.goto(BASE + "#tool-subs"); await p.waitForSelector("input[type=search]"); await p.locator("main input[type=search]").last().fill("buttermilk"); await p.waitForFunction(() => document.querySelectorAll("main dl dt").length === 1);
  assert(/lemon juice/.test(await p.locator("main dl").innerText()), "buttermilk has its answer"); await p.locator("main input[type=search]").last().fill("zzz"); await p.waitForSelector("text=We have no replacement"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("search: the last searches wait in the empty search, one tap brings one back", async () => {
  const p = await page({ vp: { width: 390, height: 844 } }); await p.goto(BASE + "#kitchen"); await p.click(".sbtn"); await p.fill(".panel input", "carbonara"); await p.waitForSelector(".panel .rl a"); await p.click(".panel .rl a"); await p.waitForSelector(".panel", { state: "detached" });
  await p.click(".sbtn"); await p.waitForSelector(".panel .ch button:has-text('carbonara')"); assert(await p.locator(".panel h4:has-text('Recently opened')").count() === 1, "the dish opened last is there"); await p.click(".panel .ch button"); await p.waitForSelector(".panel .rl a");
  await p.fill(".panel input", ""); await p.click(".panel button:has-text('Clear')"); await p.waitForSelector(".panel .ch", { state: "detached" }); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("own folders: a recipe goes in a new folder, the folder opens, gets a new name and goes away", async () => {
  const p = await page({ vp: { width: 390, height: 844 } }); await p.goto(BASE + "#r-1b695f7f"); await p.click("button[aria-label='More']"); await p.click(".menu button[aria-label='Folders']");
  await p.fill("dialog input", "Christmas menu"); await p.click("dialog form button"); await p.waitForSelector("dialog li button[aria-pressed='true']:has-text('Christmas menu')"); await p.click("dialog .ft button"); await p.waitForSelector("dialog", { state: "detached" });
  await p.waitForSelector(".menu :text('Christmas menu')"); await p.reload(); await p.goto(BASE + "#recipes-fav"); await p.click(".tags a:has-text('Christmas menu')"); await p.waitForSelector("h1:has-text('Christmas menu')"); await p.waitForSelector(".list a[href^='#r-1b695f7f']"); assert(await p.locator(".list a").count() === 1, "only its own recipe");
  await p.click("button:has-text('Rename')"); await p.fill(".rn input", "New Year"); await p.click(".rn button"); await p.waitForSelector("h1:has-text('New Year')"); await p.click(".count a"); await p.waitForSelector("text=One PDF for the pass"); assert(/New Year/.test(await p.locator("input").first().inputValue()), "the book has the name of the folder"); await p.goBack();
  await p.click("button:has-text('Delete folder')"); await p.waitForSelector("h1:has-text('Favourites')"); assert(!(await p.locator(".tags a:has-text('New Year')").count()), "the folder is still there");
  // an own recipe that is deleted leaves its folder too
  await p.evaluate(() => { localStorage.setItem("bb-mine", JSON.stringify([{ id: "uX", name: "Our soup", N: 4, pg: 0, kcal: 0, diet: 0, algs: [], ing: [["Onions", 100]], steps: ["Cook."], st: "" }])); localStorage.setItem("bb-folders", JSON.stringify([{ id: "f1", n: "Soups", ids: ["uX", "1b695f7f"] }])); });
  await p.reload(); await p.goto(BASE + "#edit-uX"); await p.click("button:has-text('Delete')"); await p.waitForFunction(() => !JSON.parse(localStorage.getItem("bb-mine")).length); await p.goto(BASE + "#folder-f1"); await p.waitForSelector("h1:has-text('Soups')"); assert(/Soups\s*1$/.test((await p.locator(".tags a:has-text('Soups')").innerText()).trim()), "the deleted recipe is still counted"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("a very long name without spaces does not stretch the screen", async () => {
  const n = "a".repeat(90), L = { id: "1b695f7f", pax: null, mode: "plated", gpg: null, pre: null, k: 1 }, d = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const p = await page({ vp: { width: 360, height: 780 } }); await p.goto(BASE + "#tools"); await p.evaluate(([n, L, d]) => { const set = (k, v) => localStorage.setItem(k, JSON.stringify(v)); set("bb-order", { name: n, date: d, pax: 100, reserve: 0, sid: null, lines: [L] }); set("bb-mine", [{ id: "uX", name: n, N: 4, pg: 0, kcal: 0, diet: 0, algs: [], ing: [[n, 100]], steps: [n], st: n }]); set("bb-folders", [{ id: "f1", n: n.slice(0, 40), ids: ["uX"] }]); set("bb-diary", [{ k: "uX", d: "2026-12-28" }]); }, [n, L, d]); await p.reload();
  for (const h of ["#today", "#kitchen", "#prep", "#folder-f1", "#r-uX", "#edit-uX", "#cook-uX", "#compare-uX,1b695f7f", "#diary", "#book-order"]) { await p.goto(BASE + h); await p.waitForTimeout(350); await noHScroll(p); }
  assert(p.errors.length === 0, p.errors.join("; "));
});

await test("cook mode without network says the card did not load, not that it has no method", async () => {
  const p = await page(); await p.route(/\/r\/[^/]+\.json/, (r) => r.abort());
  await p.goto(BASE + "#cook-93af688b"); await p.reload(); await p.waitForTimeout(900);
  const t = await p.locator("body").innerText();
  assert(/Could not load this recipe/.test(t), "no load message: " + t.slice(0, 200)); assert(!/no method yet/.test(t), "blames the card");
});

await test("the diary leaves out a dish that is gone, and says so when nothing is left", async () => {
  const p = await page(); await p.goto(BASE + "#tools"); await p.waitForSelector("h1"); await p.evaluate(() => localStorage.setItem("bb-diary", JSON.stringify([{ k: "goulash", d: "2026-12-28" }, { k: "uGone", d: "2026-11-02" }])));
  await p.goto(BASE + "#diary"); await p.waitForSelector("h1:has-text('Cooking diary')"); // a reload in the same moment as the move can open the old address
  await p.reload(); await p.waitForSelector("section li");
  assert((await p.locator("main section h2").allInnerTexts()).join() === "December 2026", "an empty month is shown");
  await p.evaluate(() => localStorage.setItem("bb-diary", JSON.stringify([{ k: "uGone", d: "2026-11-02" }]))); await p.reload(); await p.waitForSelector("main :text('Nothing cooked yet')");
});

await test("big letters in the phone's settings (150% and 200%): no screen slides sideways, the tab bar stays readable", async () => {
  for (const [z, lang, role] of [[150, "es", "home"], [200, "en", "chef"], [200, "es", "home"]]) {
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: "block" }), p = await c.newPage();
    // the WebView draws all text bigger; the browser does the same with text-size-adjust
    await p.addInitScript(([z, lang, role]) => { localStorage.setItem("bb-tour3", "1"); localStorage.setItem("bb-role", JSON.stringify(role)); localStorage.setItem("cs-lang", lang);
      new MutationObserver(() => { if (!document.head || document.getElementById("zz")) return; const s = document.createElement("style"); s.id = "zz"; s.textContent = `html{text-size-adjust:${z}% !important}`; document.head.append(s); }).observe(document, { childList: true, subtree: true }); }, [z, lang, role]);
    for (const h of ["#today", "#week", "#recipes", "#h-goulash", "#r-1b695f7f", "#kitchen", "#prices", "#menu-idea", "#tools", "#tool-oven", "#tool-subs", "#session-h:goulash?p=4", "#learn"]) {
      await p.goto(BASE + h); await p.waitForTimeout(500);
      const w = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.style.getPropertyValue("--tz")]);
      assert(w[1] === String(z / 100), `letters measured as ${w[1]}, not ${z / 100}`); assert(w[0] <= 361, `${h} at ${z}% (${lang}, ${role}) is ${w[0]} px wide`);
    }
    const cut = await p.evaluate(() => [...document.querySelectorAll("nav.tabs.bottom a")].filter((a) => { const g = document.createRange(); g.selectNodeContents(a); const r = g.getBoundingClientRect(), q = a.getBoundingClientRect(); return r.bottom > q.bottom + 1 || r.right > q.right + 4; }).map((a) => a.textContent.trim()));
    assert(!cut.length, `cut in the tab bar at ${z}% (${lang}): ${cut}`); await c.close();
  }
});

await test("cooking with the phone on its side: the step's text is on the screen above the button", async () => {
  for (const vp of [{ width: 780, height: 360 }, { width: 640, height: 320 }]) {
    const p = await page({ vp }); await p.goto(BASE + "#session-h:goulash?p=4"); await p.waitForSelector(".nowt .big"); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const g = document.createRange(); g.selectNodeContents(document.querySelector(".nowt .big")); const t = g.getBoundingClientRect(), a = document.querySelector(".nowt .ab").getBoundingClientRect(); return { top: t.top, line: t.top + 60, btn: a.top, end: a.bottom, h: innerHeight }; });
    assert(r.line <= r.btn && r.end <= r.h + 1, `${vp.width}x${vp.height}: ` + JSON.stringify(r)); await noHScroll(p); await p.close();
  }
  const p = await page({ vp: { width: 780, height: 360 } }); await p.goto(BASE + "#cook-1b695f7f"); await p.waitForSelector(".cook .use button"); await p.waitForTimeout(300);
  const [u, n] = await p.evaluate(() => [document.querySelector(".cook .use button").getBoundingClientRect().bottom, document.querySelector(".cook .nav").getBoundingClientRect().top]);
  assert(u <= n, `the amounts end at ${u}, the buttons start at ${n}`);
});

await test("a search at home waits for the home dishes, so the list does not jump down under the finger", async () => {
  const p = await page(); await p.addInitScript(() => localStorage.setItem("bb-role", '"home"'));
  let let_go; const held = new Promise((ok) => { let_go = ok; });
  await p.route(/assets\/sets-[^/]*\.js/, async (r) => { await held; await r.continue(); });
  await p.goto(BASE + "#recipes?q=chicken"); await p.waitForSelector(".mast h1"); await p.waitForTimeout(500);
  assert(!(await p.locator(".page .list").count()), "the cards came before the home dishes");
  let_go(); await p.waitForSelector(".page .hh"); await p.waitForSelector(".page .list");
});

await test("Learn: after an answer one sentence says why, in the lesson, the test and the challenge", async () => {
  const p = await page(); const L = JSON.parse(readFileSync(new URL("../../learn.json", import.meta.url), "utf8"));
  for (const m of L.mods) { for (const x of m.quiz) x[3] = "Because of 75 °C."; for (const l of m.L) for (const x of l.lq || []) x[3] = "Because of 75 °C."; }
  await p.route(/learn\.json/, (r) => r.fulfill({ json: L }));
  await p.goto(BASE + "#l-knife-safety"); await p.waitForSelector(".chk .opts button"); assert(!(await p.locator(".chk .why").count()), "the reason before the answer");
  await p.locator(".chk .opts button").first().click(); assert(/Because of 75/.test(await p.locator(".chk .why").innerText()), "no reason in the lesson");
  for (const h of ["#quiz-m2", "#challenge"]) { await p.goto(BASE + h); await p.waitForSelector(".one .opts button"); await p.locator(".one .opts button").first().click(); assert(/Because of 75/.test(await p.locator(".one .nx p").innerText()), "no reason in " + h); }
});

await test("Undo: a dish, an order and a diary line come back on one tap, and the button goes away after another change", async () => {
  const day = new Date().toISOString().slice(0, 10), C = SETS.sets.find((s) => s.id === "comfort").r;
  const p = await page({ init: ([d, r]) => { if (localStorage.getItem("bb-role")) return; localStorage.setItem("bb-role", '"home"');
    localStorage.setItem("bb-week", JSON.stringify({ start: d, people: 2, done: [], set: "comfort", items: r.map((id, i) => ({ id, days: [i + 1], s: 1 })) }));
    localStorage.setItem("bb-diary", JSON.stringify([{ k: r[0], d }]));
    localStorage.setItem("bb-order", JSON.stringify({ name: "Lunch", date: "", pax: 20, reserve: 0, sid: null, lines: [{ id: "1b695f7f", pax: null, mode: "plated", gpg: null, pre: null, k: 1 }] })); }, arg: [day, C] });
  const items = () => p.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).items.length), undo = p.locator(".toast button");
  await p.goto(BASE + "#week"); await ready(p); await p.getByRole("button", { name: "Dishes" }).first().click(); await p.locator(".page button.x").first().click(); await p.waitForFunction(() => JSON.parse(localStorage.getItem("bb-week")).items.length === 2);
  await undo.click(); await p.waitForFunction(() => JSON.parse(localStorage.getItem("bb-week")).items.length === 3); assert(!(await undo.count()), "Undo stays after it was used");
  await p.locator(".page button.x").first().click(); await undo.waitFor(); await p.evaluate(() => 0); await p.locator(".page button.x").first().click(); await undo.click(); assert((await items()) === 2, "Undo takes back more than the last change: " + (await items()));
  await p.goto(BASE + "#kitchen"); await p.waitForSelector("text=Lunch >> visible=true").catch(() => {}); await p.getByRole("button", { name: "New order" }).click(); await undo.click();
  await p.waitForFunction(() => JSON.parse(localStorage.getItem("bb-order")).lines.length === 1);
});

await test("no second question: one tap clears or replaces, Undo brings it all back", async () => {
  const line = (id) => ({ id, pax: null, mode: "plated", gpg: null, pre: null, k: 1 });
  const p = await page({ init: (l) => { if (localStorage.getItem("bb-haccp")) return; localStorage.setItem("bb-role", '"chef"');
    localStorage.setItem("bb-haccp", JSON.stringify({ on: true, units: [{ id: "f1", name: "Walk-in fridge", kind: "fridge" }], temps: [{ id: "t1", u: "f1", t: 3, at: Date.now() - 6e4, by: "" }], cool: [], recv: [] }));
    localStorage.setItem("bb-mine", JSON.stringify([{ id: "uX", name: "Our soup", N: 4, pg: 0, kcal: 0, diet: 0, algs: [], ing: [["Onions", 100]], steps: ["Cook."], st: "" }]));
    localStorage.setItem("bb-favs", '["uX"]'); localStorage.setItem("bb-folders", JSON.stringify([{ id: "f1", n: "Soups", ids: ["uX"] }]));
    localStorage.setItem("bb-order", JSON.stringify({ name: "Lunch", date: "", pax: 20, reserve: 0, sid: null, lines: l })); }, arg: [line("1b695f7f"), line("uX")] });
  const get = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k), undo = p.locator(".toast button:has-text('Undo')");
  await p.goto(BASE + "#haccp"); await p.click("button[aria-label='Delete reading']"); await undo.waitFor(); assert((await get("bb-haccp")).temps.length === 0, "the reading is still there"); await undo.click(); assert((await get("bb-haccp")).temps.length === 1, "the reading did not come back");
  await p.goto(BASE + "#season-new-year-2027"); await p.click("button:has-text('Use as my order')"); await p.waitForURL(/#kitchen/); assert((await get("bb-order")).lines.length > 2, "the menu is not in the order"); await undo.click(); await p.waitForFunction(() => JSON.parse(localStorage.getItem("bb-order")).name === "Lunch"); assert((await get("bb-order")).lines.length === 2, "the old order did not come back");
  await p.goto(BASE + "#edit-uX"); await p.click("button:has-text('Delete')"); await p.waitForURL(/#c-/); assert(!(await get("bb-mine")).length && (await get("bb-order")).lines.length === 1, "not deleted everywhere");
  await undo.click(); await p.waitForFunction(() => JSON.parse(localStorage.getItem("bb-mine")).length === 1); assert((await get("bb-order")).lines.length === 2 && (await get("bb-favs"))[0] === "uX" && (await get("bb-folders"))[0].ids[0] === "uX", "the recipe came back without its places");
  await p.goto(BASE + "#r-uX"); await p.waitForSelector("h1:has-text('Our soup')"); assert(p.errors.length === 0, p.errors.join("; "));
});

await test("the first tap on a tab opens its screen at once, never an empty page", async () => {
  for (const [role, tab] of [["home", "#week"], ["cook", "#learn"]]) {
    const p = await page({ init: (r) => localStorage.setItem("bb-role", JSON.stringify(r)), arg: role }); await p.goto(BASE); await ready(p); await p.waitForTimeout(4000);
    const empty = await p.evaluate((t) => new Promise((ok) => { const m = document.querySelector("main"), old = m.querySelector("h1"); let n = 0; new MutationObserver(() => { if (!m.innerText.trim()) n++; const h = m.querySelector("h1"); if (h && h !== old) ok(n); }).observe(m, { childList: true, subtree: true }); document.querySelector(`nav.tabs.bottom a[href="${t}"]`).click(); setTimeout(() => ok("never"), 8000); }), tab);
    assert(empty === 0, `${role} ${tab}: empty ${empty}`); await p.context().close();
  }
});

await test("the tab bar keeps every word in its own place, in Spanish and with big letters", async () => {
  for (const vp of [{ width: 360, height: 740 }, { width: 320, height: 640 }, { width: 740, height: 360 }]) {
    const p = await page({ vp, init: () => { localStorage.setItem("cs-lang", "es"); localStorage.setItem("bb-role", '"chef"'); } }); await p.goto(BASE + "#recipes"); await ready(p);
    const bad = await p.evaluate(() => [...document.querySelectorAll("nav.tabs.bottom a")].map((a) => { const g = document.createRange(); g.selectNodeContents(a.querySelector(":scope > span")); const t = g.getBoundingClientRect(), c = a.getBoundingClientRect(); return [a.innerText, t.left - c.left, c.right - t.right, innerHeight - t.bottom]; }).filter((x) => x[1] < 0 || x[2] < 0 || x[3] < 0 || Math.abs(x[1] - x[2]) > 2));
    assert(!bad.length, vp.width + ": " + JSON.stringify(bad)); await p.context().close();
  }
});

await test("the drawing of a dish flies from its row to the page and back, and nothing waits when there is none", async () => {
  const p = await page(); await p.addInitScript(() => { localStorage.setItem("bb-role", '"home"'); window.fl = []; const f = Document.prototype.startViewTransition; Document.prototype.startViewTransition = function (cb) { const t = f.call(this, cb); t.ready.then(() => window.fl.push(document.getAnimations().map((a) => a.effect?.pseudoElement).filter((x) => /\(hero\)/.test(x || "")))).catch(() => window.fl.push("no")); return t; }; });
  await p.goto(BASE + "#dinners"); await ready(p); await p.waitForSelector("main li a img"); await p.waitForTimeout(400);
  // the page and its picture are loaded once before: on a slow machine the first visit may take longer than the change of screens waits
  const row = p.locator("main li a[href^='#h-']").nth(2); await row.click(); await p.waitForFunction(() => document.querySelector("[data-hero] img")?.naturalWidth > 0); await p.goBack(); await p.waitForFunction(() => window.fl.length === 2); await p.waitForTimeout(600); await p.evaluate(() => (window.fl = []));
  await row.click(); await p.waitForSelector("[data-hero] img"); await p.waitForFunction(() => window.fl.length === 1);
  await p.goBack(); await p.waitForFunction(() => window.fl.length === 2); await p.evaluate(() => (location.hash = "#tools")); await p.waitForFunction(() => window.fl.length === 3);
  const f = await p.evaluate(() => window.fl); assert(f[0].includes("::view-transition-group(hero)"), "out: " + f[0]); assert(f[1].includes("::view-transition-group(hero)"), "back: " + f[1]); assert(Array.isArray(f[2]) && !f[2].length, "a picture where none moves: " + f[2]);
  await p.waitForTimeout(500); assert(!(await p.evaluate(() => [...document.querySelectorAll("img")].filter((i) => i.style.viewTransitionName).length)), "a name was left on a picture");
});

await b.close();
console.log(results.join("\n"));
console.log(failed ? `\n${failed} failed` : `\nall ${results.length} passed`);
process.exit(failed ? 1 : 0);
