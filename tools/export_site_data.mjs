// Exports app data that lives in TypeScript (holiday packs) to tools/site-data/*.json for the website build.
// Run from the repo root after changing app/src/core/seasons*.ts:  node tools/export_site_data.mjs
// (needs app/node_modules; CI checks that the committed JSON is up to date)
import { build } from "../app/node_modules/esbuild/lib/main.js";
import { writeFileSync, mkdirSync } from "node:fs";
const stub = { name: "stub", setup(b) { b.onResolve({ filter: /store\.svelte$/ }, () => ({ path: "store", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const read=(k,d)=>d, write=()=>{}, KEYS={season:'s'};", loader: "js" })); } };
const r = await build({ entryPoints: ["app/src/core/seasons.ts"], bundle: true, write: false, format: "esm", platform: "node", plugins: [stub], logLevel: "error" });
const mod = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const keep = ["id", "name", "eyebrow", "from", "to", "count", "title", "blurb", "secs", "menu", "plan", "lesson"];
const out = mod.SEASONS.map((s) => Object.fromEntries(keep.filter((k) => s[k] !== undefined).map((k) => [k, s[k]])));
mkdirSync("tools/site-data", { recursive: true });
writeFileSync("tools/site-data/seasons.json", JSON.stringify(out, null, 0).replace(/\},\{"id"/g, '},\n{"id"') + "\n");
console.log("tools/site-data/seasons.json:", out.length, "packs");
