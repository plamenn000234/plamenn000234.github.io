// Checks the Android app 3.1 (Capacitor) on an emulator: node app/tests/android.mjs <app-debug.apk>
// Talks to the app's WebView through Chrome DevTools (debug builds allow it), with Playwright.
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { _android } from "playwright-core";

const APK = process.argv[2];
const PKG = "app.chefsheet";
const sh = (c) => execSync(c, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const adb = (c) => sh("adb " + c);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("cap-shots", { recursive: true });
const idx = JSON.parse(readFileSync(new URL("../../index.json", import.meta.url), "utf8"));
const [RID, RNAME] = idx.r[0];

let fails = 0;
async function test(name, fn) {
  try { await Promise.race([fn(), sleep(150000).then(() => { throw new Error("took over 150 s"); })]); console.log("ok   " + name); }
  catch (e) { fails++; console.log("FAIL " + name + "\n     " + String(e && e.message || e).split("\n")[0]); }
}
function check(ok, msg) { if (!ok) throw new Error(msg); }

// Playwright's Android support talks to the app's WebView over adb (debug builds allow it)
const [device] = await _android.devices();
if (!device) throw new Error("no emulator");
// a new WebView appears each time the app process starts: wait for that one, not one of a process that is gone
async function connect(fresh) {
  let wv = null;
  try { wv = fresh ? await fresh : await device.webView({ pkg: PKG }, { timeout: 60000 }); }
  catch (e) { console.log(diag()); throw new Error("no WebView to talk to: " + String(e.message).split("\n")[0]); }
  const p = await wv.page();
  p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("     console: " + m.text().slice(0, 200)); });
  p.on("pageerror", (e) => console.log("     page error: " + String(e).slice(0, 200)));
  for (let i = 0; i < 40 && !p.url().includes("app.toquebook.app/v3/"); i++) await sleep(1000);
  check(p.url().includes("app.toquebook.app/v3/"), "the app page did not open: " + p.url());
  try { await p.waitForFunction(() => (document.getElementById("app")?.innerText || "").length > 50, null, { timeout: 30000 }); }
  catch (e) {
    try { adb("shell screencap -p /sdcard/s.png"); adb("pull /sdcard/s.png cap-shots/stuck.png"); } catch {}
    console.log("     page: " + JSON.stringify(await p.evaluate(() => ({ url: location.href, ready: document.readyState, body: document.body?.innerHTML.slice(0, 600), scripts: [...document.scripts].map((x) => x.src) }))));
    console.log(diag());
    throw e;
  }
  return p;
}
function diag() {
  let out = "";
  try { out += "pid: " + adb(`shell pidof ${PKG}`) + "\n"; } catch { out += "app not running\n"; }
  try { out += adb("logcat -d -t 400").split("\n").filter((l) => /AndroidRuntime|Capacitor|chromium|FATAL|chefsheet/i.test(l)).slice(-40).join("\n"); } catch {}
  return out;
}
const next = () => device.waitForEvent("webview", { predicate: (w) => w.pkg() === PKG, timeout: 60000 });
const start = () => { const w = next(); adb(`shell am force-stop ${PKG}`); adb(`shell am start -W -n ${PKG}/.MainActivity`); return w; };
const net = (on) => { adb(`shell svc wifi ${on ? "enable" : "disable"}`); adb(`shell svc data ${on ? "enable" : "disable"}`); };

adb("install -r " + APK);
adb(`shell pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);

let page;
await test("first start with no internet at all: Today opens from the files inside the app", async () => {
  net(false); await sleep(2000);
  page = await connect(start());
  const t = await page.evaluate(() => document.getElementById("app").innerText);
  check(/tools/i.test(t), "Today has no tools: " + t.slice(0, 120));
  await page.screenshot({ path: "cap-shots/today-offline.png" });
});

await test("a tech card opens offline", async () => {
  await page.evaluate((id) => { location.hash = "#r-" + id; }, RID);
  await page.waitForFunction((n) => document.getElementById("app").innerText.includes(n), RNAME.split(" · ")[0], { timeout: 20000 });
  await page.screenshot({ path: "cap-shots/card-offline.png" });
});

await test("the Android bridge is there, no offline worker is registered", async () => {
  const r = await page.evaluate(async () => ({
    bridge: typeof (window).ChefsheetApp?.saveFile, shell: (window).ChefsheetApp?.shell?.(), cap: !!(window).Capacitor?.isNativePlatform?.(),
    sw: (await navigator.serviceWorker?.getRegistrations?.() || []).length, ua: navigator.userAgent.match(/ChefsheetApp\/\d+/)?.[0],
  }));
  check(r.bridge === "function" && r.shell === 3 && r.cap && r.sw === 0 && r.ua === "ChefsheetApp/7", JSON.stringify(r));
});

await test("with internet: the API answers from inside the app", async () => {
  net(true); await sleep(5000);
  const s = await page.evaluate(() => fetch("https://api.toquebook.app/", { cache: "no-store" }).then((r) => r.status, (e) => String(e)));
  check(typeof s === "number" && s < 500, "API: " + s);
});

await test("saved data survives an app update", async () => {
  await page.evaluate(() => localStorage.setItem("bb-android-test", "kept"));
  await sleep(8000); // the WebView writes localStorage to disk a few seconds later (a cook's data is long on disk by an update)
  adb("install -r " + APK);
  page = await connect(start());
  const v = await page.evaluate(() => localStorage.getItem("bb-android-test"));
  check(v === "kept", "after the update: " + v);
});

await test("a tech card link from toquebook.app opens that card in the app", async () => {
  adb(`shell am start -W -a android.intent.action.VIEW -d "https://toquebook.app/r/x-${RID}/" ${PKG}`);
  await sleep(3000);
  page = await connect();
  await page.waitForFunction((id) => location.hash === "#r-" + id, RID, { timeout: 20000 });
});

await test("back from a card returns to the previous screen", async () => {
  await page.evaluate(() => { location.hash = "#tools"; });
  await sleep(800);
  await page.evaluate((id) => { location.hash = "#r-" + id; }, RID);
  await sleep(800);
  adb("shell input keyevent KEYCODE_BACK");
  await page.waitForFunction(() => location.hash === "#tools", null, { timeout: 10000 });
  await page.screenshot({ path: "cap-shots/tools.png" });
});

// A stand-in for the server (toquebook-app.pages.dev): the built-in files, with one tech card changed.
await test("new tech cards from the server: downloaded in the background, used from the next start, also offline", async () => {
  const dist = new URL("../../cap_dist/", import.meta.url);
  const files = {};
  for (const p of ["index.json", "learn.json", "drops.json", ...readdirSync(new URL("r/", dist)).filter((f) => f.endsWith(".json")).map((f) => "r/" + f)]) files[p] = readFileSync(new URL(p, dist));
  const ix = JSON.parse(files["index.json"]); const row = ix.r.find((a) => a[0] === RID); row[1] = "Fresh From Server · Test Card";
  const slug = ix.folders[row[2]][1]; const coll = JSON.parse(files["r/" + slug + ".json"]); coll[RID].c[0][3][0] = "FRESHSTEP from the server. " + coll[RID].c[0][3][0];
  files["index.json"] = Buffer.from(JSON.stringify(ix)); files["r/" + slug + ".json"] = Buffer.from(JSON.stringify(coll));
  const f = {}; for (const [p, b] of Object.entries(files)) f[p] = createHash("sha1").update(b).digest("hex").slice(0, 12);
  files["data.json"] = Buffer.from(JSON.stringify({ v: "test" + Date.now(), f }));
  let hits = 0;
  const srv = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname.slice(1)); const b = files[p]; if (b && p !== "data.json") hits++; r.writeHead(b ? 200 : 404, { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" }); r.end(b || ""); }).listen(8799);
  try {
    adb("reverse tcp:8799 tcp:8799");
    net(true); await sleep(3000);
    await page.evaluate(() => { localStorage.setItem("cs-data-server", "http://localhost:8799/"); location.hash = "#settings"; });
    await page.getByText("Check for new tech cards").click();
    await page.waitForFunction(() => /New tech cards are ready/.test(document.body.innerText), null, { timeout: 60000 });
    check(hits === 2, "downloaded " + hits + " files, expected only the 2 that changed");
    await sleep(3000);
    net(false); await sleep(2000);
    page = await connect(start());
    await page.evaluate((id) => { location.hash = "#r-" + id; }, RID);
    await page.waitForFunction(() => document.body.innerText.includes("Fresh From Server") && document.body.innerText.includes("FRESHSTEP"), null, { timeout: 20000 });
    await page.screenshot({ path: "cap-shots/card-from-server.png" });
  } finally { srv.close(); net(true); }
});

console.log(fails ? `\n${fails} failed` : "\nall passed");
process.exit(fails ? 1 : 0);
