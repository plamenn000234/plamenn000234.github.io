// Checks the Android app 3.1 (Capacitor) on an emulator: node app/tests/android.mjs <app-debug.apk>
// Talks to the app's WebView through Chrome DevTools (debug builds allow it), with Playwright.
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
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
// Playwright may still write to the WebView of an app process that Android has just ended (a restart, a new screen size): that socket
// error is no result of a test, and thrown it ended the whole run. A test that needs the page fails by itself.
process.on("uncaughtException", (e) => { if (e?.code !== "EPIPE" && e?.code !== "ECONNRESET") { console.error(e); process.exit(1); } console.log("     socket of an old WebView: " + e.code); });
async function test(name, fn) {
  // a WebView that died in the test before (its renderer on the CI emulator) must not fail every test after it
  if (page?.isClosed()) { try { await sleep(3000); page = await connect(running() ? undefined : start()); } catch {} }
  try { await Promise.race([fn(), sleep(150000).then(() => { throw new Error("took over 150 s"); })]); console.log("ok   " + name); }
  catch (e) { fails++; console.log("FAIL " + name + "\n     " + String(e && e.message || e).split("\n")[0]); if (/closed/.test(String(e))) console.log(diag()); }
}
const running = () => { try { return !!adb(`shell pidof ${PKG}`).trim(); } catch { return false; } };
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
  try { out += adb("logcat -b crash -d -t 60"); } catch {}
  try { out += adb("logcat -d -t 400").split("\n").filter((l) => /AndroidRuntime|Capacitor|chromium|FATAL|chefsheet/i.test(l)).slice(-40).join("\n"); } catch {}
  return out;
}
const next = () => device.waitForEvent("webview", { predicate: (w) => w.pkg() === PKG, timeout: 60000 });
const start = () => { const w = next(); adb(`shell am force-stop ${PKG}`); adb(`shell am start -W -n ${PKG}/.MainActivity`); return w; };
const net = (on) => { adb(`shell svc wifi ${on ? "enable" : "disable"}`); adb(`shell svc data ${on ? "enable" : "disable"}`); };

// At every start the WebView itself (in every app that has one) reads its spare fonts from Google Play Services inside the app's
// process. On a fresh emulator Play Services updates itself and restarts, and Android then ends whoever is reading from it.
// The app can't change that, so the walk turns this one reading off; debug system images take WebView flags from this file.
adb(`shell "echo '_ --disable-features=AndroidDownloadableFontsMatching,GMSCoreEmoji' > /data/local/tmp/webview-command-line"`);
adb("shell chmod 644 /data/local/tmp/webview-command-line");
adb("install -r " + APK);
adb(`shell pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);

let page;
await test("first start with no internet at all: Today opens from the files inside the app", async () => {
  net(false); await sleep(2000);
  page = await connect(start());
  const t = await page.evaluate(() => document.getElementById("app").innerText);
  check(/tools/i.test(t), "Today has no tools: " + t.slice(0, 120));
  await page.evaluate(() => localStorage.setItem("cs-data-check", String(Date.now()))); // no background check of the real server 15 s after a start: it met the check in the test below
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
  // right after an update the first WebView can be torn down and replaced within seconds (seen on the CI emulator):
  // then read from the one that replaced it; the data must still be there
  let v;
  try { v = await page.evaluate(() => localStorage.getItem("bb-android-test")); }
  catch (e) { if (!/closed/.test(String(e))) throw e; await sleep(3000); page = await connect(); v = await page.evaluate(() => localStorage.getItem("bb-android-test")); }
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

// 3.1.1 on phones: the keyboard was taken off the page twice (Capacitor's SystemBars and our own insets), the page
// shrank to a strip under the search field and the results seemed gone. The page must lose about one keyboard of height.
await test("typing in search: the page shrinks once for the keyboard, results stay in view", async () => {
  await page.evaluate(() => { location.hash = "#recipes"; });
  const inp = page.locator('input[aria-label="Search recipes"]'); await inp.waitFor({ timeout: 20000 });
  const h0 = await page.evaluate(() => innerHeight), dpr = await page.evaluate(() => devicePixelRatio);
  // the dump waits for a still screen; a moving Fuego or a slow emulator can refuse it once
  for (let i = 0; ; i++) { try { adb("shell uiautomator dump /sdcard/ui.xml"); break; } catch (e) { if (i > 3) throw e; await sleep(3000); } }
  const ui = adb("shell cat /sdcard/ui.xml");
  const wv = ui.match(/class="android\.webkit\.WebView"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  check(wv, "no WebView in the screen dump");
  const box = await inp.boundingBox();
  adb(`shell input tap ${Math.round(+wv[1] + (box.x + 40) * dpr)} ${Math.round(+wv[2] + (box.y + box.height / 2) * dpr)}`);
  await sleep(2500);
  await inp.pressSequentially("Pickled gar", { delay: 30 }); await sleep(1500);
  const r = await page.evaluate(() => ({ h: innerHeight, kb: document.documentElement.classList.contains("kb"), rows: [...document.querySelectorAll("main .list > *")].filter((e) => { const b = e.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0; }).length }));
  try { adb("shell screencap -p /sdcard/k.png"); adb("pull /sdcard/k.png cap-shots/keyboard-search.png"); } catch {}
  console.log("     page height " + h0 + " -> " + r.h + " with the keyboard, " + r.rows + " result rows in view, tabs hidden: " + r.kb);
  adb("shell input keyevent KEYCODE_BACK"); await sleep(1000);
  if (r.h > h0 * 0.95) { console.log("     the emulator showed no on-screen keyboard: nothing to measure"); return; }
  check(r.h > h0 * 0.42, `the page shrank from ${h0} to ${r.h} px: the keyboard is taken off twice`);
  check(r.rows >= 1, "no search result in view above the keyboard");
});

// A stand-in for the server (toquebook-app.pages.dev): the built-in files, with one tech card changed.
await test("new tech cards from the server: downloaded in the background, used from the next start, also offline", async () => {
  const dist = new URL("../../cap_dist/", import.meta.url);
  const files = {};
  for (const p of ["index.json", "learn.json", "drops.json", ...readdirSync(new URL("r/", dist)).filter((f) => f.endsWith(".json")).map((f) => "r/" + f), ...readdirSync(new URL("lessons/", dist)).filter((f) => f.endsWith(".json")).map((f) => "lessons/" + f)]) files[p] = readFileSync(new URL(p, dist));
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
    await page.evaluate(() => { localStorage.setItem("cs-data-server", "http://localhost:8799/"); localStorage.setItem("cs-data-check", String(Date.now())); location.hash = "#settings-offline"; });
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

const top = () => adb("shell dumpsys activity activities").split("\n").find((l) => /mResumedActivity|topResumedActivity/.test(l)) || "";
// Back closes a system window; on a busy emulator that takes seconds, and the first press may only close the keyboard in it
async function backToApp() {
  for (let i = 0; i < 24 && !top().includes(PKG); i++) { if (i % 8 === 0) adb("shell input keyevent KEYCODE_BACK"); await sleep(1000); }
  check(top().includes(PKG), "the app is not back in front: " + top().trim());
}
const notes = () => adb("shell dumpsys notification --noredact");

await test("save a file: Android's save dialog opens", async () => {
  net(true);
  adb(`shell appops set ${PKG} SCHEDULE_EXACT_ALARM allow`);
  await page.evaluate(() => { location.hash = "#tools"; });
  const r = await page.evaluate(() => (window).ChefsheetApp.saveFile("toquebook-test.csv", "text/csv", btoa("a,b\n1,2")));
  check(r === "ok", "saveFile: " + r);
  let t = ""; for (let i = 0; i < 20 && !/documentsui/i.test(t); i++) { await sleep(500); t = top(); }
  check(/documentsui/i.test(t), "no save dialog: " + t.trim());
  await backToApp();
});

await test("share: Android's share sheet opens", async () => {
  await page.evaluate(() => (window).ChefsheetApp.shareText("Toquebook", "test"));
  let t = ""; for (let i = 0; i < 20 && !/Chooser|Resolver|intentresolver/i.test(t); i++) { await sleep(500); t = top(); }
  check(/Chooser|Resolver|intentresolver/i.test(t), "no share sheet: " + t.trim());
  adb("shell input keyevent KEYCODE_BACK"); await sleep(1500);
});

await test("a kitchen timer rings as a notification with the app in the background", async () => {
  await page.evaluate(() => (window).ChefsheetApp.setTimer("t-test", Date.now() + 4000, "Test timer: sauce"));
  adb("shell input keyevent KEYCODE_HOME");
  let n = ""; for (let i = 0; i < 30 && !n.includes("Test timer: sauce"); i++) { await sleep(1000); n = notes(); }
  check(n.includes("Test timer: sauce"), "no timer notification");
  await page.evaluate(() => (window).ChefsheetApp.cancelTimer("t-test"));
});

await test("a reminder is planned with Android", async () => {
  await page.evaluate(() => (window).ChefsheetApp.setReminder("r-test", Date.now() + 3600e3, "Test reminder", "Cooling check"));
  const a = adb("shell dumpsys alarm");
  check(a.includes("app.chefsheet.REMINDER"), "no reminder alarm");
  await page.evaluate(() => (window).ChefsheetApp.cancelReminder("r-test"));
});

await test("turning the phone keeps the open screen (no reload)", async () => {
  adb(`shell am start -n ${PKG}/.MainActivity`); await sleep(1500);
  await page.evaluate(() => { (window).__keep = 1; location.hash = "#tools"; });
  adb("shell settings put system accelerometer_rotation 0"); adb("shell settings put system user_rotation 1"); await sleep(2500);
  await page.screenshot({ path: "cap-shots/landscape.png" });
  const k = await page.evaluate(() => [(window).__keep, location.hash, document.getElementById("app").innerText.length]);
  adb("shell settings put system user_rotation 0"); await sleep(1500);
  check(k[0] === 1 && k[1] === "#tools" && k[2] > 50, "after turning: " + JSON.stringify(k));
});

// Plamen 15.12 (3.1.4): after minimising the app and opening it again the screen was white. These look at the real
// screen (adb screencap, not the page's own picture): the app must be drawn there, with many colours, not one flat background.
function screenColours() {
  const raw = execSync("adb exec-out screencap", { maxBuffer: 128e6 }); // width, height, format (+ colour space), then RGBA
  const w = raw.readUInt32LE(0), h = raw.readUInt32LE(4), off = raw.length - w * h * 4, seen = new Set();
  for (let y = Math.floor(h * 0.15); y < h * 0.85; y += 7) for (let x = 0; x < w; x += 7) {
    const i = off + (y * w + x) * 4; seen.add(((raw[i] >> 4) << 8) | ((raw[i + 1] >> 4) << 4) | (raw[i + 2] >> 4));
  }
  return seen.size;
}
const shot = (n) => { try { adb("shell screencap -p /sdcard/x.png"); adb("pull /sdcard/x.png cap-shots/" + n); } catch {} };

await test("minimise and come back: the app is drawn again, not a white screen", async () => {
  adb(`shell am start -n ${PKG}/.MainActivity`); await sleep(1500);
  await page.evaluate(() => { location.hash = "#today"; }); await sleep(3000);
  const before = screenColours();
  adb("shell input keyevent KEYCODE_HOME"); await sleep(8000);
  adb(`shell am start -n ${PKG}/.MainActivity`); await sleep(3000);
  const after = screenColours(), t = await page.evaluate(() => [document.visibilityState, document.getElementById("app").innerText.length]);
  shot("after-minimise.png");
  console.log(`     colours on the screen: ${before} before, ${after} after coming back`);
  check(t[0] === "visible" && t[1] > 50, "the page after coming back: " + JSON.stringify(t));
  check(after > 20 && after > before * 0.5, `the screen came back nearly flat: ${after} colours (was ${before})`);
});

await test("Android ends the page's renderer while the app is in the background: it opens again on the same screen", async () => {
  try {
    await page.evaluate(() => { location.hash = "#tools"; }); await sleep(1500);
    const pid = adb(`shell pidof ${PKG}`);
    adb("shell input keyevent KEYCODE_HOME"); await sleep(2000);
    adb("logcat -c");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Page.crash").catch(() => {});
    await sleep(3000);
    const log = adb("logcat -d -s Toquebook:W");
    check(/renderer gone/.test(log), "the app was not told the renderer was gone: " + log.replace(/\s+/g, " ").slice(-300));
    const line = (log.split("\n").find((l) => /renderer gone/.test(l)) || "").replace(/^.*Toquebook: /, "");
    console.log("     " + line);
    check(/opening again: https:\/\/app\.toquebook\.app\/\S*#tools/.test(line), "not reopening the same screen: " + line);
    adb(`shell am start -n ${PKG}/.MainActivity`); await sleep(8000);
    // the new WebView is in the same process behind the same DevTools socket, which Playwright does not attach to
    // again: look at the real screen and at the app's files being loaded again instead
    let now = ""; try { now = adb(`shell pidof ${PKG}`); } catch {}
    check(now === pid, `the app was killed and started again (pid ${pid} -> ${now || "none"})`);
    const served = adb("logcat -d -s Capacitor:D").split("\n").filter((l) => /Handling local request: https:\/\/app\.toquebook\.app\/v3\/assets\//.test(l)).length;
    const c = screenColours(); shot("after-renderer-gone.png");
    console.log(`     after the renderer came back: ${c} colours on the screen`);
    check(served > 3, "the app's files were not loaded again after the renderer was gone: " + served);
    check(c > 20, `white screen after the renderer came back: ${c} colours`);
  } finally { page = await connect(start()); } // a fresh start for the tests after this one
});

await test("a cook from before 2.6 (data still at the old address) gets it after the update", async () => {
  net(true); await sleep(2000);
  await page.evaluate(() => { location.href = "https://plamenn000234.github.io/privacy.html"; });
  await page.waitForURL(/plamenn000234\.github\.io/, { timeout: 30000 });
  await page.evaluate(() => { localStorage.removeItem("bb-moved"); localStorage.setItem("bb-old-address-test", "from 2.5"); });
  await sleep(6000);
  adb(`shell am force-stop ${PKG}`);
  writeFileSync("cap-shots/prefs.xml", '<?xml version="1.0" encoding="utf-8" standalone="yes" ?>\n<map><boolean name="moved" value="false" /></map>\n');
  adb("push cap-shots/prefs.xml /data/local/tmp/prefs.xml"); adb(`shell run-as ${PKG} cp /data/local/tmp/prefs.xml shared_prefs/MainActivity.xml`);
  page = await connect(start());
  await page.waitForFunction(() => localStorage.getItem("bb-old-address-test") === "from 2.5", null, { timeout: 30000 });
  const again = await page.evaluate(() => location.href);
  check(!/move=/.test(again), "the hand-over link stayed in the address: " + again.slice(0, 80));
  const p = adb(`shell run-as ${PKG} cat shared_prefs/MainActivity.xml`);
  check(/name="moved" value="true"/.test(p), "not marked as moved: " + p);
});

// The home role on six screens: real Android font, bars and WebView, one start per size. Every screen is measured
// (nothing wider than the screen, nothing under the bottom menu's edge) and photographed for a look.
// The emulator caps a side at 1920 px (three times its own screen), so big screens are given in fewer pixels at a lower
// density: 360 × 640, 411 × 890, 448 × 960, 800 × 1280 and 1280 × 800 in the app's own units.
const DEVICES = [["small", "720x1280", 320, "1.3"], ["small-big-letters", "720x1280", 320, "1.5"], ["phone", "886x1920", 345, "1.0"], ["large", "896x1920", 320, "1.0"], ["tablet", "1200x1920", 240, "1.0"], ["tablet-wide", "1920x1200", 240, "1.0"]];
for (const [name, size, dpi, font] of DEVICES) await test(`at home on a ${name} device (${size}, letters ×${font}): the year, a set in the week, the list, a dish`, async () => {
  adb(`shell wm size ${size}`); adb(`shell wm density ${dpi}`); adb(`shell settings put system font_scale ${font}`); await sleep(2500);
  page = await connect(start()); await sleep(1000);
  await page.evaluate(() => { localStorage.setItem("bb-role", '"home"'); localStorage.setItem("bb-tour3", "1"); localStorage.removeItem("bb-week"); location.hash = "#tools"; location.reload(); });
  await sleep(4000);
  const bad = [];
  const see = async (n, hash, sel) => {
    if (hash) await page.evaluate((h) => { location.hash = h; }, hash);
    await page.waitForFunction((q) => !!document.querySelector(q), sel, { timeout: 20000 }).catch(() => { throw new Error(n + ": no " + sel); }); await sleep(900);
    const r = await page.evaluate(() => { const w = innerWidth, out = [...document.querySelectorAll("main *")].filter((e) => { const b = e.getBoundingClientRect(); if (!b.width || b.right <= w + 1) return false; for (let q = e.parentElement; q; q = q.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(q).overflowX)) return false; return true; }); return { w, h: innerHeight, sw: document.documentElement.scrollWidth, out: out.slice(0, 3).map((e) => e.tagName + "." + e.className) }; });
    if (r.sw > r.w || r.out.length) bad.push(n + " " + JSON.stringify(r));
    shot(`home-${name}-${n}.png`); return r;
  };
  const r = await see("year", "#year", ".mt li");
  const tz = Number(await page.evaluate(() => document.documentElement.style.getPropertyValue("--tz")));
  console.log(`     letters measured ×${tz}`); if (Math.abs(tz - Number(font)) > 0.1) bad.push(`letters ×${font} measured as ×${tz}`);
  // the page must fill the screen between the status bar and the navigation bar, not only a part of it
  const want = size.split("x")[1] * 160 / dpi, sees = () => adb("shell dumpsys input_method").match(/mInputShown=\w+/)?.[0];
  console.log(`     page ${r.w} × ${r.h} on a screen ${want.toFixed(0)} high, ${sees()}`);
  if (r.h < want * 0.85) { console.log("     " + adb("shell dumpsys window displays").match(/init=.*cur=\S+.*/)?.[0]); bad.push(`the page is ${r.h} high on a screen of ${want.toFixed(0)}`); }
  await page.evaluate(() => document.querySelector(".tk .btn").click()); await page.waitForFunction(() => location.hash === "#week", null, { timeout: 10000 });
  await see("week", "", ".segw");
  await page.evaluate(() => { const b = [...document.querySelectorAll(".segw button")].find((x) => /^Shopping/.test(x.textContent.trim())); b.click(); });
  await see("list", "", "main input[type=checkbox], main li button");
  await see("today", "#today", ".yl");
  await see("set", "#set-" + await page.evaluate(() => JSON.parse(localStorage.getItem("bb-week")).set), ".dl a[href^='#h-']");
  await see("dish", await page.evaluate(() => document.querySelector(".dl a[href^='#h-']").getAttribute("href")), "ol");
  await see("dinners", "#dinners", "main li");
  check(!bad.length, "does not fit the screen: " + bad.join("; ").slice(0, 400));
});
adb("shell wm size reset"); adb("shell wm density reset"); adb("shell settings put system font_scale 1.0"); await sleep(2000);
try { page = await connect(start()); } catch {}

// Play Services restarts by itself (an update, low memory). Android then ends every app that is reading from one of its providers
// at that moment. The WebView's own reading is off here (see the top), so this shows whether our side of the app reads anything.
await test("Google Play Services restarts while the app opens: the app stays", async () => {
  page = await connect(start()); const pid = () => { try { return adb(`shell pidof ${PKG}`).trim(); } catch { return "gone"; } };
  for (let round = 0; round < 4; round++) {
    adb(`shell am force-stop ${PKG}`); adb("logcat -c"); adb(`shell am start -W -n ${PKG}/.MainActivity`); const was = pid();
    if (!round) { await sleep(1500); check(adb("logcat -d").includes("COMMAND-LINE FLAGS"), "the WebView did not read its flags"); }
    for (let i = 0; i < 8; i++) { adb("shell am force-stop com.google.android.gms"); await sleep(400); }
    const why = adb("logcat -d -s ActivityManager:I").split("\n").filter((l) => l.includes("Killing") && l.includes(PKG)).join(" ");
    check(pid() === was, `round ${round + 1}: the app was closed. ${why.slice(0, 300)}`);
  }
  page = await connect(start());
});

// The widget is the real one, held by a small screen of the test APK (android-cap/app/src/debug) instead of a launcher.
await test("the widget shows the dinner and the shopping, a tap opens the screen; the icon has shortcuts", async () => {
  await page.evaluate(() => {
    const d = new Date(), day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    localStorage.setItem("bb-role", '"home"'); localStorage.setItem("bb-week", JSON.stringify({ start: day, people: 2, items: [{ id: "7d679b2b", days: [1, 3], s: 1 }], own: ["Coffee"], done: [] })); location.hash = "#today"; location.reload();
  });
  await sleep(9000);
  adb(`shell appwidget grantbind --package ${PKG} --user 0`);
  const screen = async (file) => { adb(`shell am start -W -n ${PKG}/.WidgetTest`); await sleep(2500); adb("shell uiautomator dump /sdcard/u.xml"); const x = adb("shell cat /sdcard/u.xml"); adb("shell screencap -p /sdcard/w.png"); adb("pull /sdcard/w.png cap-shots/" + file); return x; };
  const at = (x, id) => { const m = x.match(new RegExp(`resource-id="${PKG}:id/${id}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`)); check(m, "no " + id + " in the widget"); return `${(+m[1] + +m[3]) >> 1} ${(+m[2] + +m[4]) >> 1}`; };
  const tap = async (p, want) => { adb("shell input tap " + p); for (let i = 0; i < 25; i++) { await sleep(1000); try { if (want.test(await page.evaluate(() => location.hash))) return; } catch { /* the page is loading */ } } throw new Error("the tap did not open " + want); };
  let x = await screen("widget-light.png");
  check(/text="Cooking day"/.test(x) && /goulash/i.test(x) && /\d+ left to buy/.test(x), "wrong words: " + [...x.matchAll(/text="([^"]+)"/g)].map((m) => m[1]).join(" | ").slice(0, 300));
  await tap(at(x, "w_buy"), /^#week\?v=2/);
  adb("shell cmd uimode night yes"); await sleep(1500); x = await screen("widget-dark.png"); adb("shell cmd uimode night no");
  await tap(at(x, "w_day"), /^#(r-|h-|week)/);
  await sleep(3000); shot("widget-opened.png"); // the app must be drawn after the tap, not only be on the right address
  const c = screenColours(), t = await page.evaluate(() => [document.visibilityState, document.getElementById("app").innerText.length]);
  check(t[0] === "visible" && t[1] > 50 && c > 20, "after the tap: " + JSON.stringify(t) + ", " + c + " colours");
  const sc = adb("shell dumpsys shortcut"); for (const id of ["list", "week", "find"]) check(new RegExp(`id=${id}\\b`).test(sc), "no shortcut " + id);
});

await test("screenshots to look at (orange status bar, light bottom)", async () => {
  adb(`shell am start -n ${PKG}/.MainActivity`); await sleep(2000);
  adb("shell screencap -p /sdcard/full.png"); adb("pull /sdcard/full.png cap-shots/full-screen.png");
  page = await connect(running() ? undefined : start()); await page.screenshot({ path: "cap-shots/final.png" });
});

console.log(fails ? `\n${fails} failed` : "\nall passed");
process.exit(fails ? 1 : 0);
