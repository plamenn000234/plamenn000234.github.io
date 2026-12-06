// Turn a weekly backup email attachment (toquebook-db-YYYY-MM-DD.json.gz) into SQL for D1.
//   node tools/restore_db.mjs toquebook-db-2026-12-13.json.gz > restore.sql
//   npx wrangler d1 execute chefsheet --remote --file restore.sql
// Rows are written with INSERT OR REPLACE, so it can run on top of an empty database made by the worker
// (the worker creates the tables on its first request) or on top of a partly damaged one.
// Sessions are not in the backup: everyone signs in again.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const file = process.argv[2];
if (!file) { console.error("usage: node tools/restore_db.mjs <toquebook-db-….json.gz>"); process.exit(1); }
const buf = readFileSync(file), data = JSON.parse((file.endsWith(".gz") ? gunzipSync(buf) : buf).toString());
if (data.app !== "toquebook-db") { console.error("not a Toquebook database backup"); process.exit(1); }
const q = (v) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const out = [`-- Toquebook database backup from ${data.at}`];
for (const [table, rows] of Object.entries(data.tables)) {
  out.push(`-- ${table}: ${rows.length} rows`);
  for (const r of rows) {
    const cols = Object.keys(r);
    out.push(`INSERT OR REPLACE INTO "${table}" (${cols.map((c) => `"${c}"`).join(", ")}) VALUES (${cols.map((c) => q(r[c])).join(", ")});`);
  }
}
process.stdout.write(out.join("\n") + "\n");
