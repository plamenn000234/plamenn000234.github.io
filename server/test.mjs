// API tests for server/worker.js on Node (no Cloudflare needed): node --no-warnings server/test.mjs
import worker, { retryD1, tick, digest, watch, daily, backup, backupData, DAILY_UNTIL, listApply, tidyLists, LIST_DAYS } from "./worker.js";
import { gunzipSync } from "node:zlib";
import { env } from "./dev.mjs";
const E = env(); let failed = 0; const out = [];
async function api(method, path, body, token, extra = {}) {
  const r = await worker.fetch(new Request("http://x" + path, { method, headers: { "Content-Type": "application/json", Origin: "https://plamenn000234.github.io", ...(token ? { Authorization: "Bearer " + token } : {}), ...extra }, body: body ? JSON.stringify(body) : undefined }), E);
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j, h: r.headers };
}
async function test(name, fn) { try { await fn(); out.push("ok   " + name); } catch (e) { failed++; out.push("FAIL " + name + "\n     " + e.message); } }
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };
const ok = (c, m) => { if (!c) throw new Error(m); };
const login = async (id, email, name) => (await api("POST", "/auth/google", { credential: `dev:${id}:${email}:${name}` })).j;

let chef, cook, other, kid, code;
await test("health and CORS", async () => { const r = await api("GET", "/"); eq(r.j.v, 3, "v"); eq(r.h.get("access-control-allow-origin"), "https://plamenn000234.github.io", "cors"); });
await test("no account: private routes say sign_in", async () => { const r = await api("GET", "/me"); eq([r.s, r.j.error], [401, "sign_in"], "me"); });
await test("google sign-in makes a user once; bad token refused", async () => {
  chef = await login("1", "chef@example.com", "Plamen"); ok(chef.token && chef.user.id, "token");
  const again = await login("1", "chef@example.com", "Plamen"); eq(again.user.id, chef.user.id, "same user");
  cook = await login("2", "cook@example.com", "Ivan"); other = await login("3", "x@example.com", "Other");
  const bad = await api("POST", "/auth/google", { credential: "a.b.c" }); eq(bad.s, 401, "bad");
});
/* recipe by link: the pages are made up here, nothing goes out to the network */
const ld = (o) => `<html><head><title>x</title><script type="application/ld+json">${typeof o === "string" ? o : JSON.stringify(o)}</script></head><body>…</body></html>`;
async function withPages(pages, fn) {
  const real = globalThis.fetch, seen = [];
  globalThis.fetch = async (u, o) => { u = String(u?.url || u); seen.push([u, o]); const p = pages[u]; if (!p) throw new TypeError("no such host"); return typeof p === "string" ? new Response(p, { headers: { "Content-Type": "text/html; charset=utf-8" } }) : p; };
  try { return await fn(seen); } finally { globalThis.fetch = real; }
}
await test("recipe by link: name, portions, ingredients and steps of the page", async () => withPages({
  "https://example.com/stew": ld({ "@context": "https://schema.org", "@graph": [{ "@type": "WebPage" }, { "@type": ["Recipe", "NewsArticle"], name: "Beef &amp; ale stew", recipeYield: ["4", "4 servings"], recipeIngredient: ["1 kg  beef chuck", "<b>2</b> onions"],
    author: { "@type": "Person", name: "Jo" }, recipeInstructions: [{ "@type": "HowToSection", name: "Stew", itemListElement: [{ "@type": "HowToStep", text: "Brown the beef.<br>Add ale." }] }, { "@type": "HowToStep", name: "Rest", text: "Rest 10&nbsp;minutes." }] }] }),
}, async (seen) => {
  const r = await api("POST", "/recipe", { url: "https://example.com/stew#top" });
  eq(r.j, { name: "Beef & ale stew", y: "4 servings", ing: ["1 kg beef chuck", "2 onions"], steps: ["Brown the beef. Add ale.", "Rest 10 minutes."], by: "Jo", url: "https://example.com/stew" }, "recipe");
  eq(seen.length, 1, "one request"); ok(!JSON.stringify(seen[0][1].headers || {}).includes("plamen"), "nothing about the user goes out");
}));
await test("recipe by link: loose pages", async () => withPages({
  "https://a.example/1": ld('{"@type":"Recipe","name":"Soup","recipeYield":6,"recipeIngredient":["1 leek"],"recipeInstructions":"1. Cut the leek.\n2. Cook\tit."}'),
  "https://a.example/2": "<script type=application/ld+json>{broken</script>" + ld([{ "@type": "http://schema.org/Recipe", name: "Pie", ingredients: ["200 g flour"], recipeInstructions: ["Mix", { text: "Bake" }] }]),
}, async () => {
  const a = (await api("POST", "/recipe", { url: "a.example/1" })).j; eq([a.y, a.steps], ["6", ["Cut the leek.", "Cook it."]], "text steps");
  const b = (await api("POST", "/recipe", { url: "https://a.example/2" })).j; eq([b.name, b.ing, b.steps, b.y], ["Pie", ["200 g flour"], ["Mix", "Bake"], ""], "second block");
}));
await test("recipe by link: says why it did not work", async () => withPages({
  "https://e.example/none": ld({ "@type": "Article", name: "No recipe" }), "https://e.example/no": new Response("no", { status: 403 }), "https://e.example/gone": new Response("no", { status: 404 }),
  "https://e.example/pdf": new Response("%PDF", { headers: { "Content-Type": "application/pdf" } }), "https://e.example/in": new Response(null, { status: 302, headers: { Location: "http://127.0.0.1/admin" } }),
  "https://e.example/hop": new Response(null, { status: 301, headers: { Location: "/pie" } }), "https://e.example/pie": ld({ "@type": "Recipe", name: "Pie", recipeIngredient: ["1 egg"] }),
}, async (seen) => {
  const err = async (url) => (await api("POST", "/recipe", { url })).j.error;
  eq([await err("https://e.example/none"), await err("https://e.example/no"), await err("https://e.example/gone"), await err("https://e.example/pdf"), await err("https://nowhere.example/")], ["no_recipe", "page_refused", "page_missing", "no_recipe", "page_refused"], "reasons");
  const n = seen.length;
  for (const u of ["", "hello", "ftp://x.example/a", "http://localhost/a", "http://127.0.0.1/", "http://[::1]/", "http://10.0.0.1/a", "http://2130706433/", "https://x.example:8443/", "https://me:pw@x.example/", "http://db.internal/", "http://x.local/"]) eq(await err(u), "bad_url", u);
  eq(seen.length, n, "bad addresses are never asked"); eq(await err("https://e.example/in"), "bad_url", "a redirect inside");
  eq((await api("POST", "/recipe", { url: "https://e.example/hop" })).j.url, "https://e.example/pie", "a redirect");
}));
await test("cloud copy: put and get the backup", async () => {
  const data = { app: "chefsheet", v: 3, data: { "bb-favs": ["a"] } };
  const p = await api("PUT", "/sync", { data }, chef.token); ok(p.j.at > 0, "at");
  const g = await api("GET", "/sync", null, chef.token); eq(g.j.data, data, "data");
  eq((await api("PUT", "/sync", { data: { x: 1 } }, chef.token)).j.error, "not_backup", "check");
  eq((await api("GET", "/sync", null, cook.token)).j.data, null, "other user empty");
});
await test("kitchen: create, join by code, roles", async () => {
  const k = await api("POST", "/kitchens", { name: "Main kitchen" }, chef.token); kid = k.j.kitchen.id; code = k.j.kitchen.code; eq(k.j.kitchen.role, "owner", "owner");
  eq((await api("POST", "/kitchens/join", { code: "nope" }, cook.token)).j.error, "bad_code", "bad code");
  const j = await api("POST", "/kitchens/join", { code: code.toLowerCase() }, cook.token); eq(j.j.kitchen.role, "cook", "cook");
  const v = await api("GET", "/kitchens/" + kid, null, cook.token); eq(v.j.members.length, 2, "members"); eq(v.j.kitchen.code, null, "cook does not see code");
  eq((await api("GET", "/kitchens/" + kid, null, other.token)).s, 404, "outsider");
  eq((await api("PATCH", "/kitchens/" + kid + "/members/" + chef.user.id, { role: "cook" }, cook.token)).s, 403, "cook can't set roles");
  const me = await api("GET", "/me", null, cook.token); eq(me.j.kitchens.map((x) => x.role), ["cook"], "me kitchens");
});
await test("prep board: chef adds, cook ticks, cook can't edit, rev changes", async () => {
  const a = await api("POST", `/kitchens/${kid}/board`, { day: "2026-12-01", tasks: [{ text: "Peel onions", qty: "5 kg", who: "Ivan" }, { text: "Beef stock" }] }, chef.token); eq(a.j.added.length, 2, "added");
  eq((await api("POST", `/kitchens/${kid}/board`, { text: "x" }, cook.token)).s, 403, "cook add");
  const g = await api("GET", `/kitchens/${kid}/board?day=2026-12-01`, null, cook.token); eq(g.j.tasks.map((t) => t.text), ["Peel onions", "Beef stock"], "order");
  const same = await api("GET", `/kitchens/${kid}/board?day=2026-12-01&rev=${g.j.rev}`, null, cook.token); eq(same.j.same, true, "no change");
  const t = g.j.tasks[0].id; eq((await api("PATCH", `/kitchens/${kid}/board/${t}`, { done: true }, cook.token)).j.ok, true, "tick");
  eq((await api("PATCH", `/kitchens/${kid}/board/${t}`, { text: "y" }, cook.token)).s, 403, "cook edit");
  const g2 = await api("GET", `/kitchens/${kid}/board?day=2026-12-01&rev=${g.j.rev}`, null, chef.token); ok(g2.j.rev > g.j.rev && g2.j.tasks[0].done === 1 && g2.j.tasks[0].by === "Ivan", "ticked " + JSON.stringify(g2.j));
  eq((await api("DELETE", `/kitchens/${kid}/board/${t}`, null, chef.token)).j.ok, true, "delete");
});
await test("kitchen recipes: chef shares, cook reads", async () => {
  const r = { name: "House burger sauce", N: 10, algs: [3], ing: [["Mayonnaise", 500], ["Pickles", 100]], steps: ["Mix"] };
  eq((await api("PUT", `/kitchens/${kid}/recipes/m1`, { data: r }, chef.token)).j.ok, true, "put");
  eq((await api("PUT", `/kitchens/${kid}/recipes/m1`, { data: r }, cook.token)).s, 403, "cook put");
  eq((await api("GET", `/kitchens/${kid}/recipes`, null, cook.token)).j.list[0].data.name, "House burger sauce", "get");
});
await test("roles: make chef, chef can add, cook leaves", async () => {
  eq((await api("PATCH", `/kitchens/${kid}/members/${cook.user.id}`, { role: "chef" }, chef.token)).j.ok, true, "promote");
  eq((await api("POST", `/kitchens/${kid}/board`, { text: "Bread" }, cook.token)).j.added.length, 1, "chef adds");
  eq((await api("DELETE", `/kitchens/${kid}/members/${chef.user.id}`, null, cook.token)).s, 403, "can't remove owner");
  eq((await api("DELETE", `/kitchens/${kid}/members/${cook.user.id}`, null, cook.token)).j.ok, true, "leave");
  eq((await api("GET", "/kitchens/" + kid, null, cook.token)).s, 404, "gone");
});
await test("certificates: issue, public check page", async () => {
  const c = await api("POST", "/certs", { title: "Food safety basics", score: 92, date: "2026-11-27", name: "Ivan Petrov" }, cook.token); ok(c.j.id, "id");
  eq((await api("GET", "/certs/" + c.j.id)).j.cert.name, "Ivan Petrov", "json");
  const page = await api("GET", "/c/" + c.j.id); ok(String(page.j).includes("Valid certificate") && String(page.j).includes("Food safety basics"), "page");
  ok(String((await api("GET", "/c/zzzz")).j).includes("not found"), "missing");
  eq((await api("POST", "/certs", { title: "Food safety basics", score: 95, name: "Ivan Petrov" }, cook.token)).j.id, c.j.id, "same cert updated");
});
let cid;
await test("removed features: community, leaderboards and scores answer 404", async () => {
  for (const [m, u] of [["GET", "/community"], ["POST", "/community"], ["GET", "/leaders?week=2026-W49"], ["POST", "/scores"], ["GET", "/admin/community"]])
    eq((await api(m, u, m === "POST" ? { week: "2026-W49" } : null, chef.token)).s, 404, m + " " + u);
});
await test("error reports: anonymous, cleaned, admin only", async () => {
  await api("POST", "/err", { v: "3.0.0", e: [{ m: "x is undefined for maria@example.com", s: "index.js?v=2:10:5", r: "#r-abc?p=4" }, { m: "" }, "bad"] });
  await api("POST", "/err", { v: "3.0.0", e: [{ m: "x is undefined for maria@example.com", s: "index.js?v=2:10:5", r: "#r-abc?p=4" }] });
  const admin = await login("9", "admin@example.com", "Admin"); const r = await api("GET", "/errors", null, admin.token);
  const e = r.j.errors.find((x) => x.msg.startsWith("x is undefined"));
  eq(e && e.n, 2, "counted twice"); eq(e.msg.includes("@"), false, "email removed"); eq(e.route, "#r-abc", "query removed"); eq(e.src, "index.js:10:5", "src");
  const cook = await login("10", "cook2@example.com", "Cook"); eq((await api("GET", "/errors", null, cook.token)).s, 403, "not admin");
});

await test("anonymous stats: counts only, admin report", async () => {
  await api("POST", "/ev", { v: "3.0.0", ev: ["open", "tool:salt", "bad name!"] }); await api("POST", "/ev", { v: "3.0.0", ev: ["open"] });
  const admin = await login("9", "admin@example.com", "Admin"); const s = await api("GET", "/stats", null, admin.token);
  eq(s.j.events.find((x) => x.ev === "open").n, 2, "open"); ok(!s.j.events.some((x) => x.ev === "bad name!"), "filtered"); ok(s.j.users >= 4, "users");
  await api("POST", "/ev", { v: "3.0.0", ev: ["wau", "wau:work", "f:install", "f:first_card"] });
  const w = (await api("GET", "/stats", null, admin.token)).j.weekly;
  ok(w.some((x) => x.ev === "wau:work" && x.n === 1) && w.some((x) => x.ev === "f:install") && !w.some((x) => x.ev === "f:first_card"), JSON.stringify(w));
  eq((await api("GET", "/stats", null, chef.token)).s, 403, "not admin");
});
await test("anonymous counts: a flood from one address is dropped quietly", async () => {
  const admin = await login("9", "admin@example.com", "Admin"), before = (await api("GET", "/stats", null, admin.token)).j.events.find((x) => x.ev === "flood")?.n || 0;
  for (let i = 0; i < 70; i++) eq((await api("POST", "/ev", { v: "3.0.0", ev: ["flood"] }, null, { "CF-Connecting-IP": "203.0.113.7" })).j.ok, true, "always ok");
  const n = (await api("GET", "/stats", null, admin.token)).j.events.find((x) => x.ev === "flood").n - before;
  ok(n <= 60, "counted " + n);
});
await test("profile: nickname rules", async () => {
  const a = await login("20", "a@example.com", "Anna");
  eq((await api("PATCH", "/me/profile", { nick: "x", pub: true }, a.token)).j.error, "nick", "short nick");
  await api("PATCH", "/me/profile", { nick: "Anna <b>K", pub: true }, a.token);
  eq((await api("GET", "/me", null, a.token)).j.profile, { nick: "Anna bK", pub: true }, "profile in /me");
});
await test("shared tech card link: anyone opens it, HTML page, owner deletes", async () => {
  eq((await api("POST", "/share", { data: { name: "x", ing: [] } })).s, 400, "empty");
  const id = (await api("POST", "/share", { data: { name: "Beurre blanc", N: 4, ing: [["Butter", 250], ["Shallot", 40]], steps: ["Reduce", "Mount"] } }, cook.token)).j.id; ok(id, "id");
  eq((await api("GET", "/share/" + id)).j.recipe.data.ing.length, 2, "json");
  const page = String((await api("GET", "/s/" + id)).j); ok(page.includes("Beurre blanc") && page.includes("#shared-" + id), "page");
  eq((await api("DELETE", "/share/" + id, null, other.token)).s, 403, "not yours");
  eq((await api("DELETE", "/share/" + id, null, cook.token)).j.ok, true, "delete"); eq((await api("GET", "/share/" + id)).s, 404, "gone");
});
await test("report a recipe mistake: anonymous, admin list and close", async () => {
  eq((await api("POST", "/fix", { rid: "abc" })).s, 400, "empty");
  eq((await api("POST", "/fix", { rid: "abc", name: "Beef stock", kind: "qty", text: "Salt 10x too much", v: "3.0.0" })).j.ok, true, "sent");
  const admin = await login("9", "admin@example.com", "Admin"); const l = (await api("GET", "/admin/fixes", null, admin.token)).j.list;
  eq([l.length, l[0].kind, l[0].name], [1, "qty", "Beef stock"], "listed");
  await api("PATCH", "/admin/fixes/" + l[0].id, { status: "done" }, admin.token);
  eq((await api("GET", "/admin/fixes", null, admin.token)).j.list.length, 0, "closed"); eq((await api("GET", "/admin/fixes", null, cook.token)).s, 403, "not admin");
});
await test("sync: two devices saving at the same moment, only one goes through", async () => {
  const s = await login("race", "race@example.com", "Race"), data = (n) => ({ app: "chefsheet", n });
  const a = (await api("PUT", "/sync", { data: data(0), device: "phone", base: 0 }, s.token)).j.at;
  const r = await Promise.all(["phone", "tablet", "laptop"].map((device, i) => api("PUT", "/sync", { data: data(i + 1), device, base: a }, s.token)));
  eq(r.filter((x) => x.s === 200).length, 1, "saved"); eq(r.filter((x) => x.j.error === "changed").length, 2, "refused");
  const g = (await api("GET", "/sync", null, s.token)).j, i = r.findIndex((x) => x.s === 200); eq([g.data.n, g.at], [i + 1, r[i].j.at], "the one that was saved"); ok(g.at > a, "a later time than before");
  eq((await api("GET", "/sync?meta=1", null, s.token)).j.device, ["phone", "tablet", "laptop"][i], "its device");
});
await test("sync: meta, other device, stale base refused", async () => {
  const s = await login("30", "s@example.com", "Sync"), data = { app: "chefsheet", v: 3, data: {}, mt: {} };
  const a = (await api("PUT", "/sync", { data, device: "phone", base: 0 }, s.token)).j.at;
  eq((await api("GET", "/sync?meta=1", null, s.token)).j, { at: a, device: "phone" }, "meta");
  eq((await api("PUT", "/sync", { data, device: "tablet", base: 0 }, s.token)).j.error, "changed", "stale");
  ok((await api("PUT", "/sync", { data, device: "tablet", base: a }, s.token)).j.at >= a, "ok with base");
});
await test("kitchen order: chef shares, cook reads only", async () => {
  const a = await login("40", "o@example.com", "Olga"), b = await login("41", "p@example.com", "Petar");
  const k = (await api("POST", "/kitchens", { name: "Order kitchen" }, a.token)).j.kitchen; await api("POST", "/kitchens/join", { code: k.code }, b.token);
  eq((await api("GET", `/kitchens/${k.id}/order`, null, b.token)).j.order, null, "none");
  eq((await api("PUT", `/kitchens/${k.id}/order`, { data: { lines: [{ id: "r1", p: 40 }] } }, b.token)).s, 403, "cook");
  await api("PUT", `/kitchens/${k.id}/order`, { data: { name: "Banquet", lines: [{ id: "r1", p: 40 }] } }, a.token);
  const o = (await api("GET", `/kitchens/${k.id}/order`, null, b.token)).j; eq([o.order.name, o.by], ["Banquet", "Olga"], "read");
});
await test("reminders: subscribe, cron wakes once a day at local time, message, gone endpoint removed", async () => {
  const key = (await api("GET", "/push/key")).j.key; ok(key.length > 80, "key");
  eq((await api("POST", "/push", { endpoint: "https://evil.example.com/x", rem: [] })).j.error, "endpoint", "host allowlist");
  const ep = "https://fcm.googleapis.com/fcm/send/abc";
  await api("POST", "/push", { endpoint: ep, tz: -120, rem: [{ k: "card", t: "09:00", title: "Card of the day", body: "Keep your streak", url: "#learn" }, { k: "ny", t: "10:00", d: "2026-12-05", title: "New Year's Eve pack is open", url: "#season-new-year-2027" }] });
  const calls = []; const T = { ...E, FETCH: async (u, o) => { calls.push([u, o.headers.Authorization]); return new Response("", { status: 201 }); } };
  const at = (iso) => Date.parse(iso);
  eq(await tick(T, at("2026-12-05T06:30:00Z")), 0, "08:30 local: not yet");
  eq(await tick(T, at("2026-12-05T07:05:00Z")), 1, "09:05 local: card"); ok(/^vapid t=.+\..+\..+, k=/.test(calls[0][1]), "vapid header");
  eq((await api("POST", "/push/msg", { endpoint: ep })).j.msg.title, "Card of the day", "message"); eq((await api("POST", "/push/msg", { endpoint: ep })).j.msg, null, "taken once");
  eq(await tick(T, at("2026-12-05T07:20:00Z")), 0, "not twice a day");
  eq(await tick(T, at("2026-12-05T08:10:00Z")), 1, "the pack day"); eq((await api("POST", "/push/msg", { endpoint: ep })).j.msg.url, "#season-new-year-2027", "pack url");
  eq(await tick(T, at("2026-12-06T08:10:00Z")), 0, "pack only on its day... card window passed");
  const G = { ...E, FETCH: async () => new Response("", { status: 410 }) }; await tick(G, at("2026-12-07T07:05:00Z"));
  eq((await api("POST", "/push/msg", { endpoint: ep })).j.msg, null, "removed");
});
await test("weekly digest: Monday 06 UTC only, once a week, counts and errors in the mail", async () => {
  await api("POST", "/ev", { v: "3.9", ev: ["open", "open", "view:recipe", "tool:yield", "file:pdf", "cook:done", "wau", "wau", "wau:work", "f:install", "f:first_card"] });
  await api("POST", "/err", { v: "3.9", e: [{ m: "TypeError: x is undefined", s: "a.js:1", r: "#today" }] });
  const sent = []; class EM { constructor(f, t, raw) { this.f = f; this.t = t; this.raw = raw; } }
  const M = { ...E, DIGEST: { send: async (m) => sent.push(m) }, DIGEST_TO: "owner@example.com", EmailMessage: EM };
  const mon = new Date(); mon.setUTCDate(mon.getUTCDate() + ((8 - mon.getUTCDay()) % 7 || 7)); mon.setUTCHours(6, 5, 0, 0);
  // events were counted today; the digest covers the 7 days before its Monday, so look at the Monday after them
  eq(await digest(M, mon.getTime() - 3600e3), false, "05 UTC: not yet"); eq(await digest({ ...M, DIGEST: undefined }, mon.getTime()), false, "no binding");
  eq(await digest(M, mon.getTime()), true, "sent"); eq(await digest(M, mon.getTime() + 600e3), false, "once");
  const body = Buffer.from(sent[0].raw.split("\r\n\r\n")[1].replace(/\r\n/g, ""), "base64").toString();
  eq(sent[0].t, "owner@example.com", "to"); ok(/Opens: [2-9]/.test(body) && /PDF 1/.test(body) && /Cook mode finished: 1/.test(body) && /TypeError/.test(body) && /2 of 3 weekly active/.test(body) && /Installed 2 > opened a tech card 2 > added to an order 0/.test(body), body);
});
await test("daily launch mail: 06 UTC, not Monday, once a day, stops after DAILY_UNTIL", async () => {
  const sent = []; class EM { constructor(f, t, raw) { this.f = f; this.t = t; this.raw = raw; } }
  const M = { ...E, DIGEST: { send: async (m) => sent.push(m) }, DIGEST_TO: "owner@example.com", EmailMessage: EM };
  const tue = Date.parse("2026-12-08T06:05:00Z"), mon = Date.parse("2026-12-07T06:05:00Z");
  eq(await daily(M, tue - 3600e3), false, "05 UTC: not yet"); eq(await daily(M, mon), false, "Monday = digest day");
  eq(await daily(M, tue), true, "sent"); eq(await daily(M, tue + 600e3), false, "once a day");
  eq(await daily(M, tue + 864e5), true, "next day"); eq(await daily(M, Date.parse(DAILY_UNTIL + "T06:05:00Z") + 864e5), false, "after the launch weeks");
  const body = Buffer.from(sent[0].raw.split("\r\n\r\n")[1].replace(/\r\n/g, ""), "base64").toString();
  ok(/Toquebook day 2026-12-07/.test(sent[0].raw) && /Opens: \d+/.test(body) && /New cooks: installed/.test(body) && /ERRORS/.test(body), body);
});
await test("services enquiry: one mail with Reply-To, bad email refused, bots ignored", async () => {
  const sent = []; class EM { constructor(f, t, raw) { this.f = f; this.t = t; this.raw = raw; } }
  const M = { ...E, DIGEST: { send: async (m) => sent.push(m) }, DIGEST_TO: "owner@example.com", EmailMessage: EM };
  const post = async (b, env = M) => { const r = await worker.fetch(new Request("http://x/enquiry", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://toquebook.app" }, body: JSON.stringify(b) }), env); return { s: r.status, j: await r.json(), h: r.headers }; };
  const r = await post({ name: "Ana", email: "ana@example.com", kind: "Tech cards for my menu", dishes: "40 dishes", msg: "Hotel in Varna", lang: "en" });
  eq([r.s, r.j.ok], [200, true], "sent"); eq(r.h.get("access-control-allow-origin"), "https://toquebook.app", "cors"); eq(sent.length, 1, "one mail");
  ok(/Reply-To: ana@example.com/.test(sent[0].raw), "reply-to");
  const body = Buffer.from(sent[0].raw.split("\r\n\r\n")[1].replace(/\r\n/g, ""), "base64").toString(); ok(/40 dishes/.test(body) && /Hotel in Varna/.test(body), body);
  eq((await post({ email: "nope", msg: "x" })).j.error, "bad_email", "bad email");
  eq((await post({ email: "a@b.co", msg: "x", web: "http://spam" })).j.ok, true, "bot"); eq(sent.length, 1, "bot not mailed");
  eq((await post({ email: "a@b.co", msg: "x" }, { ...M, DIGEST: undefined })).s, 503, "no binding");
});
await test("weekly backup: Sunday 03 UTC, once, gzipped JSON attachment without sessions", async () => {
  const sent = []; class EM { constructor(f, t, raw) { this.f = f; this.t = t; this.raw = raw; } }
  const M = { ...E, DIGEST: { send: async (m) => sent.push(m) }, DIGEST_TO: "owner@example.com", EmailMessage: EM };
  const sun = Date.parse("2026-12-13T03:05:00Z");
  eq(await backup(M, sun - 3600e3), false, "02 UTC: not yet"); eq(await backup(M, sun + 864e5), false, "Monday: no");
  eq(await backup({ ...M, DIGEST: undefined }, sun), false, "no binding");
  eq(await backup(M, sun), true, "sent"); eq(await backup(M, sun + 600e3), false, "once");
  const raw = sent[0].raw, part = raw.split('filename="toquebook-db-2026-12-13.json.gz"')[1];
  ok(part, "attachment named"); const b64 = part.split("\r\n\r\n")[1].split("\r\n--")[0].replace(/\r\n/g, "");
  const data = JSON.parse(gunzipSync(Buffer.from(b64, "base64")).toString());
  eq(data.app, "toquebook-db", "format"); ok(!("sessions" in data.tables), "no session tokens"); ok(Array.isArray(data.tables.users) && Array.isArray(data.tables.stats) && data.tables.stats.length > 0, Object.keys(data.tables));
  eq(Object.keys((await backupData(M)).tables).length, Object.keys(data.tables).length, "same tables");
});
await test("uptime watch: mail after two failed rounds, once, and again when back", async () => {
  const sent = []; class EM { constructor(f, t, raw) { this.f = f; this.t = t; this.raw = raw; } }
  let status = 200; const W = { ...E, DIGEST: { send: async (m) => sent.push(m) }, DIGEST_TO: "owner@example.com", EmailMessage: EM, FETCH: async (u) => new Response("", { status: u.includes("sw.js") ? status : 200 }) };
  eq((await watch(W, 1e12)).mailed, false, "all fine");
  status = 308; eq((await watch(W, 1e12 + 9e5)).mailed, false, "first failure: wait");
  const r = await watch(W, 1e12 + 18e5); eq(r.mailed, true, "second failure: mail"); ok(/sw\.js -> 308/.test(r.bad[0]), r.bad);
  eq((await watch(W, 1e12 + 27e5)).mailed, false, "not again while down");
  status = 200; eq((await watch(W, 1e12 + 36e5)).mailed, true, "back up: mail"); eq(sent.length, 2, "two mails");
  ok(/DOWN/.test(sent[0].raw) && /back up/.test(sent[1].raw), "subjects");
});
await test("classes: lessons, practice and exams; a second teacher; students join without Google", async () => {
  const c = (await api("POST", "/classes", { name: "Group 2B" }, chef.token)).j.class;
  const assign = [{ m: "m4", due: "2030-01-31" }, { m: "l:roux" }, { m: "p:standard-cuts", due: "bad" }, { m: "x:abc", t: "Sauces check", mods: ["m6", "m4"], n: 500, min: 1 }];
  eq((await api("PATCH", "/classes/" + c.id, { assign }, chef.token)).j.ok, true, "assign");
  const g = (await api("GET", "/classes/" + c.id, null, chef.token)).j;
  eq(g.class.assign, [{ m: "m4", due: "2030-01-31" }, { m: "l:roux", due: "" }, { m: "p:standard-cuts", due: "" }, { m: "x:abc", due: "", t: "Sauces check", mods: ["m6", "m4"], n: 60, min: 5 }], "clean assign");
  eq(g.teachers.map((x) => [x.name, x.owner]), [["Plamen", true]], "one teacher"); eq(g.class.tcode, "", "no teacher code yet");
  // second teacher joins with the teacher code, sees the class and the students, can't delete it
  await api("PATCH", "/classes/" + c.id, { teacherCode: true }, chef.token);
  const tc = (await api("GET", "/classes/" + c.id, null, chef.token)).j.class.tcode; ok(/^T[A-Z0-9]{5}$/.test(tc), "teacher code " + tc);
  eq((await api("PATCH", "/classes/" + c.id, { teacherCode: true }, cook.token)).s, 403, "outsider");
  eq((await api("POST", "/classes/join", { code: tc }, cook.token)).j.class.role, "teacher", "joined as teacher");
  eq((await api("GET", "/classes", null, cook.token)).j.list.map((x) => x.role), ["teacher"], "list role");
  eq((await api("PATCH", "/classes/" + c.id, { teacherCode: true }, cook.token)).s, 403, "only the owner makes teacher codes");
  eq((await api("DELETE", "/classes/" + c.id, null, cook.token)).s, 403, "co-teacher can't delete");
  // a student joins with the class code and a name only
  eq((await api("POST", "/classes/join-guest", { code: "nope", name: "Lena" })).j.error, "bad_code", "bad code");
  eq((await api("POST", "/classes/join-guest", { code: c.code, name: " " })).j.error, "name", "name needed");
  const st = (await api("POST", "/classes/join-guest", { code: c.code.toLowerCase(), name: "Lena Student" })).j; ok(st.token && st.user.email === "" && st.class.role === "student", "guest");
  eq((await api("GET", "/me", null, st.token)).j.admin, false, "a student account is never admin");
  eq((await api("PUT", "/classes/" + c.id + "/progress", { prog: { done: 3 } }, st.token)).j.ok, true, "progress");
  const v = (await api("GET", "/classes/" + c.id, null, cook.token)).j; eq(v.students.map((x) => [x.name, x.guest, x.prog.done]), [["Lena Student", true, 3]], "co-teacher sees students");
  eq(v.teachers.length, 2, "two teachers"); eq(v.class.tcode, "", "co-teacher doesn't see the teacher code");
  eq((await api("GET", "/classes/" + c.id, null, st.token)).j.class.role, "student", "student view");
  eq((await api("DELETE", "/classes/" + c.id + "/teachers/" + cook.user.id, null, st.token)).s, 403, "student can't remove a teacher");
  eq((await api("DELETE", "/classes/" + c.id + "/teachers/" + cook.user.id, null, cook.token)).j.ok, true, "co-teacher leaves");
  eq((await api("GET", "/classes/" + c.id, null, cook.token)).s, 403, "gone");
  eq((await api("DELETE", "/me", null, st.token)).j.ok, true, "student deletes the account");
  eq((await api("GET", "/classes/" + c.id, null, chef.token)).j.students.length, 0, "no students");
  eq((await api("DELETE", "/classes/" + c.id, null, chef.token)).j.ok, true, "owner deletes");
});
await test("delete account removes data and owned kitchens; sign out", async () => {
  eq((await api("DELETE", "/me", null, chef.token)).j.ok, true, "delete");
  eq((await api("GET", "/me", null, chef.token)).s, 401, "session gone");
  eq((await api("POST", "/kitchens/join", { code }, other.token)).j.error, "bad_code", "kitchen gone");
  await api("POST", "/auth/logout", null, other.token); eq((await api("GET", "/me", null, other.token)).s, 401, "logged out");
});
await test("photo import is off without a key", async () => { eq((await api("POST", "/import", { image: "x" })).j.error, "not_enabled", "import"); });
await test("Sentry tunnel only for the app project; PostHog proxy only for intake paths", async () => {
  const st = (b) => worker.fetch(new Request("http://x/st", { method: "POST", body: b }), E).then((r) => r.status);
  eq(await st('{"dsn":"https://e6277bfff4620a8a435db1bdc4b6e3a9@o4512571812937728.ingest.de.sentry.io/4512571847540816"}\n{}\n'), 200, "app");
  eq(await st('{"dsn":"https://abc@o1.ingest.sentry.io/42"}\n{}\n'), 403, "other");
  eq(await st("not json"), 400, "bad");
  const ph = (p, m = "POST") => worker.fetch(new Request("http://x" + p, { method: m, body: m === "POST" ? "{}" : undefined }), E).then((r) => r.status);
  eq(await ph("/ph/i/v0/e/"), 200, "intake"); eq(await ph("/ph/api/projects/1", "GET"), 404, "api closed");
});
await test("real Google token shape: RS256 signature, audience, expiry", async () => {
  const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid: "k1", alg: "RS256" };
  const G = { ...E, DEV_AUTH: "0", GOOGLE_CLIENT_ID: "cid.apps.googleusercontent.com", FETCH: async () => new Response(JSON.stringify({ keys: [jwk] })) };
  const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const sign = async (pl) => { const h = b({ alg: "RS256", kid: "k1", typ: "JWT" }) + "." + b(pl); const sg = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kp.privateKey, new TextEncoder().encode(h)); return h + "." + Buffer.from(sg).toString("base64url"); };
  const call = async (tok) => { const r = await worker.fetch(new Request("http://x/auth/google", { method: "POST", body: JSON.stringify({ credential: tok }) }), G); return [r.status, await r.json()]; };
  const base = { iss: "https://accounts.google.com", aud: "cid.apps.googleusercontent.com", sub: "g-77", email: "g@example.com", email_verified: true, name: "G", exp: Math.floor(Date.now() / 1000) + 600 };
  const [s1, j1] = await call(await sign(base)); eq(s1, 200, "valid " + JSON.stringify(j1)); ok(j1.token, "token");
  eq((await call(await sign({ ...base, aud: "other" })))[1].error, "bad_audience", "aud");
  eq((await call(await sign({ ...base, exp: 1000 })))[1].error, "expired", "exp");
  const t = await sign(base); eq((await call(t.slice(0, -4) + "AAAA"))[1].error, "bad_token", "tampered");
});
await test("Google on iPhone: its own client id is accepted once it is set", async () => {
  const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid: "ios1", alg: "RS256" }, b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const h = b({ alg: "RS256", kid: "ios1" }) + "." + b({ iss: "https://accounts.google.com", aud: "ios.apps", sub: "g-ios", email: "gi@example.com", name: "GI", exp: Math.floor(Date.now() / 1000) + 600 });
  const tok = h + "." + Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kp.privateKey, new TextEncoder().encode(h))).toString("base64url");
  const real = Date.now; Date.now = () => real() + 120e3; // past the one-minute guard, so the new key is fetched
  try {
    const call = async (x) => { const r = await worker.fetch(new Request("http://x/auth/google", { method: "POST", body: JSON.stringify({ credential: tok }) }), { ...E, DEV_AUTH: "0", GOOGLE_CLIENT_ID: "web.apps", SENTRY_OFF: "1", FETCH: async () => new Response(JSON.stringify({ keys: [jwk] })), ...x }); return [r.status, (await r.json()).error]; };
    eq(await call({}), [401, "bad_audience"], "not set"); eq(await call({ GOOGLE_IOS_CLIENT_ID: "ios.apps" }), [200, undefined], "set");
  } finally { Date.now = real; }
});
await test("Sign in with Apple: token checks, name kept from the first time, revoked with the account", async () => {
  const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid: "a1", alg: "RS256" }, b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const sign = async (pl) => { const h = b({ alg: "RS256", kid: "a1" }) + "." + b(pl); return h + "." + Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kp.privateKey, new TextEncoder().encode(h))).toString("base64url"); };
  const ec = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pem = "-----BEGIN PRIVATE KEY-----\n" + Buffer.from(await crypto.subtle.exportKey("pkcs8", ec.privateKey)).toString("base64").replace(/(.{64})/g, "$1\n") + "\n-----END PRIVATE KEY-----\n";
  const sent = []; let down = false;
  const G = { ...E, DEV_AUTH: "0", SENTRY_OFF: "1", APPLE_TEAM_ID: "TEAM", APPLE_KEY_ID: "KEY", APPLE_KEY: pem, FETCH: async (u, o) => {
    if (u.endsWith("/auth/keys")) return new Response(JSON.stringify({ keys: [jwk] }));
    const q = Object.fromEntries(new URLSearchParams(o.body)); sent.push([u, q]);
    if (down) return new Response('{"error":"server_error"}', { status: 500 });
    return new Response(u.endsWith("/auth/token") ? JSON.stringify({ refresh_token: "rt-" + q.code }) : ""); } };
  const call = async (method, path, body, token, env = G) => { const r = await worker.fetch(new Request("http://x" + path, { method, headers: { Origin: "capacitor://app.toquebook.app", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body ? JSON.stringify(body) : undefined }), env); return { s: r.status, j: await r.json(), h: r.headers }; };
  const base = { iss: "https://appleid.apple.com", aud: "app.toquebook", sub: "001.abc", email: "x9@privaterelay.appleid.com", email_verified: "true", exp: Math.floor(Date.now() / 1000) + 600 };
  const a = await call("POST", "/auth/apple", { credential: await sign(base), code: "c1", name: "Ana Petrova" }); eq([a.s, a.j.user.name], [200, "Ana Petrova"], "first time"); eq(a.h.get("access-control-allow-origin"), "capacitor://app.toquebook.app", "cors");
  const again = await call("POST", "/auth/apple", { credential: await sign({ ...base, email: undefined }), code: "c2" }); eq([again.j.user.id, again.j.user.name, again.j.user.email], [a.j.user.id, "Ana Petrova", base.email], "same user, name and email stay");
  for (const [x, e] of [[{ aud: "other.app" }, "bad_audience"], [{ iss: "https://accounts.google.com" }, "bad_issuer"], [{ exp: 1000 }, "expired"], [{ exp: undefined }, "expired"], [{ sub: "" }, "bad_token"]]) eq((await call("POST", "/auth/apple", { credential: await sign({ ...base, ...x }) })).j.error, e, e);
  const t = await sign(base); eq((await call("POST", "/auth/apple", { credential: t.slice(0, -4) + "AAAA" })).j.error, "bad_token", "tampered");
  const un = await call("POST", "/auth/apple", { credential: await sign({ ...base, sub: "002", email: "admin@example.com", email_verified: "false" }) }); eq([un.j.user.email, un.j.user.name], ["", "Chef"], "an unverified email is not kept"); eq((await call("GET", "/me", null, un.j.token)).j.admin, false, "and gives no admin rights");
  // the secret sent to Apple is a real ES256 signature with the right claims
  const [u1, q1] = sent[0], [h1, p1, s1] = q1.client_secret.split("."); eq([u1, q1.grant_type, q1.code, q1.client_id], ["https://appleid.apple.com/auth/token", "authorization_code", "c1", "app.toquebook"], "exchange");
  ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, ec.publicKey, Buffer.from(s1, "base64url"), new TextEncoder().encode(h1 + "." + p1)), "signature");
  const cl = JSON.parse(Buffer.from(p1, "base64url")); eq([cl.iss, cl.aud, cl.sub, JSON.parse(Buffer.from(h1, "base64url")).kid], ["TEAM", "https://appleid.apple.com", "app.toquebook", "KEY"], "claims");
  ok(!("appletokens" in (await backupData(G)).tables), "Apple tokens are not in the mailed backup");
  eq((await call("DELETE", "/me", null, a.j.token)).j.ok, true, "deleted"); const last = sent.at(-1); eq([last[0], last[1].token, last[1].token_type_hint], ["https://appleid.apple.com/auth/revoke", "rt-c2", "refresh_token"], "revoked");
  eq((await call("GET", "/me", null, a.j.token)).s, 401, "gone"); eq(await G.DB.prepare("SELECT count(*) n FROM appletokens").first().then((r) => r.n), 0, "token gone");
  // Apple down: signing in and deleting still work; without the key nothing is sent
  const c = await call("POST", "/auth/apple", { credential: await sign({ ...base, sub: "003" }), code: "c3" }); down = true; eq((await call("DELETE", "/me", null, c.j.token)).j.ok, true, "delete with Apple down");
  eq((await call("POST", "/auth/apple", { credential: await sign({ ...base, sub: "004" }), code: "c4" })).s, 200, "sign in with Apple's token server down");
  const n = sent.length; eq((await call("POST", "/auth/apple", { credential: await sign({ ...base, sub: "005" }), code: "c5" }, "", { ...G, APPLE_KEY: "" })).s, 200, "no key"); eq(sent.length, n, "nothing sent");
});
await test("shopping list for two: no account, ticks from both phones, only the owner changes the recipes' lines", async () => {
  eq((await api("POST", "/list", { l: [], ops: [] })).s, 400, "empty");
  const L = [["h:onion", 3, "Onions", "3 (450 g)"], ["h:beef", 0, "Beef chuck", "650 g"]], A = (await api("POST", "/list", { l: L, ops: [["a", "Milk"], ["+", "h:onion"]] })).j;
  ok(A.id.length === 16 && A.w.length === 20, "id and key"); eq([A.own, A.done, A.rev], [["Milk"], ["h:onion"], 1], "start"); const u = "/list/" + A.id;
  const g = (await api("GET", u)).j; eq([g.l, g.w], [L, undefined], "the reader sees the lines, not the key"); eq((await api("GET", u + "?rev=1")).j, { id: A.id, rev: 1, same: true }, "nothing new");
  // both phones answer from the same state: both ticks stay
  const two = await Promise.all([api("POST", u, { ops: [["+", "h:beef"]] }), api("POST", u, { ops: [["a", "Coffee"], ["+", "o:Coffee"]] })]); eq(two.map((r) => r.s), [200, 200], "together");
  const s = (await api("GET", u)).j; eq([s.done.sort(), s.own], [["h:beef", "h:onion", "o:Coffee"], ["Milk", "Coffee"]], "merged"); eq(s.rev, 3, "two changes");
  eq((await api("POST", u, { ops: [["+", "h:beef"]] })).j.rev, 3, "the same tick again changes nothing");
  // a guest cannot rewrite the recipes' lines; the owner can, and a tick without its line goes
  eq((await api("POST", u, { l: [["h:x", 0, "X", ""]], ops: [] })).j.l, L, "guest lines ignored"); eq((await api("POST", u, { l: [["h:x", 0, "X", ""]], w: "wrong", ops: [] })).j.l, L, "wrong key");
  const o = (await api("POST", u, { l: [L[1]], w: A.w, ops: [["r", "Coffee"]] })).j; eq([o.l, o.done, o.own], [[L[1]], ["h:beef"], ["Milk"]], "owner");
  eq((await api("DELETE", u + "?w=no")).s, 403, "guest cannot close it"); eq((await api("DELETE", u + "?w=" + A.w)).j.ok, true, "closed"); eq([(await api("GET", u)).s, (await api("POST", u, { ops: [] })).s], [404, 404], "gone");
});
await test("shopping list: limits, rubbish in, old lists go", async () => {
  const d = listApply({ l: [["h:a", 0, "A", ""]], own: [], done: [] }, [null, 5, ["+"], ["+", "h:none"], ["zz", "h:a"], ...Array.from({ length: 90 }, (_, i) => ["a", "x" + i])]); eq([d.own.length, d.done], [60, []], "own lines are capped, unknown ticks dropped");
  const big = (await api("POST", "/list", { l: [...Array.from({ length: 300 }, (_, i) => ["h:" + i, i, "n".repeat(500), "a".repeat(500)]), "no", [1, 2]], ops: "no" })).j; ok(big.l.length === 200 && big.l[0][2].length === 90 && big.l[30][1] === 20, "lines are cut");
  const night = new Date(); night.setUTCHours(3, 5, 0, 0); eq(await tidyLists(E, +night), 0, "fresh lists stay"); eq(await tidyLists(E, +night + (LIST_DAYS + 2) * 864e5 + 36e5), 0, "not at this hour"); eq(await tidyLists(E, +night + (LIST_DAYS + 2) * 864e5), 1, "an old list goes");
});
await test("D1 blips are tried again, real errors are not", async () => {
  let n = 0; eq(await retryD1(async () => { if (++n < 3) throw new Error("D1_ERROR: Network connection lost."); return "ok"; }), "ok", "third try"); eq(n, 3, "tries");
  n = 0; let err = ""; try { await retryD1(async () => { n++; throw new Error("D1_ERROR: no such table: x"); }); } catch (e) { err = e.message; }
  eq([n, err], [1, "D1_ERROR: no such table: x"], "no retry for real errors");
  n = 0; err = ""; try { await retryD1(async () => { n++; throw new Error("D1_ERROR: Network connection lost."); }); } catch (e) { err = e.message; }
  eq(n, 3, "gives up after 3"); ok(err.includes("Network"), "error passed on");
});
console.log(out.join("\n")); console.log(failed ? `\n${failed} failed` : `\nall ${out.length} passed`); process.exit(failed ? 1 : 0);
