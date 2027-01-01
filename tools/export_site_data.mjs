// Exports app data that lives in TypeScript (holiday packs) to tools/site-data/*.json for the website build.
// Run from the repo root after changing app/src/core/seasons*.ts:  node tools/export_site_data.mjs
// (needs app/node_modules; CI checks that the committed JSON is up to date)
import { build } from "../app/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const stub = { name: "stub", setup(b) { b.onResolve({ filter: /store\.svelte$/ }, () => ({ path: "store", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const read=(k,d)=>d, write=()=>{}, KEYS={season:'s'};", loader: "js" })); } };
const r = await build({ entryPoints: ["app/src/core/seasons.ts"], bundle: true, write: false, format: "esm", platform: "node", plugins: [stub], logLevel: "error" });
const mod = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const keep = ["id", "name", "eyebrow", "from", "to", "count", "title", "blurb", "secs", "menu", "plan", "lesson"];
const out = mod.SEASONS.map((s) => Object.fromEntries(keep.filter((k) => s[k] !== undefined).map((k) => [k, s[k]])));
mkdirSync("tools/site-data", { recursive: true });
writeFileSync("tools/site-data/seasons.json", JSON.stringify(out, null, 0).replace(/\},\{"id"/g, '},\n{"id"') + "\n");
console.log("tools/site-data/seasons.json:", out.length, "packs");

// Ready sets for a week at home: amounts, one shopping list and the order of work come from the app's own code (core/home.ts), as plain text in two languages
const stub2 = { name: "stub2", setup(b) { b.onResolve({ filter: /\.svelte$/ }, () => ({ path: "x", namespace: "stub2" })); b.onLoad({ filter: /.*/, namespace: "stub2" }, () => ({ contents: "export const lang={v:'en'}, t=(s)=>s, read=()=>'eu', write=()=>{}, KEYS={region:'r'};", loader: "js" })); } };
// the app's build splits sets.json by language (app/vite.config.ts); the site takes the whole file
const sets = { name: "sets", setup(b) { b.onResolve({ filter: /^virtual:sets-(en|es)$/ }, (x) => ({ path: x.path.slice(-2), namespace: "sets" })); b.onLoad({ filter: /.*/, namespace: "sets" }, (x) => ({ contents: x.path === "en" ? readFileSync("app/src/core/sets.json", "utf8") : "[]", loader: "json" })); } };
const h = await build({ entryPoints: ["app/src/core/home.ts"], bundle: true, write: false, format: "esm", platform: "node", plugins: [stub2, sets], logLevel: "error" });
const H = await import("data:text/javascript;base64," + Buffer.from(h.outputFiles[0].text).toString("base64"));
const D = await H.loadHome(), L2 = ["en", "es"];
const two = (f) => L2.map(f);
const dish = (id) => { const x = D.r[id], t = H.homeTime(x); return { id, art: x.art, k: x.k, n: x.n, min: t.total, act: t.active, nu: x.nu, al: x.al, dt: x.dt, fz: x.fz,
  i: x.i.map((i) => ({ n: [i[5], i[6]], g: i[0], a: two((l) => H.ingAmount(i, 1, l)[0]), g2: H.ingAmount(i, 1, "en")[1], home: i[3].includes("p"), eve: i[3].includes("e") })),
  s: x.s.map((s) => two((l, k) => H.fill(s[5 + k], 1, l))), e: two((l, k) => H.fill(x.e[k], 1, l)), d: x.d, l: x.l }; };
const setsOut = D.sets.map((s) => { const L = s.r.map((r) => D.r[r]), S = H.session(L), shop = H.shopping(L.map((d) => ({ dish: d, p: H.BASE })));
  return { id: s.id, n: s.n, x: s.x, min: S.total, act: S.hands, days: H.SET_DAYS, dishes: s.r.map(dish), shop: shop.secs.map((x) => x.map((e) => ({ n: [e.en, e.es], b: two((l) => H.buyText(e, l)) }))), home: shop.home.map((e) => [e.en, e.es]),
    plan: S.jobs.map((j) => ({ at: H.clock(j.at), d: j.dish, wait: j.wait, oven: j.oven, t: two((l, k) => H.fill(L[j.dish].s[j.step][5 + k], 1, l)) })) }; });
writeFileSync("tools/site-data/sets.json", "[\n" + setsOut.map((s) => JSON.stringify(s)).join(",\n") + "\n]\n");
console.log("tools/site-data/sets.json:", setsOut.length, "ready sets");
// breakfasts, something sweet and single dinners: they belong to no set, the site gives each its own recipe page
const inSet = new Set(D.sets.flatMap((s) => s.r));
const more = Object.entries(D.r).filter(([id]) => !inSet.has(id)).map(([id, x]) => ({ ...dish(id), c: x.c, kp: x.kp }));
writeFileSync("tools/site-data/home-more.json", "[\n" + more.map((s) => JSON.stringify(s)).join(",\n") + "\n]\n");
console.log("tools/site-data/home-more.json:", more.length, "dishes outside the sets");

// "I don't have it": what to use in place of a product (core/subs.ts), the same table as in the app
const sb = await build({ entryPoints: ["app/src/core/subs.ts"], bundle: true, write: false, format: "esm", platform: "node", plugins: [stub2, sets], logLevel: "error" });
const SB = await import("data:text/javascript;base64," + Buffer.from(sb.outputFiles[0].text).toString("base64"));
writeFileSync("tools/site-data/subs.json", "[\n" + SB.SUBS.map((x) => JSON.stringify({ re: x.re.source, n: x.n, o: x.o })).join(",\n") + "\n]\n");
console.log("tools/site-data/subs.json:", SB.SUBS.length, "products with a stand-in");

// Kitchen words in plain words (GN, combi, deglaze): the same list the app shows to home cooks (core/plain.ts)
const pw = await build({ stdin: { contents: 'export { PLAIN } from "./app/src/core/plain.ts"; export { ES } from "./app/src/core/es.ts";', resolveDir: "." }, bundle: true, write: false, format: "esm", platform: "node", plugins: [stub2, sets], logLevel: "error" });
const PW = await import("data:text/javascript;base64," + Buffer.from(pw.outputFiles[0].text).toString("base64"));
writeFileSync("tools/site-data/plain.json", "[\n" + PW.PLAIN.map(([w, re, t]) => JSON.stringify({ w, re: re.source, i: re.flags.includes("i"), en: t, es: PW.ES[t] })).join(",\n") + "\n]\n");
console.log("tools/site-data/plain.json:", PW.PLAIN.length, "kitchen words");
