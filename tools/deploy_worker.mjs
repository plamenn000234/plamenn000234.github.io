// Uploads server/worker.js to the Cloudflare Worker "patient-firefly-eed2" (api.toquebook.app).
// Every binding, variable and secret set in the dashboard is kept (keep_bindings), and so is the cron trigger:
// none of them, nor any address, has to be written into this public repository.
// Needs CLOUDFLARE_API_TOKEN (Workers Scripts: Edit) and CLOUDFLARE_ACCOUNT_ID. Run from the repository root.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const WORKER = process.env.WORKER_NAME || "patient-firefly-eed2";
const token = process.env.CLOUDFLARE_API_TOKEN, account = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!token || !account) { console.error("CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are needed"); process.exit(1); }
const api = `https://api.cloudflare.com/client/v4/accounts/${account}/workers/scripts/${WORKER}`;
const auth = { Authorization: `Bearer ${token}` };

const code = readFileSync("server/worker.js", "utf8");
const meta = {
  main_module: "worker.js",
  compatibility_date: "2026-11-27",
  // Workers Logs: console output, errors and every invocation kept 7 days (Observability in the dashboard). Few requests, so all are kept.
  observability: { enabled: true, head_sampling_rate: 1, logs: { enabled: true, invocation_logs: true } },
  keep_bindings: ["plain_text", "secret_text", "json", "d1", "send_email", "secret_key", "kv_namespace", "r2_bucket", "queue", "durable_object_namespace", "analytics_engine", "service", "ai", "browser", "version_metadata"],
};
const form = new FormData();
form.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
form.append("worker.js", new Blob([code], { type: "application/javascript+module" }), "worker.js");

const r = await fetch(api, { method: "PUT", headers: auth, body: form });
const j = await r.json().catch(() => ({}));
if (!r.ok || !j.success) { console.error("deploy failed", r.status, JSON.stringify(j.errors || j)); process.exit(1); }

// check: the live script is the one we sent, and the cron is still there
const live = await fetch(api + "/content/v2", { headers: auth }).then((x) => x.text());
const sha = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const ok = live.includes(code.slice(0, 2000)) && live.includes(code.slice(-2000));
const cron = await fetch(api + "/schedules", { headers: auth }).then((x) => x.json()).catch(() => ({}));
console.log(`deployed ${WORKER}: worker.js sha ${sha(code)}, live copy ${ok ? "matches" : "DIFFERS"}, cron ${JSON.stringify(cron.result?.schedules?.map((s) => s.cron) || [])}`);
if (!ok) process.exit(1);
