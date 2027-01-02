// Toquebook API v3 (Cloudflare Worker + D1). One file: paste it into the worker editor and Deploy.
// Bindings: D1 database "chefsheet" as DB.
// Variables (Settings > Variables and Secrets): GOOGLE_CLIENT_ID (text), ADMIN_EMAILS (text, comma separated),
// ANTHROPIC_API_KEY (secret, only for photo import). Nothing secret lives in this file.
// iPhone app: GOOGLE_IOS_CLIENT_ID (text); APPLE_TEAM_ID, APPLE_KEY_ID (text) + APPLE_KEY (secret, the Sign in with Apple .p8 file).
// Triggers > Cron Triggers: "*/15 * * * *" for reminders (web push). The push key is made by the server itself.
// Weekly digest (Monday 06:00 UTC), daily mail until DAILY_UNTIL, weekly database backup (Sunday 03:00 UTC):
// Send email binding DIGEST + DIGEST_TO (text); optional CF_API_TOKEN (secret) + CF_ACCOUNT_ID for site visits.
//
// Accounts are optional: the app works without them. Signing in with Google (or Apple, on iPhone) gives a cloud copy,
// shared kitchens with roles, a live prep board and verifiable certificates.
// Anonymous usage counts and error reports need no account and store no device or person id.

const ORIGINS = ["https://app.toquebook.app", "capacitor://app.toquebook.app", "https://toquebook.app", "https://plamenn000234.github.io", "https://appassets.androidplatform.net"];
const DEV_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const LIMITS = { shares: 30, fixes: 20, reminders: 12, sync: 2_000_000, recipe: 60_000, board: 300, kitchens: 10, members: 60, posts: 20, certs: 30, imports: 10, text: 300, page: 300_000, pageCards: 12, skills: 160, classes: 20, students: 80, teachers: 5, guests: 30, lists: 20, listSize: 60_000 };
const SESSION_DAYS = 180;

/* ---------- small helpers ---------- */
const now = () => Date.now();
const day = (t = now()) => new Date(t).toISOString().slice(0, 10);
const rid = (n = 12) => { const a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map((b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join(""); };
/* what a teacher can give a class: a module "m4", a lesson "l:<id>", a station practice "p:<id>",
   or a class exam "x:<id>" with its modules, number of questions and minutes */
function cleanAssign(a) {
  const m = str(a?.m, 60), due = /^\d{4}-\d\d-\d\d$/.test(a?.due || "") ? a.due : "", o = { m, due };
  if (m.startsWith("x:")) Object.assign(o, { t: str(a?.t, 60) || "Class exam", mods: (Array.isArray(a?.mods) ? a.mods : []).slice(0, 30).map((x) => str(x, 20)).filter(Boolean),
    n: Math.max(5, Math.min(60, Math.round(Number(a?.n) || 20))), min: Math.max(5, Math.min(120, Math.round(Number(a?.min) || 20))) });
  return o;
}
async function dropClass(env, cid) { for (const t of ["cmembers", "cteachers", "ctcodes"]) await run(env, `DELETE FROM ${t} WHERE cid = ?1`, cid); await run(env, "DELETE FROM classes WHERE id = ?1", cid); }
const code = () => { const a = crypto.getRandomValues(new Uint8Array(6)); return [...a].map((b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join(""); };
const str = (v, max = LIMITS.text) => (typeof v === "string" ? v.trim().slice(0, max) : "");
async function sha(s) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class E extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const fail = (status, code) => { throw new E(status, code); };

function cors(req) {
  const o = req.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) || DEV_ORIGIN.test(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400", Vary: "Origin",
  };
}

/* ---------- Sentry (errors, EU) and PostHog (events, EU): sent from here, so phones never talk to them for this ----------
   No ids, no IP, no headers, no query strings. Both keys are public by design; env.SENTRY_OFF / env.POSTHOG_OFF = "1" turn them off.
   Off in local tests (DEV_AUTH). */
const SENTRY = { host: "https://o4512571812937728.ingest.de.sentry.io", worker: ["4512571847868496", "a395a02fe8116b98ee2836bec02ba486"], app: ["4512571847540816", "e6277bfff4620a8a435db1bdc4b6e3a9"] };
const POSTHOG = { host: "https://eu.i.posthog.com", key: "phc_kMQyD9siPVTtFWvyBbdLMRCyeozxnzYDjDsFP94j8KMX" };
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
function later(ctx, p) { const q = p.catch(() => {}); if (ctx?.waitUntil) ctx.waitUntil(q); return q; }
function sentrySend(env, ctx, which, event) {
  if (env.DEV_AUTH === "1" || env.SENTRY_OFF === "1") return;
  const [pid, key] = SENTRY[which], id = hex(16), t = Date.now() / 1000;
  const ev = { event_id: id, timestamp: t, platform: "javascript", environment: "production", ...event };
  const body = JSON.stringify({ event_id: id, sent_at: new Date().toISOString() }) + "\n" + JSON.stringify({ type: "event" }) + "\n" + JSON.stringify(ev) + "\n";
  return later(ctx, (env.FETCH || fetch)(`${SENTRY.host}/api/${pid}/envelope/?sentry_key=${key}&sentry_version=7&sentry_client=toquebook-worker%2F1`, { method: "POST", headers: { "Content-Type": "application/x-sentry-envelope" }, body }));
}
/** an error of this Worker (500s, cron jobs) */
export function reportWorkerError(env, ctx, e, tags = {}) {
  const stack = String(e?.stack || "").split("\n").slice(1, 30).map((l) => l.match(/at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?$/)).filter(Boolean)
    .map((m) => ({ function: m[1] || "?", filename: m[2].replace(/^.*\//, ""), lineno: +m[3], colno: +m[4], in_app: !/node:|internal/.test(m[2]) })).reverse();
  return sentrySend(env, ctx, "worker", { level: "error", server_name: "api.toquebook.app", tags, exception: { values: [{ type: e?.name || "Error", value: String(e?.message || e).slice(0, 500), ...(stack.length ? { stacktrace: { frames: stack } } : {}) }] } });
}
/** an error report from the app (POST /err), already cleaned: text, file:line:col, version+build, screen */
function forwardAppError(env, ctx, v, msg, src, route) {
  const m = msg.match(/^((?:[A-Z][A-Za-z]*)?(?:Error|Exception)):\s*(.*)$/), f = src.match(/^(.*?):(\d+)(?::(\d+))?$/);
  const [release, build] = v.split("+");
  return sentrySend(env, ctx, "app", { level: "error", release: "toquebook-app@" + release, dist: build || undefined, tags: { screen: route || "-", build: build || "-" },
    exception: { values: [{ type: m ? m[1] : "Error", value: m ? m[2] : msg, ...(f ? { stacktrace: { frames: [{ filename: "app:///" + f[1].replace(/^\/+/, ""), lineno: +f[2], colno: +(f[3] || 0), in_app: true }] } } : {}) }] } });
}
/** anonymous usage counts from the app (POST /ev) as PostHog events: no person, a random id per batch */
function forwardEvents(env, ctx, v, evs) {
  if (env.DEV_AUTH === "1" || env.POSTHOG_OFF === "1" || !evs.length) return;
  const id = "anon-" + hex(8), ts = new Date().toISOString(), app = v === "site" ? "site" : "app";
  const batch = evs.map((event) => ({ event, timestamp: ts, properties: { distinct_id: id, $process_person_profile: false, $geoip_disable: true, source: app, app_version: v, via: "worker" } }));
  return later(ctx, (env.FETCH || fetch)(POSTHOG.host + "/batch/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ api_key: POSTHOG.key, batch }) }));
}

/** Sentry tunnel for the app (POST /st): the phone sends its envelope here, we pass it on only for project toquebook-app,
    so the phone never talks to Sentry and Sentry never sees the phone's IP address. */
async function sentryTunnel(req, env, h) {
  if (Number(req.headers.get("Content-Length") || 0) > 300e3) return new Response(null, { status: 413, headers: h });
  const text = await req.text();
  if (text.length > 300e3) return new Response(null, { status: 413, headers: h });
  let head; try { head = JSON.parse(text.slice(0, text.indexOf("\n"))); } catch { return new Response(null, { status: 400, headers: h }); }
  const dsn = String(head.dsn || ""), [pid, key] = SENTRY.app;
  if (!dsn.includes(key + "@") || !dsn.endsWith("/" + pid)) return new Response(null, { status: 403, headers: h });
  if (env.DEV_AUTH === "1" || env.SENTRY_OFF === "1") return new Response(null, { status: 200, headers: h });
  const r = await (env.FETCH || fetch)(`${SENTRY.host}/api/${pid}/envelope/`, { method: "POST", headers: { "Content-Type": "application/x-sentry-envelope" }, body: text });
  return new Response(null, { status: r.status, headers: h });
}
/** PostHog proxy for the app (/ph/...): only event intake and remote config; no IP or headers of the phone are passed on. */
const PH_PATH = /^\/ph\/((?:i\/v0\/e|e|batch|capture|flags|decide)\/?|array\/phc_[A-Za-z0-9]+\/config(?:\.js)?)$/;
async function posthogProxy(req, env, url, h) {
  const m = url.pathname.match(PH_PATH);
  if (!m || !["GET", "POST"].includes(req.method)) return new Response(null, { status: 404, headers: h });
  if (env.DEV_AUTH === "1" || env.POSTHOG_OFF === "1") return new Response("{}", { status: 200, headers: { "Content-Type": "application/json", ...h } });
  const host = m[1].startsWith("array/") ? "https://eu-assets.i.posthog.com" : POSTHOG.host;
  const body = req.method === "POST" ? await req.arrayBuffer() : undefined;
  if (body && body.byteLength > 1e6) return new Response(null, { status: 413, headers: h });
  const r = await (env.FETCH || fetch)(host + "/" + m[1] + url.search, { method: req.method, headers: { "Content-Type": req.headers.get("Content-Type") || "text/plain" }, body });
  return new Response(await r.arrayBuffer(), { status: r.status, headers: { "Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store", ...h } });
}

/* ---------- Google and Apple sign-in: verify the ID token (RS256) ---------- */
const JWKS = new Map(); // key list address -> { keys, at }
async function jwks(env, url, kid, err) {
  // They rotate their keys: a token signed with a key newer than our copy fetches the list again (at most once a minute)
  const c = JWKS.get(url), age = c ? now() - c.at : 0;
  if (c && age < 3600e3 && (c.keys.some((k) => k.kid === kid) || age < 60e3)) return c.keys;
  const r = await (env.FETCH || fetch)(url); if (!r.ok) fail(502, err);
  const keys = (await r.json()).keys; JWKS.set(url, { keys, at: now() }); return keys;
}
/** the claims of an ID token, once its signature, audience, issuer and time are right */
async function verifyIdToken(env, token, { url, err, aud, iss }) {
  const parts = String(token).split("."); if (parts.length !== 3) fail(401, "bad_token");
  let head, pl; try { head = JSON.parse(new TextDecoder().decode(b64u(parts[0]))); pl = JSON.parse(new TextDecoder().decode(b64u(parts[1]))); } catch { fail(401, "bad_token"); }
  const jwk = (await jwks(env, url, head.kid, err)).find((k) => k.kid === head.kid); if (!jwk || head.alg !== "RS256") fail(401, "bad_token");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!ok) fail(401, "bad_token");
  if (!pl.aud || !aud.includes(pl.aud)) fail(401, "bad_audience");
  if (!iss.includes(pl.iss)) fail(401, "bad_issuer");
  if (!(pl.exp * 1000 >= now() - 60e3)) fail(401, "expired");
  if (!pl.sub) fail(401, "bad_token");
  return pl;
}
const devToken = (token, env, who) => { if (env.DEV_AUTH !== "1" || !token.startsWith("dev:")) return null; const [, sub, email, name] = token.split(":"); return { sub: who + sub, email, name: name || email }; };
async function verifyGoogle(token, env) {
  const dev = devToken(token, env, "dev-"); if (dev) return dev;
  const pl = await verifyIdToken(env, token, { url: "https://www.googleapis.com/oauth2/v3/certs", err: "google_keys",
    aud: [env.GOOGLE_CLIENT_ID, env.GOOGLE_IOS_CLIENT_ID].filter(Boolean), iss: ["accounts.google.com", "https://accounts.google.com"] });
  if (!pl.email || pl.email_verified === false) fail(401, "no_email");
  return { sub: pl.sub, email: pl.email, name: pl.name || pl.email.split("@")[0] };
}
/** Sign in with Apple. The name is not in the token: the phone gets it once, at the first sign-in, and sends it along.
    The email may be Apple's private relay address, or missing for some managed Apple accounts. */
const APPLE_ID = "https://appleid.apple.com", APPLE_AUD = "app.toquebook"; // the bundle id of the iPhone app
async function verifyApple(token, env, name) {
  const dev = devToken(token, env, "apple:dev-"); if (dev) return { ...dev, name: name || dev.name };
  const pl = await verifyIdToken(env, token, { url: APPLE_ID + "/auth/keys", err: "apple_keys", aud: [APPLE_AUD], iss: [APPLE_ID] });
  const email = pl.email && String(pl.email_verified) === "true" ? pl.email : "";
  return { sub: "apple:" + pl.sub, email, name: name || (email && !/@privaterelay\.appleid\.com$/i.test(email) ? email.split("@")[0] : "Chef") };
}
/* Apple asks for its own token to be revoked when an account is deleted. For that the one-time code of a sign-in is
   exchanged for a refresh token, kept in "appletokens" until then. Without the key (APPLE_KEY) signing in still works. */
const appleReady = (env) => !!(env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_KEY);
async function appleCall(env, path, params) {
  const enc = (o) => b64e(new TextEncoder().encode(JSON.stringify(o))), t = Math.floor(now() / 1000);
  const h = enc({ alg: "ES256", kid: env.APPLE_KEY_ID }) + "." + enc({ iss: env.APPLE_TEAM_ID, iat: t, exp: t + 300, aud: APPLE_ID, sub: APPLE_AUD });
  const der = b64u(String(env.APPLE_KEY).replace(/-----[^-]+-----/g, "").replace(/\\n|\s/g, "").replace(/=+$/, ""));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(h)));
  const r = await (env.FETCH || fetch)(APPLE_ID + path, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: APPLE_AUD, client_secret: h + "." + b64e(sig), ...params }).toString() });
  if (!r.ok) throw new Error("apple " + path + " " + r.status + " " + str((await r.json().catch(() => ({}))).error, 60));
  return path === "/auth/token" ? r.json() : null;
}
async function keepAppleToken(env, uid, code) {
  const j = await appleCall(env, "/auth/token", { grant_type: "authorization_code", code });
  if (j.refresh_token) await run(env, "INSERT INTO appletokens(uid, rt) VALUES (?1, ?2) ON CONFLICT(uid) DO UPDATE SET rt = ?2", uid, j.refresh_token);
}

/* ---------- database ---------- */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, sub TEXT UNIQUE NOT NULL, email TEXT NOT NULL, name TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (h TEXT PRIMARY KEY, uid TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_uid ON sessions(uid);
CREATE TABLE IF NOT EXISTS appletokens (uid TEXT PRIMARY KEY, rt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sync (uid TEXT PRIMARY KEY, data TEXT NOT NULL, at INTEGER NOT NULL, size INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS kitchens (id TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL, code TEXT UNIQUE NOT NULL, created INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS members (kid TEXT NOT NULL, uid TEXT NOT NULL, role TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (kid, uid));
CREATE INDEX IF NOT EXISTS members_uid ON members(uid);
CREATE TABLE IF NOT EXISTS board (id TEXT PRIMARY KEY, kid TEXT NOT NULL, day TEXT NOT NULL, text TEXT NOT NULL, qty TEXT NOT NULL DEFAULT '', who TEXT NOT NULL DEFAULT '', done INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, pos INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS board_kd ON board(kid, day);
CREATE TABLE IF NOT EXISTS krecipes (id TEXT NOT NULL, kid TEXT NOT NULL, uid TEXT NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (kid, id));
CREATE TABLE IF NOT EXISTS kcards (kid TEXT NOT NULL, rid TEXT NOT NULL, ver INTEGER NOT NULL DEFAULT 1, note TEXT NOT NULL DEFAULT '', by TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, PRIMARY KEY (kid, rid));
CREATE TABLE IF NOT EXISTS kreads (kid TEXT NOT NULL, rid TEXT NOT NULL, uid TEXT NOT NULL, ver INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (kid, rid, uid));
CREATE TABLE IF NOT EXISTS chefpages (uid TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, line TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '', cards TEXT NOT NULL DEFAULT '[]', certs INTEGER NOT NULL DEFAULT 1, pub INTEGER NOT NULL DEFAULT 0, views INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL, code TEXT UNIQUE NOT NULL, assign TEXT NOT NULL DEFAULT '[]', created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS cmembers (cid TEXT NOT NULL, uid TEXT NOT NULL, prog TEXT NOT NULL DEFAULT '{}', at INTEGER NOT NULL DEFAULT 0, joined INTEGER NOT NULL, PRIMARY KEY (cid, uid));
CREATE INDEX IF NOT EXISTS cmembers_uid ON cmembers(uid);
CREATE TABLE IF NOT EXISTS cteachers (cid TEXT NOT NULL, uid TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (cid, uid));
CREATE INDEX IF NOT EXISTS cteachers_uid ON cteachers(uid);
CREATE TABLE IF NOT EXISTS ctcodes (cid TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS chefskills (uid TEXT PRIMARY KEY, skills TEXT NOT NULL DEFAULT '[]');
CREATE TABLE IF NOT EXISTS certs (id TEXT PRIMARY KEY, uid TEXT NOT NULL, name TEXT NOT NULL, title TEXT NOT NULL, score INTEGER NOT NULL, date TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS community (id TEXT PRIMARY KEY, uid TEXT NOT NULL, author TEXT NOT NULL, name TEXT NOT NULL, hay TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'public', reports INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS community_at ON community(status, at);
CREATE TABLE IF NOT EXISTS reports (cid TEXT NOT NULL, uid TEXT NOT NULL, PRIMARY KEY (cid, uid));
CREATE TABLE IF NOT EXISTS stats (day TEXT NOT NULL, ev TEXT NOT NULL, v TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, ev, v));
CREATE TABLE IF NOT EXISTS usage (device TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (device, day));
CREATE TABLE IF NOT EXISTS profiles (uid TEXT PRIMARY KEY, nick TEXT NOT NULL DEFAULT '', pub INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS scores (uid TEXT NOT NULL, week TEXT NOT NULL, xp INTEGER NOT NULL, rank INTEGER NOT NULL, ws INTEGER NOT NULL, wn INTEGER NOT NULL, blitz INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, week));
CREATE TABLE IF NOT EXISTS shares (id TEXT PRIMARY KEY, uid TEXT NOT NULL DEFAULT '', name TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, views INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS fixes (id TEXT PRIMARY KEY, rid TEXT NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, v TEXT NOT NULL, at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new');
CREATE TABLE IF NOT EXISTS syncmeta (uid TEXT PRIMARY KEY, device TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS korder (kid TEXT PRIMARY KEY, data TEXT NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS slists (id TEXT PRIMARY KEY, w TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pushsubs (id TEXT PRIMARY KEY, endpoint TEXT UNIQUE NOT NULL, tz INTEGER NOT NULL, rem TEXT NOT NULL, sent TEXT NOT NULL DEFAULT '{}', msg TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS errs (day TEXT NOT NULL, v TEXT NOT NULL, msg TEXT NOT NULL, src TEXT NOT NULL, route TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, v, msg, src, route));`;
/* Cloudflare's own short D1 failures, which its docs say to simply try again
   (developers.cloudflare.com/d1/observability/debug-d1/). D1 retries read-only queries itself; writes it does not. */
const D1_BLIP = /Network connection lost|storage caused object to be reset|reset because its code was updated|Replica disconnected/i;
export async function retryD1(fn, tries = 3) {
  for (let i = 1; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= tries || !D1_BLIP.test(String(e?.message || e))) throw e;
      await new Promise((r) => setTimeout(r, 100 * 2 ** (i - 1) + Math.random() * 100));
    }
  }
}
/* The tables, once per Worker start: all statements in ONE round trip (was one after another, 35 trips), tried again on a blip.
   Requests that arrive while it runs wait for the same promise; a failure lets the next request try afresh. */
let READY = null;
function ready(env) {
  return READY ||= retryD1(() => env.DB.batch(SCHEMA.split(";").map((x) => x.trim()).filter(Boolean).map((s) => env.DB.prepare(s))))
    .catch((e) => { READY = null; throw e; });
}
const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
async function bump(env, key, max) { const r = await one(env, "INSERT INTO usage(device, day, n) VALUES (?1, ?2, 1) ON CONFLICT(device, day) DO UPDATE SET n = n + 1 RETURNING n", key, day()); if (r.n > max) fail(429, "limit"); return r.n; }

/* Anonymous counts and error reports: at most 60 requests a minute from one address, counted in this Worker's memory
   (no database write for the count). A real phone sends a handful a day; more is a script. */
const HITS = new Map();
function tooMany(req, max = 60) {
  const ip = req.headers.get("CF-Connecting-IP"); if (!ip) return false; // Cloudflare always sets it; local tests do not
  const k = ip + ":" + Math.floor(Date.now() / 60000), n = (HITS.get(k) || 0) + 1;
  if (HITS.size > 5000) HITS.clear();
  HITS.set(k, n); return n > max;
}
const ipKey = async (req, k) => k + ":" + (await sha(req.headers.get("CF-Connecting-IP") || "local")).slice(0, 16);
const b64e = (a) => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/* ---------- a shopping list for two (no account: whoever has the link sees and ticks it) ----------
   data = { l: lines [key, section, name, amount], own: names added by hand, done: keys that are in the basket }.
   The phones send what changed, not the whole list, so two people in one shop never undo each other's ticks. */
export const LIST_DAYS = 60; // a list nobody has touched for that long is deleted
const listLines = (a) => (Array.isArray(a) ? a.slice(0, 200) : []).map((x) => (Array.isArray(x) ? [str(x[0], 90), Math.max(0, Math.min(20, Math.floor(Number(x[1]) || 0))), str(x[2], 90), str(x[3], 40)] : [])).filter((x) => x[0] && x[2]);
export function listApply(d, ops) {
  let own = [...d.own]; const done = new Set(d.done);
  for (const o of (Array.isArray(ops) ? ops : []).slice(0, 400)) {
    const op = o?.[0], v = str(o?.[1], 90); if (!v) continue;
    if (op === "a" && !own.includes(v) && own.length < 60) own.push(v);
    else if (op === "r") { own = own.filter((x) => x !== v); done.delete("o:" + v); }
    else if (op === "+") done.add(v);
    else if (op === "-") done.delete(v);
  }
  const keys = new Set([...d.l.map((x) => x[0]), ...own.map((x) => "o:" + x)]); // a tick without its line goes
  return { l: d.l, own, done: [...done].filter((k) => keys.has(k)) };
}
const listOut = (id, r, d) => ({ id, rev: r, ...d });
async function listRoute(req, env, url, seg, m, body) {
  if (tooMany(req, 120)) fail(429, "limit");
  if (!seg[1] && m === "POST") {
    const b = await body(), d = listApply({ l: listLines(b.l), own: [], done: [] }, b.ops); if (!d.l.length && !d.own.length) fail(400, "empty");
    const data = JSON.stringify(d); if (data.length > LIMITS.listSize) fail(413, "too_big");
    await bump(env, await ipKey(req, "list"), LIMITS.lists);
    const id = rid(16), w = rid(20); await run(env, "INSERT INTO slists(id, w, data, rev, at) VALUES (?1, ?2, ?3, 1, ?4)", id, await sha(w), data, now());
    return { ...listOut(id, 1, d), w };
  }
  if (!seg[1]) fail(404, "not_found");
  const get = () => one(env, "SELECT w, data, rev FROM slists WHERE id = ?1", seg[1]);
  let x = await get(); if (!x) fail(404, "not_found");
  if (m === "GET") return Number(url.searchParams.get("rev")) === x.rev ? { id: seg[1], rev: x.rev, same: true } : listOut(seg[1], x.rev, JSON.parse(x.data));
  if (m === "DELETE") { if ((await sha(url.searchParams.get("w") || "")) !== x.w) fail(403, "role"); await run(env, "DELETE FROM slists WHERE id = ?1", seg[1]); return { ok: true }; }
  if (m === "POST") {
    const b = await body(), mine = b.l && typeof b.w === "string" && (await sha(b.w)) === x.w; // only the phone that made the list changes what the recipes need
    for (let i = 0; i < 5; i++) { // two phones at the same moment: the second one reads again and adds its change
      const was = JSON.parse(x.data), d = listApply({ ...was, l: mine ? listLines(b.l) : was.l }, b.ops), data = JSON.stringify(d); if (data.length > LIMITS.listSize) fail(413, "too_big");
      if (data === x.data) return listOut(seg[1], x.rev, d);
      const r = await run(env, "UPDATE slists SET data = ?1, rev = rev + 1, at = ?2 WHERE id = ?3 AND rev = ?4", data, now(), seg[1], x.rev);
      if (r.meta.changes) return listOut(seg[1], x.rev + 1, d);
      x = await get(); if (!x) fail(404, "not_found");
    }
    fail(409, "changed");
  }
  fail(405, "method");
}
/** Once a night: lists nobody has touched for two months. */
export async function tidyLists(env, t = now()) { const d = new Date(t); if (d.getUTCHours() !== 3 || d.getUTCMinutes() >= 15) return 0; return (await run(env, "DELETE FROM slists WHERE at < ?1", t - LIST_DAYS * 864e5)).meta.changes; }

/* ---------- web push (VAPID, empty message: the app asks the server what to show) ---------- */
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/;
function pushEndpoint(e) {
  let x; try { x = new URL(String(e || "")); } catch { fail(400, "endpoint"); }
  if (x.protocol !== "https:" || !PUSH_HOSTS.test(x.hostname) || x.href.length > 800) fail(400, "endpoint"); return x.href;
}
async function vapid(env) {
  let r = await one(env, "SELECT v FROM kv WHERE k = 'vapid'");
  if (!r) { // made once by the server itself, so there is no key to copy around
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const v = { priv: await crypto.subtle.exportKey("jwk", kp.privateKey), pub: b64e(await crypto.subtle.exportKey("raw", kp.publicKey)) };
    await run(env, "INSERT OR IGNORE INTO kv(k, v) VALUES ('vapid', ?1)", JSON.stringify(v)); r = await one(env, "SELECT v FROM kv WHERE k = 'vapid'");
  }
  return JSON.parse(r.v);
}
async function sendPush(env, endpoint) {
  const v = await vapid(env), enc = (o) => b64e(new TextEncoder().encode(JSON.stringify(o)));
  const h = enc({ typ: "JWT", alg: "ES256" }) + "." + enc({ aud: new URL(endpoint).origin, exp: Math.floor(now() / 1000) + 12 * 3600, sub: "https://app.toquebook.app/v3/" });
  const key = await crypto.subtle.importKey("jwk", v.priv, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(h));
  return (env.FETCH || fetch)(endpoint, { method: "POST", headers: { TTL: "3600", Urgency: "normal", Authorization: `vapid t=${h}.${b64e(sig)}, k=${v.pub}`, "Content-Length": "0" } });
}
/** Every 15 minutes (Cron Trigger): wakes the devices whose reminder time has come, once a day per reminder. */
export async function tick(env, t = now()) {
  await ready(env); let sent = 0;
  for (const s of await all(env, "SELECT id, endpoint, tz, rem, sent FROM pushsubs")) {
    const local = t - s.tz * 60e3, ld = day(local), d = new Date(local), lm = d.getUTCHours() * 60 + d.getUTCMinutes();
    const done = JSON.parse(s.sent || "{}"); let msg = null;
    for (const r of JSON.parse(s.rem)) {
      const [hh, mm] = r.t.split(":").map(Number), tm = hh * 60 + mm;
      if ((r.d && r.d !== ld) || lm < tm || lm - tm >= 60 || done[r.k] === ld) continue;
      done[r.k] = ld; msg = { title: r.title, body: r.body, url: r.url };
    }
    if (!msg) continue;
    for (const k of Object.keys(done)) if (done[k] < day(t - 3 * 864e5)) delete done[k];
    await run(env, "UPDATE pushsubs SET sent = ?1, msg = ?2 WHERE id = ?3", JSON.stringify(done), JSON.stringify(msg), s.id);
    try { const r = await sendPush(env, s.endpoint); if (r.status === 404 || r.status === 410) await run(env, "DELETE FROM pushsubs WHERE id = ?1", s.id); else sent++; } catch {}
  }
  return sent;
}

/* ---------- weekly digest: one plain email to the owner on Monday morning ---------- */
// Needs a "Send email" binding DIGEST (Email Routing, destination = the owner's verified address) and DIGEST_TO (text).
// Site visits come from Cloudflare Web Analytics when CF_API_TOKEN (Account Analytics: Read) and CF_ACCOUNT_ID are set.
const sumOf = (rows, f) => rows.filter(f).reduce((a, r) => a + r.n, 0);
async function siteVisits(env, from, to) {
  if (!env.CF_API_TOKEN || !env.CF_ACCOUNT_ID) return null;
  const q = `query($a:String!,$f:Date!,$t:Date!){viewer{accounts(filter:{accountTag:$a}){rumPageloadEventsAdaptiveGroups(limit:20,filter:{date_geq:$f,date_lt:$t,bot:0},orderBy:[sum_visits_DESC]){sum{visits} count dimensions{requestHost}}}}}`;
  try {
    const r = await (env.FETCH || fetch)("https://api.cloudflare.com/client/v4/graphql", { method: "POST", headers: { Authorization: "Bearer " + env.CF_API_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ query: q, variables: { a: env.CF_ACCOUNT_ID, f: from, t: to } }) });
    const g = (await r.json())?.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || [];
    return g.map((x) => ({ host: x.dimensions.requestHost, visits: x.sum.visits, views: x.count }));
  } catch { return null; }
}
// toquebook.app counts its own goals in the same table with v = "site": site:view:<page>, site:app:<from>, site:play, site:scale,
// site:pdf, site:share, site:offline, site:filter, site:plan, site:enq, site:kitlink:<from>, site:messenger
export function siteGoals(ev) {
  const s = (p) => sumOf(ev, (r) => r.ev === p || r.ev.startsWith(p + ":"));
  if (!s("site")) return "no visits with JavaScript recorded";
  return `Views ${s("site:view")} (home ${s("site:view:home")}, cards ${s("site:view:card")}, kitchens ${s("site:view:kitchens")}, planners ${s("site:view:plan")}) > ` +
    `to the app ${s("site:app")}, Play ${s("site:play")}, app page ${s("site:apppage")}; scaled a card ${s("site:scale")}, PDF ${s("site:pdf")}, saved offline ${s("site:offline")}, ` +
    `search filters ${s("site:filter")}, planner guests changed ${s("site:plan")}; to For kitchens ${s("site:kitlink")}, enquiries sent ${s("site:enq")}`;
}
export async function digestText(env, t = now()) {
  const to = day(t), from = day(t - 7 * 864e5), prev = day(t - 14 * 864e5);
  const ev = await all(env, "SELECT ev, SUM(n) AS n FROM stats WHERE day >= ?1 AND day < ?2 GROUP BY ev ORDER BY n DESC", from, to);
  const evp = await all(env, "SELECT ev, SUM(n) AS n FROM stats WHERE day >= ?1 AND day < ?2 GROUP BY ev", prev, from);
  const n = (rows, e) => sumOf(rows, (r) => r.ev === e);
  const ch = (a, b) => (b ? ` (${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)}% vs week before)` : "");
  const top = (pre, k = 5) => ev.filter((r) => r.ev.startsWith(pre)).slice(0, k).map((r) => `${r.ev.slice(pre.length)} ${r.n}`).join(", ") || "none";
  const files = ev.filter((r) => r.ev.startsWith("file:")).map((r) => `${r.ev.slice(5).toUpperCase()} ${r.n}`).join(", ") || "none";
  const cnt = async (sql, ...a) => (await one(env, sql, ...a))?.n || 0;
  const ms = Date.parse(from), me = Date.parse(to);
  const users = await cnt("SELECT COUNT(*) AS n FROM users"), newUsers = await cnt("SELECT COUNT(*) AS n FROM users WHERE created >= ?1 AND created < ?2", ms, me);
  const kitchens = await cnt("SELECT COUNT(*) AS n FROM kitchens"), shares = await cnt("SELECT COUNT(*) AS n FROM shares WHERE at >= ?1 AND at < ?2", ms, me);
  const posts = await cnt("SELECT COUNT(*) AS n FROM community WHERE at >= ?1 AND at < ?2", ms, me), fixes = await cnt("SELECT COUNT(*) AS n FROM fixes WHERE status = 'new'");
  const errs = await all(env, "SELECT msg, v, SUM(n) AS n FROM errs WHERE day >= ?1 AND day < ?2 GROUP BY msg, v ORDER BY n DESC LIMIT 5", from, to);
  const site = await siteVisits(env, from, to);
  const L = [
    `Toquebook, week ${from} to ${day(t - 864e5)}`, "",
    "MAIN NUMBER: cooks who used a tech card for real work (PDF/CSV/label saved or cook mode finished)",
    `${n(ev, "wau:work")} of ${n(ev, "wau")} weekly active${ch(n(ev, "wau:work"), n(evp, "wau:work"))}`, "",
    "NEW COOKS THIS WEEK (each step counted once per device)",
    `Installed ${n(ev, "f:install")} > opened a tech card ${n(ev, "f:first_card")} > added to an order ${n(ev, "f:first_order")} > real work ${n(ev, "f:first_work")}`,
    `Came back: next day ${n(ev, "f:d1")}, in week 2 ${n(ev, "f:d7")}, after a month ${n(ev, "f:d30")}`, "",
    "APP (anonymous counts from people who left usage stats on)",
    `Opens: ${n(ev, "open")}${ch(n(ev, "open"), n(evp, "open"))}`,
    `Screens: ${top("view:")}`, `Calculators: ${top("tool:")}`,
    `Files saved: ${files}`, `Cook mode finished: ${n(ev, "cook:done")}`, "",
    "MY WEEK (cooks, each step counted once a week per device)",
    `Opened ${n(ev, "mw:open")} > planned ${n(ev, "mw:plan")}${ch(n(ev, "mw:plan"), n(evp, "mw:plan"))} > bought ${n(ev, "mw:shop")} > cooked ${n(ev, "mw:cook")}; planned again after a cooked week ${n(ev, "mw:again")}`, "",
    "ACCOUNTS AND SHARING",
    `Accounts: ${users} (new this week: ${newUsers}), shared kitchens: ${kitchens}`,
    `Tech cards shared by link: ${shares}, community recipes posted: ${posts}`,
    `Mistake reports waiting: ${fixes}${fixes ? " (Admin screen in the app)" : ""}`, "",
    "ERRORS",
    ...(errs.length ? errs.map((e) => `${e.n}x ${e.msg} (v${e.v})`) : ["none"]), "",
    "SITE GOALS (toquebook.app, browsers with JavaScript, no cookies)",
    siteGoals(ev),
    "SITE",
    ...(site ? (site.length ? site.map((x) => `${x.host}: ${x.visits} visits, ${x.views} page views`) : ["no visits recorded"]) : ["Web Analytics: https://dash.cloudflare.com/?to=/:account/web-analytics"]),
    "", "Installs and ratings: https://play.google.com/console/u/1/developers", "",
    "Sent every Monday by the Toquebook API (server/worker.js).",
  ];
  return L.join("\n");
}
const b64 = (s) => { const by = new TextEncoder().encode(s); let x = ""; for (let i = 0; i < by.length; i += 32768) x += String.fromCharCode.apply(null, by.subarray(i, i + 32768)); return btoa(x).replace(/.{76}/g, "$&\r\n"); };
export async function digest(env, t = now()) {
  const d = new Date(t);
  if (!env.DIGEST || !env.DIGEST_TO || d.getUTCDay() !== 1 || d.getUTCHours() !== 6) return false;
  const wk = day(t); if ((await one(env, "SELECT v FROM kv WHERE k = 'digest'"))?.v === wk) return false;
  await run(env, "INSERT INTO kv(k, v) VALUES ('digest', ?1) ON CONFLICT(k) DO UPDATE SET v = ?1", wk);
  const from = env.DIGEST_FROM || "chef@toquebook.app", text = await digestText(env, t);
  const raw = [`From: Toquebook <${from}>`, `To: ${env.DIGEST_TO}`, `Subject: Toquebook week to ${wk}`, `Date: ${d.toUTCString()}`, `Message-ID: <digest-${wk}-${rid(6)}@toquebook.app>`,
    "MIME-Version: 1.0", "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", b64(text)].join("\r\n");
  const EmailMessage = env.EmailMessage || (await import("cloudflare:email")).EmailMessage;
  await env.DIGEST.send(new EmailMessage(from, env.DIGEST_TO, raw));
  return true;
}

/* ---------- launch weeks: a short daily mail (08:00 Sofia), until DAILY_UNTIL ---------- */
// The weekly digest still comes on Monday; on the other days this one says what happened in the last 24 hours.
export const DAILY_UNTIL = "2026-12-31";
async function mailOwner(env, t, subject, text, file) {
  const from = env.DIGEST_FROM || "chef@toquebook.app", d = new Date(t), id = `<${subject.replace(/\W+/g, "-").slice(0, 30)}-${t}-${rid(6)}@toquebook.app>`;
  const head = [`From: Toquebook <${from}>`, `To: ${env.DIGEST_TO}`, `Subject: ${subject}`, `Date: ${d.toUTCString()}`, `Message-ID: ${id}`, "MIME-Version: 1.0"];
  let raw;
  if (!file) raw = [...head, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", b64(text)].join("\r\n");
  else {
    const B = "tq" + rid(16);
    let bin = ""; for (let i = 0; i < file.bytes.length; i += 32768) bin += String.fromCharCode.apply(null, file.bytes.subarray(i, i + 32768));
    raw = [...head, `Content-Type: multipart/mixed; boundary="${B}"`, "", `--${B}`, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", b64(text),
      `--${B}`, `Content-Type: ${file.type}; name="${file.name}"`, `Content-Disposition: attachment; filename="${file.name}"`, "Content-Transfer-Encoding: base64", "",
      btoa(bin).replace(/.{76}/g, "$&\r\n"), `--${B}--`, ""].join("\r\n");
  }
  const EmailMessage = env.EmailMessage || (await import("cloudflare:email")).EmailMessage;
  await env.DIGEST.send(new EmailMessage(from, env.DIGEST_TO, raw));
}
export async function dailyText(env, t = now()) {
  const from = day(t - 864e5), to = day(t);
  const ev = await all(env, "SELECT ev, SUM(n) AS n FROM stats WHERE day >= ?1 AND day < ?2 GROUP BY ev", from, to);
  const n = (e) => sumOf(ev, (r) => r.ev === e);
  const cnt = async (sql, ...a) => (await one(env, sql, ...a))?.n || 0;
  const ms = Date.parse(from), me = Date.parse(to);
  const errs = await all(env, "SELECT msg, v, SUM(n) AS n FROM errs WHERE day >= ?1 AND day < ?2 GROUP BY msg, v ORDER BY n DESC LIMIT 5", from, to);
  return [
    `Toquebook, ${from}`, "",
    `Opens: ${n("open")}, weekly-active pings: ${n("wau")}, real work: ${n("wau:work")}`,
    `New cooks: installed ${n("f:install")} > opened a tech card ${n("f:first_card")} > added to an order ${n("f:first_order")} > real work ${n("f:first_work")}`,
    `Files saved: ${sumOf(ev, (r) => r.ev.startsWith("file:"))}, cook mode finished: ${n("cook:done")}`,
    `Site: ${siteGoals(ev)}`,
    `New accounts: ${await cnt("SELECT COUNT(*) AS n FROM users WHERE created >= ?1 AND created < ?2", ms, me)}, new mistake reports: ${await cnt("SELECT COUNT(*) AS n FROM fixes WHERE at >= ?1 AND at < ?2", ms, me)}`, "",
    "ERRORS", ...(errs.length ? errs.map((e) => `${e.n}x ${e.msg} (v${e.v})`) : ["none"]), "",
    "Installs, crashes and reviews: https://play.google.com/console/u/1/developers",
    `Daily until ${DAILY_UNTIL}, then only the Monday digest. Sent by the Toquebook API (server/worker.js).`,
  ].join("\n");
}
export async function daily(env, t = now()) {
  const d = new Date(t);
  if (!env.DIGEST || !env.DIGEST_TO || d.getUTCHours() !== 6 || d.getUTCDay() === 1 || day(t) > DAILY_UNTIL) return false;
  if ((await one(env, "SELECT v FROM kv WHERE k = 'daily'"))?.v === day(t)) return false;
  await run(env, "INSERT INTO kv(k, v) VALUES ('daily', ?1) ON CONFLICT(k) DO UPDATE SET v = ?1", day(t));
  await mailOwner(env, t, `Toquebook day ${day(t - 864e5)}`, await dailyText(env, t));
  return true;
}

/* ---------- weekly backup of the database to the owner's mailbox (Sunday 03:00 UTC) ---------- */
// A copy outside Cloudflare: every table as JSON, gzipped, attached to one email. Session tokens are left out
// (everyone simply signs in again after a restore). Restore: docs/HOW-IT-WORKS.md.
const BACKUP_SKIP = new Set(["sessions", "appletokens", "slists"]);
const BACKUP_MAX = 20_000_000; // bytes of gzip; mail limit is about 25 MB
export async function backupData(env) {
  const tables = (await all(env, "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")).map((r) => r.name)
    .filter((n) => !BACKUP_SKIP.has(n) && !n.startsWith("sqlite_") && !n.startsWith("_cf_") && !n.startsWith("d1_"));
  const out = { app: "toquebook-db", v: 1, at: new Date().toISOString(), tables: {} };
  for (const name of tables) out.tables[name] = await all(env, `SELECT * FROM "${name}"`);
  return out;
}
export async function backup(env, t = now()) {
  const d = new Date(t);
  if (!env.DIGEST || !env.DIGEST_TO || d.getUTCDay() !== 0 || d.getUTCHours() !== 3) return false;
  if ((await one(env, "SELECT v FROM kv WHERE k = 'backup'"))?.v === day(t)) return false;
  await run(env, "INSERT INTO kv(k, v) VALUES ('backup', ?1) ON CONFLICT(k) DO UPDATE SET v = ?1", day(t));
  const data = await backupData(env), json = JSON.stringify(data);
  const gz = new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  const rows = Object.entries(data.tables).map(([k, v]) => `${k}: ${v.length}`).join(", ");
  if (gz.length > BACKUP_MAX) { await mailOwner(env, t, `Toquebook backup ${day(t)} TOO BIG`, `The database is ${Math.round(gz.length / 1e6)} MB gzipped, too big for one email. Time to move the backup to R2 or GitHub (see docs/HOW-IT-WORKS.md).\n\nRows: ${rows}`); return true; }
  await mailOwner(env, t, `Toquebook backup ${day(t)}`, `Weekly copy of the Toquebook database (accounts, kitchens, shared cards, reports). Keep this email; the attachment is private data.\n\nRows: ${rows}\nSize: ${Math.round(gz.length / 1024)} KB gzipped\n\nRestore: docs/HOW-IT-WORKS.md in the repository.`,
    { name: `toquebook-db-${day(t)}.json.gz`, type: "application/gzip", bytes: gz });
  return true;
}

/* ---------- is everything up? (cron, every 15 min) ---------- */
// Opens the app page, its offline worker and the website. Two failed rounds in a row -> one email to the owner;
// another when it works again. Uses the same Send email binding as the digest.
export const WATCH = ["https://app.toquebook.app/v3/", "https://app.toquebook.app/v3/sw.js", "https://app.toquebook.app/index.json", "https://toquebook.app/"];
export async function watch(env, t = now()) {
  const f = env.FETCH || fetch, bad = [];
  for (const u of WATCH) {
    try { const r = await f(u, { redirect: "manual", headers: { "User-Agent": "Toquebook-watch" }, cf: { cacheTtl: 0 } }); if (r.status !== 200) bad.push(u + " -> " + r.status); }
    catch (e) { bad.push(u + " -> " + String(e?.message || e).slice(0, 80)); }
  }
  const st = JSON.parse((await one(env, "SELECT v FROM kv WHERE k = 'watch'"))?.v || '{"fails":0,"down":false}');
  st.fails = bad.length ? st.fails + 1 : 0;
  let mail = null;
  if (bad.length && st.fails >= 2 && !st.down) { st.down = true; st.since = t; mail = ["Toquebook is DOWN", "These addresses did not answer 200 twice in a row (15 min apart):\n\n" + bad.join("\n") + "\n\nRoll back: GitHub > Actions > Deploy > Run workflow with the last good commit, or Cloudflare > Workers & Pages > project > Deployments > Rollback.\nPhones that already have the app keep working offline."]; }
  else if (!bad.length && st.down) { mail = ["Toquebook is back up", "Everything answers again. It was down for about " + Math.round((t - (st.since || t)) / 60000) + " min."]; st.down = false; delete st.since; }
  await run(env, "INSERT INTO kv(k, v) VALUES ('watch', ?1) ON CONFLICT(k) DO UPDATE SET v = ?1", JSON.stringify(st));
  if (mail && env.DIGEST && env.DIGEST_TO) {
    const from = env.DIGEST_FROM || "chef@toquebook.app", d = new Date(t);
    const raw = [`From: Toquebook <${from}>`, `To: ${env.DIGEST_TO}`, `Subject: ${mail[0]}`, `Date: ${d.toUTCString()}`, `Message-ID: <watch-${t}-${rid(6)}@toquebook.app>`,
      "MIME-Version: 1.0", "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", b64(mail[1])].join("\r\n");
    const EmailMessage = env.EmailMessage || (await import("cloudflare:email")).EmailMessage;
    await env.DIGEST.send(new EmailMessage(from, env.DIGEST_TO, raw));
  }
  return { bad, ...st, mailed: !!mail };
}

/* ---------- who is calling ---------- */
async function auth(req, env, need = true) {
  const t = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!t) { if (need) fail(401, "sign_in"); return null; }
  const s = await one(env, "SELECT uid, seen FROM sessions WHERE h = ?1", await sha(t));
  if (!s || s.seen < now() - SESSION_DAYS * 864e5) { if (need) fail(401, "sign_in"); return null; }
  if (s.seen < now() - 864e5) await run(env, "UPDATE sessions SET seen = ?1 WHERE h = ?2", now(), await sha(t));
  const u = await one(env, "SELECT id, email, name FROM users WHERE id = ?1", s.uid); if (!u && need) fail(401, "sign_in");
  return u;
}
const isAdmin = (u, env) => !!u && !!u.email && String(env.ADMIN_EMAILS || "").toLowerCase().split(",").map((x) => x.trim()).includes(u.email.toLowerCase());
async function member(env, kid, uid, roles = ["owner", "chef", "cook"]) {
  const m = await one(env, "SELECT role FROM members WHERE kid = ?1 AND uid = ?2", kid, uid);
  if (!m) fail(404, "no_kitchen"); if (!roles.includes(m.role)) fail(403, "role"); return m.role;
}
const touch = (env, kid) => run(env, "UPDATE kitchens SET rev = rev + 1 WHERE id = ?1", kid);

/* ---------- recipe by link ----------
   The person gives the address of a recipe page; the worker reads the recipe that the page itself publishes for search engines
   (schema.org JSON-LD). No AI, nothing stored, no picture taken. The address is not written down anywhere. */
const PAGE_MAX = 4e6;
function pageUrl(v, base) {
  let u; try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) || base ? v : "https://" + v, base); } catch { return null; }
  // public web addresses only: a name with a dot, the usual ports, no sign-in inside the address
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password) return null;
  if (!/^(?:[a-z0-9_-]+\.)+[a-z][a-z0-9-]*[a-z0-9]\.?$/i.test(u.hostname) || /(?:^|\.)(?:local|localhost|internal|intranet|lan|home|corp|test|arpa|onion)\.?$/i.test(u.hostname)) return null;
  u.hash = ""; return u;
}
async function pageText(u) {
  const stop = AbortSignal.timeout(9000);
  for (let hop = 0; hop < 5; hop++) {
    let r; try { r = await fetch(u.href, { redirect: "manual", signal: stop, headers: { Accept: "text/html,application/xhtml+xml", "Accept-Language": "en,es;q=0.8", "User-Agent": "Mozilla/5.0 (compatible; ToquebookRecipe/1.0; +https://toquebook.app)" } }); } catch { fail(502, "page_refused"); }
    if (r.status >= 300 && r.status < 400 && r.headers.get("Location")) { u = pageUrl(r.headers.get("Location"), u.href); if (!u) fail(400, "bad_url"); continue; }
    if (r.status === 404 || r.status === 410) fail(404, "page_missing");
    if (!r.ok || !r.body) fail(502, "page_refused");
    if (!/html|xml|text\/plain/i.test(r.headers.get("Content-Type") || "html")) fail(404, "no_recipe");
    const rd = r.body.getReader(), parts = []; let n = 0;
    try { for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; if (n > PAGE_MAX) { rd.cancel().catch(() => {}); break; } } } catch { fail(502, "page_refused"); }
    const all = new Uint8Array(n); let at = 0; for (const x of parts) { all.set(x, at); at += x.length; }
    const cs = /charset=["']?([\w-]+)/i.exec(r.headers.get("Content-Type") || "")?.[1] || "utf-8";
    let dec; try { dec = new TextDecoder(cs); } catch { dec = new TextDecoder(); }
    return [dec.decode(all), u.href];
  }
  fail(502, "page_refused");
}
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", deg: "°", frac12: "½", frac14: "¼", frac34: "¾", ndash: "–", mdash: "–", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", hellip: "…", eacute: "é", egrave: "è", ntilde: "ñ", aacute: "á", iacute: "í", oacute: "ó", uacute: "ú", uuml: "ü", ouml: "ö", auml: "ä", ccedil: "ç", times: "×" };
const unent = (s) => s.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z][a-z0-9]{1,8}));/gi, (m, d, h, n) => { if (n) return ENT[n] ?? ENT[n.toLowerCase()] ?? m; const c = d ? +d : parseInt(h, 16); return c > 8 && c < 0x110000 && !(c >= 0xd800 && c < 0xe000) ? String.fromCodePoint(c) : ""; });
/** Plain text of a field: entities twice (sites encode them twice), tags out, a line break kept as \n. */
const flat = (v) => unent(unent(String(v ?? ""))).replace(/<\s*(?:br|\/p|\/li|\/div)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, "").replace(/[^\S\n]+/g, " ").replace(/ ?\n[ \n]*/g, "\n").trim();
const line = (v, max) => flat(v).replace(/\n/g, " ").slice(0, max);
const arr = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
function findRecipe(o, deep = 0) {
  if (!o || typeof o !== "object" || deep > 8) return null;
  if (Array.isArray(o)) { for (const x of o) { const r = findRecipe(x, deep + 1); if (r) return r; } return null; }
  if (arr(o["@type"]).some((t) => /(?:^|[/:])Recipe$/i.test(String(t))) && (o.recipeIngredient || o.ingredients || o.recipeInstructions)) return o;
  for (const k of ["@graph", "mainEntity", "mainEntityOfPage", "itemListElement", "item", "hasPart"]) { const r = findRecipe(o[k], deep + 1); if (r) return r; }
  return null;
}
function steps(v, deep = 0) {
  if (deep > 4) return [];
  if (typeof v === "string") return flat(v).split("\n").map((x) => x.replace(/^\s*(?:step\s*)?\d{1,2}\s*[.):]\s+/i, "").trim()).filter(Boolean);
  if (Array.isArray(v)) return v.flatMap((x) => steps(x, deep + 1));
  if (!v || typeof v !== "object") return [];
  if (v.itemListElement) return steps(v.itemListElement, deep + 1);
  const t = line(v.text || v.description || v.name, 1500); return t ? [t] : [];
}
export function recipeOf(html) {
  for (const m of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    const raw = m[1].replace(/^\s*(?:<!--|\/\/<!\[CDATA\[|<!\[CDATA\[)|(?:-->|\/\/\]\]>|\]\]>)\s*$/g, "").trim(); let j;
    // eslint-disable-next-line no-control-regex
    try { j = JSON.parse(raw); } catch { try { j = JSON.parse(raw.replace(/[\u0000-\u001f]+/g, (c) => (c.includes("\n") ? "\\n" : " ")).replace(/\\n(?=\s*["{}[\],:])/g, " ").replace(/,\s*(?=[}\]])/g, "")); } catch { continue; } }
    const r = findRecipe(j); if (!r) continue;
    const ys = arr(r.recipeYield ?? r.yield).map((x) => line(typeof x === "object" ? x?.value ?? "" : x, 60)).filter(Boolean);
    const out = { name: line(r.name || r.headline, 140), y: ys.find((x) => /\D/.test(x)) || ys[0] || "", ing: arr(r.recipeIngredient || r.ingredients).flatMap((x) => flat(typeof x === "object" ? x?.name ?? "" : x).split("\n")).map((x) => x.trim().slice(0, 300)).filter(Boolean).slice(0, 100),
      steps: steps(r.recipeInstructions).map((x) => x.slice(0, 1500)).slice(0, 80), by: line(arr(r.author).map((x) => (typeof x === "object" ? x?.name || "" : x)).filter(Boolean)[0] || "", 80) };
    if (out.name && (out.ing.length || out.steps.length)) return out;
  }
  return null;
}

/* ---------- routes ---------- */
async function route(req, env, url, ctx) {
  const p = url.pathname.replace(/\/+$/, "") || "/", m = req.method, seg = p.split("/").filter(Boolean);
  const body = async () => { if (m === "GET" || m === "DELETE") return {}; try { return (await req.json()) || {}; } catch { fail(400, "bad_json"); } };

  if (p === "/") return { ok: true, service: "chefsheet-api", v: 3, google: env.GOOGLE_CLIENT_ID || "", googleIos: env.GOOGLE_IOS_CLIENT_ID || "" };

  /* anonymous usage counts: event names only, no ids */
  if (p === "/ev" && m === "POST") {
    const b = await body(), v = str(b.v, 20) || "?", evs = Array.isArray(b.ev) ? b.ev.slice(0, 40) : [];
    const good = [];
    if (tooMany(req)) return { ok: true }; // a flood from one address is dropped quietly: it must not use up the database's daily writes
    for (const e of evs) { const ev = str(e, 40); if (/^[a-z0-9:_-]+$/i.test(ev)) good.push(ev); }
    // one round trip for the whole batch instead of one write after another
    if (good.length) await env.DB.batch(good.map((ev) => env.DB.prepare("INSERT INTO stats(day, ev, v, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT(day, ev, v) DO UPDATE SET n = n + 1").bind(day(), ev, v)));
    if (v !== "site" && !b.ph) forwardEvents(env, ctx, v, good); // the site, and apps with PostHog on board (ph: 1), send to PostHog themselves
    return { ok: true };
  }
  if (p === "/recipe" && m === "POST") {
    if (tooMany(req, 30)) fail(429, "limit");
    const u = pageUrl(str((await body()).url, 2000)); if (!u) fail(400, "bad_url");
    const [html, at] = await pageText(u), r = recipeOf(html); if (!r) fail(404, "no_recipe");
    return { ...r, url: at };
  }
  /* chef services enquiry from toquebook.app/services/: one email to the owner, reply goes to the sender; 40 a day in all */
  if (p === "/enquiry" && m === "POST") {
    const b = await body();
    if (str(b.web, 100)) return { ok: true }; // the hidden field only bots fill in
    const mail = str(b.email, 120), name = str(b.name, 80), kind = str(b.kind, 80), msg = str(b.msg, 3000);
    if (!/^[^\s@<>",]+@[^\s@<>",]+\.[a-z]{2,}$/i.test(mail)) fail(400, "bad_email");
    if (!msg && !str(b.dishes, 200)) fail(400, "empty");
    if (!env.DIGEST || !env.DIGEST_TO) fail(503, "no_mail");
    const k = "enq:" + day(), n = +((await one(env, "SELECT v FROM kv WHERE k = ?1", k))?.v || 0);
    if (n >= 40) fail(429, "limit");
    await run(env, "INSERT INTO kv(k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?2", k, String(n + 1));
    const lines = [["Name", name], ["Email", mail], ["Need", kind], ["Dishes or guests", str(b.dishes, 200)], ["City / country", str(b.city, 120)], ["When", str(b.when, 120)], ["Language", str(b.lang, 5)], ["", ""], ["Message", ""], ["", msg]];
    const text = lines.map(([h, v]) => (h ? h + ": " : "") + v).join("\n").replace(/\n{3,}/g, "\n\n") + "\n\nSent from toquebook.app/services/. Reply to this email to answer.\n";
    const from = env.DIGEST_FROM || "chef@toquebook.app", t = now(), subj = ("Enquiry: " + (kind || "chef services") + (name ? " · " + name : "")).replace(/[\r\n]/g, " ").slice(0, 120);
    const raw = [`From: Toquebook <${from}>`, `To: ${env.DIGEST_TO}`, `Reply-To: ${mail}`, `Subject: =?UTF-8?B?${b64(subj).replace(/\s/g, "")}?=`, `Date: ${new Date(t).toUTCString()}`, `Message-ID: <enq-${t}-${rid(6)}@toquebook.app>`, "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", b64(text)].join("\r\n");
    const EmailMessage = env.EmailMessage || (await import("cloudflare:email")).EmailMessage;
    await env.DIGEST.send(new EmailMessage(from, env.DIGEST_TO, raw));
    return { ok: true };
  }
  /* anonymous error reports: error text, file:line, app version and screen; no ids */
  if (p === "/err" && m === "POST") {
    const b = await body(), v = str(b.v, 20) || "?", es = Array.isArray(b.e) ? b.e.slice(0, 5) : [];
    if (tooMany(req)) return { ok: true };
    const clean = (x, n) => str(x, n).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>").replace(/\?[^\s):]*/g, "");
    for (const e of es) {
      if (!e || typeof e !== "object") continue;
      const msg = clean(e.m, 200), src = clean(e.s, 120), route = clean(e.r, 40).replace(/[^#a-z0-9-]/gi, "");
      if (msg) { await run(env, "INSERT INTO errs(day, v, msg, src, route, n) VALUES (?1, ?2, ?3, ?4, ?5, 1) ON CONFLICT(day, v, msg, src, route) DO UPDATE SET n = n + 1", day(), v, msg, src, route); if (!b.s) forwardAppError(env, ctx, v, msg, src, route); } // s: 1 = the app has the Sentry SDK, which already sent it
    }
    return { ok: true };
  }
  if (p === "/errors" && m === "GET") {
    const u = await auth(req, env); if (!isAdmin(u, env)) fail(403, "admin");
    const from = day(now() - (Number(url.searchParams.get("days")) || 7) * 864e5);
    return { from, errors: await all(env, "SELECT v, msg, src, route, SUM(n) AS n, MAX(day) AS last FROM errs WHERE day >= ?1 GROUP BY v, msg, src, route ORDER BY n DESC LIMIT 100", from) };
  }
  if (p === "/stats" && m === "GET") {
    const u = await auth(req, env); if (!isAdmin(u, env)) fail(403, "admin");
    const from = day(now() - (Number(url.searchParams.get("days")) || 30) * 864e5);
    const rows = await all(env, "SELECT ev, SUM(n) AS n FROM stats WHERE day >= ?1 GROUP BY ev ORDER BY n DESC LIMIT 200", from);
    const byDay = await all(env, "SELECT day, SUM(n) AS n FROM stats WHERE day >= ?1 AND ev = 'open' GROUP BY day ORDER BY day", from);
    // weekly active and the main number (did real work this week), by the Monday-based week of the day they were counted
    const weekly = await all(env, "SELECT strftime('%Y-%W', day) AS wk, ev, SUM(n) AS n FROM stats WHERE day >= ?1 AND ev IN ('wau', 'wau:work', 'f:install') GROUP BY wk, ev ORDER BY wk", from);
    const users = await one(env, "SELECT COUNT(*) AS n FROM users"), kitchens = await one(env, "SELECT COUNT(*) AS n FROM kitchens"), posts = await one(env, "SELECT COUNT(*) AS n FROM community WHERE status = 'public'");
    return { from, events: rows, opens: byDay, weekly, users: users.n, kitchens: kitchens.n, community: posts.n };
  }

  /* public certificate check */
  if (seg[0] === "certs" && seg[1] && m === "GET") {
    const c = await one(env, "SELECT id, name, title, score, date FROM certs WHERE id = ?1", seg[1]); if (!c) fail(404, "not_found"); return { cert: c };
  }

  /* sign in and out */
  if ((p === "/auth/google" || p === "/auth/apple") && m === "POST") {
    const b = await body(), tok = str(b.credential, 4000), apple = p === "/auth/apple";
    const g = apple ? await verifyApple(tok, env, str(b.name, 60)) : await verifyGoogle(tok, env);
    let u = await one(env, "SELECT id, email, name FROM users WHERE sub = ?1", g.sub);
    if (!u) { u = { id: rid(), email: g.email, name: str(g.name, 60) }; await run(env, "INSERT INTO users(id, sub, email, name, created) VALUES (?1, ?2, ?3, ?4, ?5)", u.id, g.sub, u.email, u.name, now()); }
    else if (g.email && u.email !== g.email) { u.email = g.email; await run(env, "UPDATE users SET email = ?1 WHERE id = ?2", g.email, u.id); }
    const code = str(b.code, 2000);
    if (apple && code && appleReady(env)) { try { await keepAppleToken(env, u.id, code); } catch (e) { reportWorkerError(env, ctx, e, { where: "apple-token" }); } }
    const t = rid(32); await run(env, "INSERT INTO sessions(h, uid, created, seen) VALUES (?1, ?2, ?3, ?3)", await sha(t), u.id, now());
    return { token: t, user: u };
  }
  const u = await auth(req, env, false);
  if (p === "/auth/logout" && m === "POST") { const t = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, ""); if (t) await run(env, "DELETE FROM sessions WHERE h = ?1", await sha(t)); return { ok: true }; }

  /* community recipes, public and kitchen leaderboards, weekly scores: taken out of the app 05.12.2026, their routes removed
     09.12.2026 (old data stays in D1 and still goes with "delete my account") */

  /* a tech card shared by a private link (not listed anywhere) */
  if (p === "/share" && m === "POST") {
    const raw = await req.text(); if (raw.length > LIMITS.recipe) fail(413, "too_big");
    let b; try { b = JSON.parse(raw); } catch { fail(400, "bad_json"); }
    const d = b?.data, name = str(d?.name, 120); if (!name || !Array.isArray(d.ing) || !d.ing.length) fail(400, "not_recipe");
    await bump(env, await ipKey(req, "share"), LIMITS.shares);
    const id = rid(8); await run(env, "INSERT INTO shares(id, uid, name, data, at) VALUES (?1, ?2, ?3, ?4, ?5)", id, u?.id || "", name, JSON.stringify(d), now());
    return { id };
  }
  if (seg[0] === "share" && seg[1] && m === "GET") {
    const s = await one(env, "SELECT name, data, at FROM shares WHERE id = ?1", seg[1]); if (!s) fail(404, "not_found");
    await run(env, "UPDATE shares SET views = views + 1 WHERE id = ?1", seg[1]);
    return { recipe: { name: s.name, at: s.at, data: JSON.parse(s.data) } };
  }

  if (seg[0] === "list") return listRoute(req, env, url, seg, m, body);

  /* "Report a mistake" in a recipe: no account needed */
  if (p === "/fix" && m === "POST") {
    const b = await body(), rid_ = str(b.rid, 40), text = str(b.text, 500), kind = ["qty", "step", "allergen", "name", "other"].includes(b.kind) ? b.kind : "other";
    if (!rid_ || !text) fail(400, "empty");
    await bump(env, await ipKey(req, "fix"), LIMITS.fixes);
    await run(env, "INSERT INTO fixes(id, rid, name, kind, text, v, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)", rid(10), rid_, str(b.name, 120), kind, text, str(b.v, 20), now());
    return { ok: true };
  }

  /* reminders by web push: the device says when, the server only wakes it */
  if (p === "/push/key" && m === "GET") return { key: (await vapid(env)).pub };
  if (p === "/push" && (m === "POST" || m === "DELETE")) {
    const b = await body(), ep = pushEndpoint(b.endpoint);
    if (m === "DELETE") { await run(env, "DELETE FROM pushsubs WHERE endpoint = ?1", ep); return { ok: true }; }
    const tz = Math.max(-840, Math.min(840, Math.round(Number(b.tz) || 0)));
    const rem = (Array.isArray(b.rem) ? b.rem : []).slice(0, LIMITS.reminders).map((r) => ({ k: str(r?.k, 40), t: /^\d\d:\d\d$/.test(r?.t) ? r.t : "", d: /^\d{4}-\d\d-\d\d$/.test(r?.d) ? r.d : "", title: str(r?.title, 80), body: str(r?.body, 160), url: str(r?.url, 80).replace(/[^#a-z0-9?=&-]/gi, "") })).filter((r) => r.k && r.t && r.title);
    if (!rem.length) { await run(env, "DELETE FROM pushsubs WHERE endpoint = ?1", ep); return { ok: true, n: 0 }; }
    await run(env, "INSERT INTO pushsubs(id, endpoint, tz, rem, at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(endpoint) DO UPDATE SET tz = ?3, rem = ?4, at = ?5", rid(), ep, tz, JSON.stringify(rem), now());
    return { ok: true, n: rem.length };
  }
  if (p === "/push/msg" && m === "POST") {
    const b = await body(), ep = pushEndpoint(b.endpoint), s = await one(env, "SELECT msg FROM pushsubs WHERE endpoint = ?1", ep);
    if (s?.msg) await run(env, "UPDATE pushsubs SET msg = '' WHERE endpoint = ?1", ep);
    return { msg: s?.msg ? JSON.parse(s.msg) : null };
  }

  /* a student joins a class with the code and a name, without Google: a small account that holds only the name.
     Its token stays on this phone; leaving the class or "delete my account" removes it. */
  if (p === "/classes/join-guest" && m === "POST") {
    const b = await body(), cd = str(b.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, ""), name = str(b.name, 60); if (!name) fail(400, "name");
    const c = await one(env, "SELECT id, name FROM classes WHERE code = ?1", cd); if (!c) fail(404, "bad_code");
    const n = await one(env, "SELECT COUNT(*) AS n FROM cmembers WHERE cid = ?1", c.id); if (n.n >= LIMITS.students) fail(429, "full");
    await bump(env, await ipKey(req, "guest"), LIMITS.guests);
    const g = { id: rid(), email: "", name }; await run(env, "INSERT INTO users(id, sub, email, name, created) VALUES (?1, ?2, '', ?3, ?4)", g.id, "class:" + g.id, name, now());
    const t = rid(32); await run(env, "INSERT INTO sessions(h, uid, created, seen) VALUES (?1, ?2, ?3, ?3)", await sha(t), g.id, now());
    await run(env, "INSERT INTO cmembers(cid, uid, joined) VALUES (?1, ?2, ?3)", c.id, g.id, now());
    return { token: t, user: g, class: { id: c.id, name: c.name, role: "student" } };
  }

  /* everything below needs an account */
  if (!u) fail(401, "sign_in");

  if (p === "/me" && m === "GET") {
    const ks = await all(env, "SELECT k.id, k.name, m.role FROM members m JOIN kitchens k ON k.id = m.kid WHERE m.uid = ?1 ORDER BY k.name", u.id);
    const s = await one(env, "SELECT at, size FROM sync WHERE uid = ?1", u.id);
    const pr = await one(env, "SELECT nick, pub FROM profiles WHERE uid = ?1", u.id);
    return { user: u, kitchens: ks, sync: s || null, admin: isAdmin(u, env), profile: { nick: pr?.nick || "", pub: !!pr?.pub } };
  }
  if (p === "/me" && m === "PATCH") { const b = await body(), n = str(b.name, 60); if (n) await run(env, "UPDATE users SET name = ?1 WHERE id = ?2", n, u.id); return { ok: true, name: n || u.name }; }
  if (p === "/me/profile" && m === "PATCH") {
    const b = await body(), nick = str(b.nick, 24).replace(/[^\p{L}\p{N} ._-]/gu, "").trim();
    if (b.pub && nick.length < 2) fail(400, "nick");
    await run(env, "INSERT INTO profiles(uid, nick, pub) VALUES (?1, ?2, ?3) ON CONFLICT(uid) DO UPDATE SET nick = ?2, pub = ?3", u.id, nick, b.pub ? 1 : 0);
    return { ok: true, nick, pub: !!b.pub };
  }
  /* teacher mode: a class with a join code; the teacher assigns Learn modules with a due date and sees each student's progress */
  if (p === "/classes" && m === "GET") {
    const list = await all(env, "SELECT c.id, c.name, CASE WHEN c.owner = ?1 OR c.id IN (SELECT cid FROM cteachers WHERE uid = ?1) THEN 'teacher' ELSE 'student' END AS role, c.assign FROM classes c WHERE c.owner = ?1 OR c.id IN (SELECT cid FROM cmembers WHERE uid = ?1) OR c.id IN (SELECT cid FROM cteachers WHERE uid = ?1) ORDER BY c.created DESC", u.id);
    return { list: list.map((c) => ({ ...c, assign: JSON.parse(c.assign) })) };
  }
  if (p === "/classes" && m === "POST") {
    const b = await body(), name = str(b.name, 60); if (!name) fail(400, "name");
    const n = await one(env, "SELECT COUNT(*) AS n FROM classes WHERE owner = ?1", u.id); if (n.n >= LIMITS.classes) fail(429, "limit");
    const c = { id: rid(), name, code: code() };
    await run(env, "INSERT INTO classes(id, name, owner, code, created) VALUES (?1, ?2, ?3, ?4, ?5)", c.id, name, u.id, c.code, now());
    return { class: { ...c, role: "teacher" } };
  }
  if (p === "/classes/join" && m === "POST") {
    const b = await body(), cd = str(b.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, "");
    let c = await one(env, "SELECT id, name, owner FROM classes WHERE code = ?1", cd);
    if (!c) { // a second teacher joins with the teacher code
      const tc = await one(env, "SELECT c.id, c.name, c.owner FROM ctcodes t JOIN classes c ON c.id = t.cid WHERE t.code = ?1", cd); if (!tc) fail(404, "bad_code");
      if (tc.owner !== u.id && !(await one(env, "SELECT 1 AS x FROM cteachers WHERE cid = ?1 AND uid = ?2", tc.id, u.id))) {
        const n = await one(env, "SELECT COUNT(*) AS n FROM cteachers WHERE cid = ?1", tc.id); if (n.n >= LIMITS.teachers) fail(429, "full");
        await run(env, "DELETE FROM cmembers WHERE cid = ?1 AND uid = ?2", tc.id, u.id);
        await run(env, "INSERT INTO cteachers(cid, uid, joined) VALUES (?1, ?2, ?3)", tc.id, u.id, now());
      }
      return { class: { id: tc.id, name: tc.name, role: "teacher" } };
    }
    if (c.owner === u.id || (await one(env, "SELECT 1 AS x FROM cteachers WHERE cid = ?1 AND uid = ?2", c.id, u.id))) return { class: { id: c.id, name: c.name, role: "teacher" } };
    const have = await one(env, "SELECT 1 AS x FROM cmembers WHERE cid = ?1 AND uid = ?2", c.id, u.id);
    if (!have) { const n = await one(env, "SELECT COUNT(*) AS n FROM cmembers WHERE cid = ?1", c.id); if (n.n >= LIMITS.students) fail(429, "full");
      await run(env, "INSERT INTO cmembers(cid, uid, joined) VALUES (?1, ?2, ?3)", c.id, u.id, now()); }
    return { class: { id: c.id, name: c.name, role: "student" } };
  }
  if (seg[0] === "classes" && seg[1]) {
    const c = await one(env, "SELECT id, name, owner, code, assign FROM classes WHERE id = ?1", seg[1]); if (!c) fail(404, "not_found");
    const owner = c.owner === u.id, teacher = owner || !!(await one(env, "SELECT 1 AS x FROM cteachers WHERE cid = ?1 AND uid = ?2", c.id, u.id));
    const me = teacher ? null : await one(env, "SELECT prog FROM cmembers WHERE cid = ?1 AND uid = ?2", c.id, u.id);
    if (!teacher && !me) fail(403, "not_member");
    if (seg.length === 2 && m === "GET") {
      const base = { id: c.id, name: c.name, assign: JSON.parse(c.assign), role: teacher ? "teacher" : "student" };
      if (!teacher) return { class: base };
      const st = await all(env, "SELECT m.uid, u.name, m.prog, m.at, CASE WHEN u.email = '' THEN 1 ELSE 0 END AS guest FROM cmembers m JOIN users u ON u.id = m.uid WHERE m.cid = ?1 ORDER BY u.name", c.id);
      const ts = await all(env, "SELECT u.id AS uid, u.name FROM users u WHERE u.id = ?1 UNION ALL SELECT t.uid, u.name FROM cteachers t JOIN users u ON u.id = t.uid WHERE t.cid = ?2", c.owner, c.id);
      const tc = owner ? await one(env, "SELECT code FROM ctcodes WHERE cid = ?1", c.id) : null;
      return { class: { ...base, code: c.code, owner, tcode: tc?.code || "" }, teachers: ts.map((x) => ({ ...x, owner: x.uid === c.owner })), students: st.map((x) => ({ ...x, guest: !!x.guest, prog: JSON.parse(x.prog) })) };
    }
    if (seg.length === 2 && m === "PATCH") {
      if (!teacher) fail(403, "role"); const b = await body();
      if (str(b.name, 60)) await run(env, "UPDATE classes SET name = ?1 WHERE id = ?2", str(b.name, 60), c.id);
      if (Array.isArray(b.assign)) await run(env, "UPDATE classes SET assign = ?1 WHERE id = ?2", JSON.stringify(b.assign.slice(0, 80).map(cleanAssign).filter((a) => a.m)), c.id);
      if (b.newCode) await run(env, "UPDATE classes SET code = ?1 WHERE id = ?2", code(), c.id);
      if (b.teacherCode) { if (!owner) fail(403, "role"); await run(env, "INSERT INTO ctcodes(cid, code) VALUES (?1, ?2) ON CONFLICT(cid) DO UPDATE SET code = ?2", c.id, "T" + code().slice(1)); }
      return { ok: true };
    }
    if (seg.length === 2 && m === "DELETE") { if (!owner) fail(403, "role"); await dropClass(env, c.id); return { ok: true }; }
    if (seg[2] === "teachers" && seg[3] && m === "DELETE") {
      if (!owner && seg[3] !== u.id) fail(403, "role");
      await run(env, "DELETE FROM cteachers WHERE cid = ?1 AND uid = ?2", c.id, seg[3]); return { ok: true };
    }
    if (seg[2] === "progress" && m === "PUT") {
      if (teacher) return { ok: true }; const raw = await req.text(); if (raw.length > 20_000) fail(413, "too_big");
      let b; try { b = JSON.parse(raw); } catch { fail(400, "bad_json"); }
      await run(env, "UPDATE cmembers SET prog = ?1, at = ?2 WHERE cid = ?3 AND uid = ?4", JSON.stringify(b?.prog || {}), now(), c.id, u.id); return { ok: true };
    }
    if (seg[2] === "members" && seg[3] && m === "DELETE") {
      if (!teacher && seg[3] !== u.id) fail(403, "role");
      await run(env, "DELETE FROM cmembers WHERE cid = ?1 AND uid = ?2", c.id, seg[3]); return { ok: true };
    }
  }
  /* public chef page: /chef/<slug> on the API host. Off until the chef turns it on; shows only what they pick */
  if (p === "/me/page" && m === "GET") {
    const pg = await one(env, "SELECT slug, name, line, bio, cards, certs, pub, views, at FROM chefpages WHERE uid = ?1", u.id);
    return { page: pg ? { ...pg, cards: JSON.parse(pg.cards), certs: !!pg.certs, pub: !!pg.pub } : null };
  }
  if (p === "/me/page" && m === "PUT") {
    const raw = await req.text(); if (raw.length > LIMITS.page) fail(413, "too_big");
    let b; try { b = JSON.parse(raw); } catch { fail(400, "bad_json"); }
    const slug = str(b.slug, 30).toLowerCase(); if (!/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/.test(slug)) fail(400, "slug");
    const name = str(b.name, 60) || u.name, line = str(b.line, 80), bio = str(b.bio, 600);
    const cards = (Array.isArray(b.cards) ? b.cards : []).slice(0, LIMITS.pageCards).map((c) => ({ name: str(c?.name, 120), N: Math.max(1, Math.min(1000, Number(c?.N) || 1)),
      ing: (Array.isArray(c?.ing) ? c.ing : []).slice(0, 80).map((x) => [str(x?.[0], 120), typeof x?.[1] === "number" ? x[1] : str(x?.[1], 40), str(x?.[2] || "", 12)]),
      steps: (Array.isArray(c?.steps) ? c.steps : []).slice(0, 40).map((x) => str(x, 600)) })).filter((c) => c.name && c.ing.length);
    const taken = await one(env, "SELECT uid FROM chefpages WHERE slug = ?1", slug); if (taken && taken.uid !== u.id) fail(409, "slug_taken");
    await run(env, "INSERT INTO chefpages(uid, slug, name, line, bio, cards, certs, pub, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9) ON CONFLICT(uid) DO UPDATE SET slug = ?2, name = ?3, line = ?4, bio = ?5, cards = ?6, certs = ?7, pub = ?8, at = ?9",
      u.id, slug, name, line, bio, JSON.stringify(cards), b.certs === false ? 0 : 1, b.pub ? 1 : 0, now());
    // skills a chef or teacher signed off in Learn (station practice); shown with the certificates
    const skills = (Array.isArray(b.skills) ? b.skills : []).slice(0, LIMITS.skills).map((x) => ({ t: str(x?.t, 200), by: str(x?.by, 60), d: /^\d{4}-\d\d-\d\d$/.test(x?.d) ? x.d : "" })).filter((x) => x.t && x.by);
    await run(env, "INSERT INTO chefskills(uid, skills) VALUES (?1, ?2) ON CONFLICT(uid) DO UPDATE SET skills = ?2", u.id, JSON.stringify(skills));
    return { ok: true, slug, url: "/chef/" + slug };
  }
  if (p === "/me/page" && m === "DELETE") { await run(env, "DELETE FROM chefpages WHERE uid = ?1", u.id); await run(env, "DELETE FROM chefskills WHERE uid = ?1", u.id); return { ok: true }; }
  if (p === "/me" && m === "DELETE") {
    // Deletes the account and everything it owns. Kitchens it owns go with it. A failed call to Apple never stops the deletion.
    const at = await one(env, "SELECT rt FROM appletokens WHERE uid = ?1", u.id);
    if (at && appleReady(env)) { try { await appleCall(env, "/auth/revoke", { token: at.rt, token_type_hint: "refresh_token" }); } catch (e) { reportWorkerError(env, ctx, e, { where: "apple-revoke" }); } }
    for (const k of await all(env, "SELECT id FROM kitchens WHERE owner = ?1", u.id)) for (const t of ["members", "board", "krecipes", "korder", "kcards", "kreads"]) await run(env, `DELETE FROM ${t} WHERE kid = ?1`, k.id);
    await run(env, "DELETE FROM kitchens WHERE owner = ?1", u.id);
    for (const c of await all(env, "SELECT id FROM classes WHERE owner = ?1", u.id)) await dropClass(env, c.id);
    for (const t of ["sessions", "appletokens", "sync", "syncmeta", "members", "kreads", "chefpages", "chefskills", "cmembers", "cteachers", "certs", "community", "reports", "profiles", "scores", "shares"]) await run(env, `DELETE FROM ${t} WHERE uid = ?1`, u.id);
    await run(env, "DELETE FROM users WHERE id = ?1", u.id); return { ok: true };
  }

  /* cloud copy: the whole on-device backup, last write wins */
  if (p === "/sync" && m === "GET" && url.searchParams.get("meta")) { const s = await one(env, "SELECT device, at FROM syncmeta WHERE uid = ?1", u.id), o = await one(env, "SELECT at FROM sync WHERE uid = ?1", u.id); return { at: o?.at || 0, device: s?.device || "" }; }
  if (p === "/sync" && m === "GET") { const s = await one(env, "SELECT data, at FROM sync WHERE uid = ?1", u.id); return s ? { at: s.at, data: JSON.parse(s.data) } : { at: 0, data: null }; }
  if (p === "/sync" && m === "PUT") {
    const raw = await req.text(); if (raw.length > LIMITS.sync) fail(413, "too_big");
    let b; try { b = JSON.parse(raw); } catch { fail(400, "bad_json"); }
    if (!b?.data || b.data.app !== "chefsheet") fail(400, "not_backup");
    if (b.base != null) { const cur = await one(env, "SELECT at FROM sync WHERE uid = ?1", u.id); if ((cur?.at || 0) !== Number(b.base)) fail(409, "changed"); }
    const data = JSON.stringify(b.data), base = b.base == null ? null : Number(b.base);
    // the check and the write are one statement: of two devices saving at the same moment one gets "changed"; the time always grows, so a base never fits twice
    const s = await one(env, "INSERT INTO sync(uid, data, at, size) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(uid) DO UPDATE SET data = ?2, at = MAX(?3, sync.at + 1), size = ?4 WHERE ?5 IS NULL OR sync.at = ?5 RETURNING at", u.id, data, now(), data.length, base);
    if (!s) fail(409, "changed");
    const at = s.at;
    await run(env, "INSERT INTO syncmeta(uid, device, at) VALUES (?1, ?2, ?3) ON CONFLICT(uid) DO UPDATE SET device = ?2, at = ?3", u.id, str(b.device, 40), at);
    return { at };
  }

  /* kitchens and roles: owner (head chef), chef (edits the board and recipes), cook (ticks tasks) */
  if (p === "/kitchens" && m === "POST") {
    const b = await body(), name = str(b.name, 60); if (!name) fail(400, "name");
    const n = await one(env, "SELECT COUNT(*) AS n FROM kitchens WHERE owner = ?1", u.id); if (n.n >= LIMITS.kitchens) fail(429, "limit");
    const k = { id: rid(), name, code: code() };
    await run(env, "INSERT INTO kitchens(id, name, owner, code, created) VALUES (?1, ?2, ?3, ?4, ?5)", k.id, name, u.id, k.code, now());
    await run(env, "INSERT INTO members(kid, uid, role, joined) VALUES (?1, ?2, 'owner', ?3)", k.id, u.id, now());
    return { kitchen: { ...k, role: "owner" } };
  }
  if (p === "/kitchens/join" && m === "POST") {
    const b = await body(), c = str(b.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const k = await one(env, "SELECT id, name FROM kitchens WHERE code = ?1", c); if (!k) fail(404, "bad_code");
    const have = await one(env, "SELECT role FROM members WHERE kid = ?1 AND uid = ?2", k.id, u.id); if (have) return { kitchen: { ...k, role: have.role } };
    const n = await one(env, "SELECT COUNT(*) AS n FROM members WHERE kid = ?1", k.id); if (n.n >= LIMITS.members) fail(429, "full");
    await run(env, "INSERT INTO members(kid, uid, role, joined) VALUES (?1, ?2, 'cook', ?3)", k.id, u.id, now()); await touch(env, k.id);
    return { kitchen: { ...k, role: "cook" } };
  }
  if (seg[0] === "kitchens" && seg[1]) {
    const kid = seg[1], role = await member(env, kid, u.id), sub = seg.slice(2).join("/");
    const k = await one(env, "SELECT id, name, code, rev, owner FROM kitchens WHERE id = ?1", kid);
    if (!sub && m === "GET") {
      const ms = await all(env, "SELECT m.uid, u.name, m.role FROM members m JOIN users u ON u.id = m.uid WHERE m.kid = ?1 ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'chef' THEN 1 ELSE 2 END, u.name", kid);
      return { kitchen: { id: k.id, name: k.name, rev: k.rev, code: role === "cook" ? null : k.code }, role, me: u.id, members: ms };
    }
    if (!sub && m === "PATCH") {
      if (role !== "owner") fail(403, "role"); const b = await body();
      if (str(b.name, 60)) await run(env, "UPDATE kitchens SET name = ?1 WHERE id = ?2", str(b.name, 60), kid);
      if (b.newCode) await run(env, "UPDATE kitchens SET code = ?1 WHERE id = ?2", code(), kid);
      await touch(env, kid); return { ok: true };
    }
    if (!sub && m === "DELETE") {
      if (role !== "owner") fail(403, "role");
      for (const t of ["members", "board", "krecipes", "korder", "kcards", "kreads"]) await run(env, `DELETE FROM ${t} WHERE kid = ?1`, kid);
      await run(env, "DELETE FROM kitchens WHERE id = ?1", kid); return { ok: true };
    }
    if (seg[2] === "members" && seg[3]) {
      const who = seg[3], target = await one(env, "SELECT role FROM members WHERE kid = ?1 AND uid = ?2", kid, who); if (!target) fail(404, "not_found");
      if (m === "DELETE") {
        if (who !== u.id && role !== "owner") fail(403, "role"); if (target.role === "owner") fail(400, "owner_stays");
        await run(env, "DELETE FROM members WHERE kid = ?1 AND uid = ?2", kid, who); await touch(env, kid); return { ok: true };
      }
      if (m === "PATCH") {
        if (role !== "owner") fail(403, "role"); const b = await body(), r = b.role;
        if (!["chef", "cook", "owner"].includes(r) || who === u.id) fail(400, "role");
        if (r === "owner") { await run(env, "UPDATE members SET role = 'chef' WHERE kid = ?1 AND uid = ?2", kid, u.id); await run(env, "UPDATE kitchens SET owner = ?1 WHERE id = ?2", who, kid); }
        await run(env, "UPDATE members SET role = ?1 WHERE kid = ?2 AND uid = ?3", r, kid, who); await touch(env, kid); return { ok: true };
      }
    }
    /* live prep board: the app asks for changes every few seconds with the kitchen's rev */
    if (seg[2] === "board") {
      const tid = seg[3];
      if (!tid && m === "GET") {
        const d = str(url.searchParams.get("day"), 10) || day(), since = Number(url.searchParams.get("rev"));
        if (since && since === k.rev) return { rev: k.rev, same: true };
        return { rev: k.rev, day: d, tasks: await all(env, "SELECT id, text, qty, who, done, by, at, pos FROM board WHERE kid = ?1 AND day = ?2 ORDER BY pos, at", kid, d) };
      }
      if (!tid && m === "POST") {
        if (role === "cook") fail(403, "role"); const b = await body(), d = str(b.day, 10) || day();
        const items = (Array.isArray(b.tasks) ? b.tasks : [b]).slice(0, 100), out = [];
        const n = await one(env, "SELECT COUNT(*) AS n, MAX(pos) AS p FROM board WHERE kid = ?1 AND day = ?2", kid, d); if (n.n + items.length > LIMITS.board) fail(429, "limit");
        let pos = (n.p || 0) + 1;
        for (const x of items) { const text = str(x.text, 160); if (!text) continue; const t = { id: rid(), text, qty: str(x.qty, 40), who: str(x.who, 40) };
          await run(env, "INSERT INTO board(id, kid, day, text, qty, who, at, pos) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)", t.id, kid, d, t.text, t.qty, t.who, now(), pos++); out.push(t); }
        await touch(env, kid); return { added: out };
      }
      if (tid && (m === "PATCH" || m === "DELETE")) {
        const t = await one(env, "SELECT id FROM board WHERE id = ?1 AND kid = ?2", tid, kid); if (!t) fail(404, "not_found");
        if (m === "DELETE") { if (role === "cook") fail(403, "role"); await run(env, "DELETE FROM board WHERE id = ?1", tid); }
        else {
          const b = await body();
          if ("done" in b) await run(env, "UPDATE board SET done = ?1, by = ?2, at = ?3 WHERE id = ?4", b.done ? 1 : 0, b.done ? u.name : "", now(), tid);
          if (role !== "cook") { for (const f of ["text", "qty", "who"]) if (typeof b[f] === "string") await run(env, `UPDATE board SET ${f} = ?1 WHERE id = ?2`, str(b[f], f === "text" ? 160 : 40), tid); }
          else if (["text", "qty", "who"].some((f) => f in b)) fail(403, "role");
        }
        await touch(env, kid); return { ok: true };
      }
    }
    /* the order the chef shares with the brigade (read only for cooks) */
    if (seg[2] === "order") {
      if (m === "GET") { const o = await one(env, "SELECT data, by, at FROM korder WHERE kid = ?1", kid); return o ? { order: JSON.parse(o.data), by: o.by, at: o.at } : { order: null }; }
      if (role === "cook") fail(403, "role");
      if (m === "PUT") { const raw = await req.text(); if (raw.length > 200_000) fail(413, "too_big"); let b; try { b = JSON.parse(raw); } catch { fail(400, "bad_json"); } if (!Array.isArray(b?.data?.lines)) fail(400, "not_order");
        await run(env, "INSERT INTO korder(kid, data, by, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(kid) DO UPDATE SET data = ?2, by = ?3, at = ?4", kid, JSON.stringify(b.data), u.name, now()); await touch(env, kid); return { ok: true }; }
      if (m === "DELETE") { await run(env, "DELETE FROM korder WHERE kid = ?1", kid); await touch(env, kid); return { ok: true }; }
    }
    /* the kitchen's shared recipes (own recipes in the app format) */
    if (seg[2] === "recipes") {
      const r = seg[3];
      /* house cards: every change makes a new version with a "what changed" note; each cook confirms reading the version they cook from */
      if (!r && m === "GET") {
        const list = await all(env, "SELECT r.id, r.name, r.data, r.at, COALESCE(c.ver, 1) AS ver, COALESCE(c.note, '') AS note, COALESCE(c.by, '') AS by, (SELECT ver FROM kreads WHERE kid = r.kid AND rid = r.id AND uid = ?2) AS mine FROM krecipes r LEFT JOIN kcards c ON c.kid = r.kid AND c.rid = r.id WHERE r.kid = ?1 ORDER BY r.name", kid, u.id);
        const reads = role === "cook" ? [] : await all(env, "SELECT d.rid, d.ver, u.name FROM kreads d JOIN users u ON u.id = d.uid JOIN members m ON m.kid = d.kid AND m.uid = d.uid WHERE d.kid = ?1", kid);
        return { rev: k.rev, list: list.map(({ mine, ...x }) => ({ ...x, data: JSON.parse(x.data), read: mine != null && mine >= x.ver, readBy: role === "cook" ? undefined : reads.filter((d) => d.rid === x.id && d.ver >= x.ver).map((d) => d.name) })) };
      }
      if (r && seg[4] === "read" && m === "POST") {
        const c = await one(env, "SELECT COALESCE((SELECT ver FROM kcards WHERE kid = ?1 AND rid = ?2), 1) AS ver, (SELECT 1 FROM krecipes WHERE kid = ?1 AND id = ?2) AS ok", kid, r); if (!c?.ok) fail(404, "not_found");
        await run(env, "INSERT INTO kreads(kid, rid, uid, ver, at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(kid, rid, uid) DO UPDATE SET ver = ?4, at = ?5", kid, r, u.id, c.ver, now());
        await touch(env, kid); return { ok: true, ver: c.ver };
      }
      if (r && m === "PUT") {
        if (role === "cook") fail(403, "role"); const raw = await req.text(); if (raw.length > LIMITS.recipe) fail(413, "too_big");
        let b; try { b = JSON.parse(raw); } catch { fail(400, "bad_json"); }
        const name = str(b?.data?.name, 120); if (!name || !Array.isArray(b.data.ing)) fail(400, "not_recipe");
        const rid2 = str(r, 40), data = JSON.stringify(b.data), was = await one(env, "SELECT data FROM krecipes WHERE kid = ?1 AND id = ?2", kid, rid2);
        await run(env, "INSERT INTO krecipes(id, kid, uid, name, data, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(kid, id) DO UPDATE SET name = ?4, data = ?5, at = ?6, uid = ?3", rid2, kid, u.id, name, data, now());
        const note = str(b.note, 140), cur = await one(env, "SELECT ver FROM kcards WHERE kid = ?1 AND rid = ?2", kid, rid2);
        let ver = cur?.ver || 1; if (was && was.data !== data) ver++;
        if (!was || was.data !== data || note) await run(env, "INSERT INTO kcards(kid, rid, ver, note, by, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(kid, rid) DO UPDATE SET ver = ?3, note = ?4, by = ?5, at = ?6", kid, rid2, ver, note, u.name, now());
        await touch(env, kid); return { ok: true, ver };
      }
      if (r && m === "DELETE") { if (role === "cook") fail(403, "role"); for (const t of ["krecipes WHERE kid = ?1 AND id = ?2", "kcards WHERE kid = ?1 AND rid = ?2", "kreads WHERE kid = ?1 AND rid = ?2"]) await run(env, "DELETE FROM " + t, kid, r); await touch(env, kid); return { ok: true }; }
    }
    fail(404, "not_found");
  }

  /* verifiable certificates */
  if (p === "/certs" && m === "POST") {
    const b = await body(), title = str(b.title, 120), name = str(b.name, 80) || u.name, score = Math.max(0, Math.min(100, Math.round(Number(b.score) || 0)));
    if (!title) fail(400, "title");
    const same = await one(env, "SELECT id FROM certs WHERE uid = ?1 AND title = ?2 AND name = ?3", u.id, title, name);
    if (same) { await run(env, "UPDATE certs SET score = ?1, date = ?2 WHERE id = ?3", score, str(b.date, 10) || day(), same.id); return { id: same.id }; }
    await bump(env, "cert:" + u.id, LIMITS.certs);
    const id = rid(10); await run(env, "INSERT INTO certs(id, uid, name, title, score, date, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)", id, u.id, name, title, score, str(b.date, 10) || day(), now());
    return { id };
  }

  if (seg[0] === "share" && seg[1] && m === "DELETE") { const x = await one(env, "SELECT uid FROM shares WHERE id = ?1", seg[1]); if (!x) fail(404, "not_found"); if (x.uid !== u.id && !isAdmin(u, env)) fail(403, "role"); await run(env, "DELETE FROM shares WHERE id = ?1", seg[1]); return { ok: true }; }
  if (p === "/admin/fixes" && m === "GET") { if (!isAdmin(u, env)) fail(403, "admin"); const st = url.searchParams.get("status") || "new"; return { list: await all(env, "SELECT id, rid, name, kind, text, v, at, status FROM fixes WHERE status = ?1 ORDER BY at DESC LIMIT 200", st) }; }
  if (seg[0] === "admin" && seg[1] === "fixes" && seg[2] && m === "PATCH") { if (!isAdmin(u, env)) fail(403, "admin"); const b = await body(); if (!["new", "done", "no"].includes(b.status)) fail(400, "status"); await run(env, "UPDATE fixes SET status = ?1 WHERE id = ?2", b.status, seg[2]); return { ok: true }; }

  fail(404, "not_found");
}

/* ---------- certificate page anyone can open (from the QR on the certificate) ---------- */
async function certPage(id, env) {
  const c = await one(env, "SELECT name, title, score, date FROM certs WHERE id = ?1", id);
  const body = c ? `<p class="ok">Valid certificate</p><h1>${esc(c.name)}</h1><p>completed</p><h2>${esc(c.title)}</h2><p>Score ${c.score} % · ${esc(c.date)}</p>`
    : `<p class="no">Certificate not found</p><p>This code is not in the Toquebook register. Ask the person for the original link.</p>`;
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Toquebook certificate check</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:0;background:#f3f4f6;color:#14171b}main{max-width:520px;margin:40px auto;padding:32px 24px;background:#fff;border-radius:18px;box-shadow:0 2px 12px rgba(0,0,0,.08);text-align:center}
h1{font-size:28px;margin:6px 0}h2{font-size:20px;margin:6px 0 12px;color:#c2410c}.ok{color:#1f7a3a;font-weight:700}.no{color:#c92a2a;font-weight:700}small{color:#6a727c}
@media(prefers-color-scheme:dark){body{background:#111315;color:#eef0f2}main{background:#1b1e21}}</style></head>
<body><main>${body}<p><small>Toquebook · certificate ${esc(id)}</small></p></main></body></html>`, { status: c ? 200 : 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}

/* ---------- a shared tech card, readable in any browser; "Open in Toquebook" saves it ---------- */
async function sharePage(id, env) {
  const s = await one(env, "SELECT name, data, uid FROM shares WHERE id = ?1", id), d = s ? JSON.parse(s.data) : null;
  const cp = s?.uid ? await one(env, "SELECT slug, name FROM chefpages WHERE uid = ?1 AND pub = 1", s.uid) : null;
  const ing = d ? d.ing.map((x) => `<tr><td>${esc(x[0])}</td><td>${esc(x[1])} ${esc(x[2] || "g")}</td></tr>`).join("") : "";
  const steps = d && Array.isArray(d.steps) ? d.steps.map((x) => `<li>${esc(x)}</li>`).join("") : "";
  const body = d ? `<p class="k">Tech card · ${esc(d.N || 1)} portions</p><h1>${esc(s.name)}</h1><table>${ing}</table>${steps ? `<ol>${steps}</ol>` : ""}<a class="b" href="https://app.toquebook.app/v3/#shared-${esc(id)}">Open in Toquebook</a>${cp ? `<p style="text-align:center;margin:14px 0 0"><a href="/chef/${esc(cp.slug)}" style="color:#c2410c;font-weight:600">More from ${esc(cp.name)}</a></p>` : ""}`
    : `<h1>Not found</h1><p>This tech card was removed or the link is wrong.</p>`;
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(s?.name || "Toquebook")} · Toquebook</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:0;background:#f3f4f6;color:#14171b}main{max-width:560px;margin:32px auto;padding:28px 22px;background:#fff;border-radius:18px;box-shadow:0 2px 12px rgba(0,0,0,.08)}
h1{font-size:26px;margin:4px 0 14px}.k{color:#c2410c;font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:0}table{width:100%;border-collapse:collapse}td{padding:7px 0;border-bottom:1px solid #e5e7eb}td+td{text-align:right;white-space:nowrap}
ol{padding-left:20px}.b{display:block;margin-top:22px;text-align:center;background:#c2410c;color:#fff;text-decoration:none;font-weight:700;padding:13px;border-radius:12px}
@media(prefers-color-scheme:dark){body{background:#111315;color:#eef0f2}main{background:#1b1e21}td{border-color:#2a2e33}}</style></head><body><main>${body}</main></body></html>`,
    { status: d ? 200 : 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}

/* ---------- public chef page: name, line, about, picked tech cards, certificates; "Get Toquebook" closes the loop ---------- */
async function chefPage(slug, env) {
  const pg = /^[a-z0-9-]{3,30}$/.test(slug) ? await one(env, "SELECT uid, slug, name, line, bio, cards, certs FROM chefpages WHERE slug = ?1 AND pub = 1", slug) : null;
  const head = (t, d) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t)}</title><meta name="description" content="${esc(d)}">
<meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(d)}"><meta property="og:type" content="profile"><meta property="og:image" content="https://toquebook.app/og-site/home.jpg">
<style>body{font:16px/1.55 system-ui,sans-serif;margin:0;background:#f3f4f6;color:#14171b}main{max-width:640px;margin:28px auto;padding:0 16px}.c{background:#fff;border-radius:18px;box-shadow:0 2px 12px rgba(0,0,0,.08);padding:24px 22px;margin-bottom:14px}
.k{color:#c2410c;font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:0}h1{font-size:30px;margin:4px 0 2px}.ln{color:#4b525b;margin:0 0 12px;font-weight:600}.bio{white-space:pre-line;margin:0}
h2{font-size:18px;margin:0 0 8px}details{border-top:1px solid #e5e7eb;padding:12px 0}details:first-of-type{border-top:0}summary{cursor:pointer;font-weight:600;font-size:17px}summary small{color:#6a727c;font-weight:400}
table{width:100%;border-collapse:collapse;margin-top:8px}td{padding:6px 0;border-bottom:1px solid #eef0f2}td+td{text-align:right;white-space:nowrap;padding-left:12px}ol{padding-left:20px}
.sk{margin:0;padding:8px 0;border-top:1px solid #eef0f2}.sk:first-of-type{border-top:0}.sk small{display:block;color:#6a727c;font-size:13px}.sk b{color:#1f7a3a}
.ct a{display:block;padding:8px 0;color:#14171b;text-decoration:none;border-top:1px solid #eef0f2}.ct a:first-of-type{border-top:0}.ct b{color:#1f7a3a}
.b{display:block;text-align:center;background:#c2410c;color:#fff;text-decoration:none;font-weight:700;padding:14px;border-radius:12px}.f{text-align:center;color:#6a727c;font-size:13px}
@media(prefers-color-scheme:dark){body{background:#111315;color:#eef0f2}.c{background:#1b1e21}.ln{color:#b8bec6}td,details,.ct a{border-color:#2a2e33}.ct a{color:#eef0f2}}</style></head><body><main>`;
  const res = (h, st) => new Response(h + `</main></body></html>`, { status: st, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=120" } });
  if (!pg) return res(head("Chef page · Toquebook", "This chef page is not public.") + `<div class="c"><h1>Not found</h1><p>This chef page is not public, or the link is wrong.</p></div>`, 404);
  await run(env, "UPDATE chefpages SET views = views + 1 WHERE uid = ?1", pg.uid);
  const cards = JSON.parse(pg.cards || "[]"), certs = pg.certs ? await all(env, "SELECT id, title, score, date FROM certs WHERE uid = ?1 ORDER BY date DESC LIMIT 20", pg.uid) : [];
  const sk = pg.certs ? await one(env, "SELECT skills FROM chefskills WHERE uid = ?1", pg.uid) : null, skills = sk ? JSON.parse(sk.skills || "[]") : [];
  const q = (v) => (typeof v === "number" ? (v >= 1000 ? Math.round(v / 10) / 100 + " kg" : Math.round(v * 10) / 10 + " g") : esc(v));
  const cardHtml = cards.map((c) => `<details><summary>${esc(c.name)} <small>· ${esc(c.N)} portion${c.N > 1 ? "s" : ""}</small></summary><table>${c.ing.map((x) => `<tr><td>${esc(x[0])}</td><td>${typeof x[1] === "number" ? q(x[1]) : esc(x[1]) + (x[2] ? " " + esc(x[2]) : "")}</td></tr>`).join("")}</table>${c.steps.length ? `<ol>${c.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}</details>`).join("");
  const desc = (pg.line ? pg.line + ". " : "") + (pg.bio || "Tech cards by " + pg.name + " on Toquebook.");
  return res(head(pg.name + " · Chef · Toquebook", desc.slice(0, 160)) +
    `<div class="c"><p class="k">Chef</p><h1>${esc(pg.name)}</h1>${pg.line ? `<p class="ln">${esc(pg.line)}</p>` : ""}${pg.bio ? `<p class="bio">${esc(pg.bio)}</p>` : ""}</div>` +
    (cards.length ? `<div class="c"><h2>Tech cards · ${cards.length}</h2>${cardHtml}</div>` : "") +
    (certs.length ? `<div class="c ct"><h2>Certificates</h2>${certs.map((c) => `<a href="/c/${esc(c.id)}"><b>✓</b> ${esc(c.title)} · ${esc(c.score)} % · ${esc(c.date)}</a>`).join("")}</div>` : "") +
    (skills.length ? `<div class="c ct"><h2>Skills signed by a chef · ${skills.length}</h2>${skills.map((x) => `<p class="sk"><b>✓</b> ${esc(x.t)}<small>Accepted by ${esc(x.by)}${x.d ? " · " + esc(x.d) : ""}</small></p>`).join("")}</div>` : "") +
    `<div class="c"><a class="b" href="https://toquebook.app/?ref=chef">Make your own chef page with Toquebook</a><p class="f">Free professional tech cards, scaling and kitchen tools.</p></div>`, 200);
}

/* ---------- photo import (needs ANTHROPIC_API_KEY; kept from v1) ---------- */
const IMPORT_SCHEMA = { type: "object", additionalProperties: false, required: ["title", "portions", "ingredients", "steps", "notes"],
  properties: { title: { type: "string" }, portions: { type: "number" }, steps: { type: "array", items: { type: "string" } }, notes: { type: "string" },
    ingredients: { type: "array", items: { type: "object", additionalProperties: false, required: ["name", "qty", "unit"], properties: { name: { type: "string" }, qty: { type: "number" }, unit: { type: "string" } } } } } };
const IMPORT_PROMPT = `This is a photo of a professional kitchen tech card (recipe card). Extract it.
Translate dish and ingredient names to English, keep quantities exactly as written, convert units to g, kg, ml, l, pcs or tsp/tbsp.
portions = number of portions the card is written for (1 if not stated). steps = short imperative cooking steps.
If something is unreadable, leave it out and mention it in notes. If the photo is not a recipe, return an empty title.`;
async function photoImport(req, env) {
  if (!env.ANTHROPIC_API_KEY) fail(503, "not_enabled");
  let b; try { b = await req.json(); } catch { fail(400, "bad_json"); }
  const { image, media_type, device } = b || {};
  if (typeof image !== "string" || !image || image.length > 7_000_000) fail(400, "bad_image");
  if (!["image/jpeg", "image/png", "image/webp"].includes(media_type)) fail(400, "bad_type");
  if (typeof device !== "string" || !/^[a-z0-9-]{8,64}$/i.test(device)) fail(400, "bad_device");
  const n = await bump(env, device, LIMITS.imports);
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2026-10-21", "anthropic-beta": "server-side-fallback-2026-07-01" },
    body: JSON.stringify({ model: "claude-opus-5-5", max_tokens: 16000, fallbacks: "default", output_config: { effort: "low", format: { type: "json_schema", schema: IMPORT_SCHEMA } },
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type, data: image } }, { type: "text", text: IMPORT_PROMPT }] }] }) });
  if (!r.ok) fail(502, "ai_failed");
  const msg = await r.json(); if (msg.stop_reason === "refusal") fail(422, "refused");
  const text = (msg.content || []).find((x) => x.type === "text")?.text;
  try { return { recipe: JSON.parse(text), left: LIMITS.imports - n }; } catch { fail(502, "ai_bad_output"); }
}

export default {
  async scheduled(_ev, env, ctx) {
    const job = (name, p) => ctx.waitUntil(p.catch((e) => { console.error(name, e); return reportWorkerError(env, ctx, e, { cron: name }); }));
    job("tick", tick(env)); job("digest", digest(env)); job("watch", watch(env)); job("daily", daily(env)); job("backup", backup(env)); job("lists", tidyLists(env));
  },
  async fetch(req, env, ctx) {
    const h = cors(req);
    if (req.method === "OPTIONS") return new Response(null, { headers: h });
    const url = new URL(req.url);
    if (url.pathname === "/st" && req.method === "POST") return sentryTunnel(req, env, h);
    if (url.pathname.startsWith("/ph/")) return posthogProxy(req, env, url, h);
    try {
      await ready(env);
      if (url.pathname.startsWith("/c/") && req.method === "GET") return certPage(url.pathname.slice(3), env);
      if (url.pathname.startsWith("/s/") && req.method === "GET") return sharePage(url.pathname.slice(3), env);
      if (url.pathname.startsWith("/chef/") && req.method === "GET") return chefPage(decodeURIComponent(url.pathname.slice(6)).replace(/\/+$/, "").toLowerCase(), env);
      const out = url.pathname === "/import" && req.method === "POST" ? await photoImport(req, env) : await route(req, env, url, ctx);
      return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...h } });
    } catch (e) {
      const status = e instanceof E ? e.status : 500;
      if (status === 500) { console.error(e); reportWorkerError(env, ctx, e, { path: url.pathname.replace(/\/[A-Za-z0-9_-]{6,}(?=\/|$)/g, "/:id").slice(0, 60), method: req.method }); }
      return new Response(JSON.stringify({ error: e instanceof E ? e.code : "server" }), { status, headers: { "Content-Type": "application/json", ...h } });
    }
  },
};
