// Checks the Android app 3.1 (Capacitor) on an emulator: node app/tests/android.mjs <app-debug.apk>
// Talks to the app's WebView through Chrome DevTools (debug builds allow it), with Playwright.
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const APK = process.argv[2];
const PKG = "app.chefsheet";
const sh = (c) => execSync(c, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const adb = (c) => sh("adb " + c);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("cap-shots", { recursive: true });
const idx = JSON.parse(readFileSync(new URL("../../index.json", import.meta.url), "utf8"));
const [RID, RNAME] = idx.r[0];

let fails = 0, browser = null;
async function test(name, fn) {
  try { await fn(); console.log("ok   " + name); }
  catch (e) { fails++; console.log("FAIL " + name + "\n     " + String(e && e.message || e).split("\n")[0]); }
}
function check(ok, msg) { if (!ok) throw new Error(msg); }

async function connect() {
  if (browser) { try { await browser.close(); } catch {} browser = null; }
  for (let i = 0; i < 40; i++) {
    const sock = adb("shell cat /proc/net/unix").split("\n").map((l) => l.match(/@(webview_devtools_remote_\d+)/)?.[1]).find(Boolean);
    if (sock) {
      try { adb("forward --remove-all"); } catch {}
      adb("forward tcp:9333 localabstract:" + sock);
      try { browser = await chromium.connectOverCDP("http://127.0.0.1:9333"); break; } catch {}
    }
    await sleep(1500);
  }
  check(browser, "no WebView to talk to");
  for (let i = 0; i < 40; i++) {
    const p = browser.contexts().flatMap((c) => c.pages()).find((x) => x.url().includes("app.toquebook.app/v3/"));
    if (p) { await p.waitForFunction(() => (document.getElementById("app")?.innerText || "").length > 50, null, { timeout: 30000 }); return p; }
    await sleep(1000);
  }
  throw new Error("the app page did not open: " + browser.contexts().flatMap((c) => c.pages()).map((x) => x.url()).join(", "));
}
const start = (extra = "") => { adb(`shell am force-stop ${PKG}`); adb(`shell am start -W ${extra} -n ${PKG}/.MainActivity`); };
const net = (on) => { adb(`shell svc wifi ${on ? "enable" : "disable"}`); adb(`shell svc data ${on ? "enable" : "disable"}`); };

adb("install -r " + APK);
adb(`shell pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);

let page;
await test("first start with no internet at all: Today opens from the files inside the app", async () => {
  net(false); await sleep(2000);
  start(); page = await connect();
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
  await browser.close(); browser = null;
  adb("install -r " + APK);
  start(); page = await connect();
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

if (browser) await browser.close();
console.log(fails ? `\n${fails} failed` : "\nall passed");
process.exit(fails ? 1 : 0);
