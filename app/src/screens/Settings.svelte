<script lang="ts">
  import { gamesOn, setGames } from "../core/game.svelte";
  import { ROLES, role, setRole, type Role } from "../core/role";
  import { REGIONS, region, setRegion, type Region } from "../core/region";
  import { installWay, install } from "../core/install";
  // Settings: an index of short sections; each opens on its own page (#settings-look, #settings-sections …)
  let { sec = "" }: { sec?: string } = $props();
  let iw = $state(installWay());
  let myRole = $state<string>(role());
  let myReg = $state<Region>(region());
  let gmOn = $state(gamesOn());
  import { lifeConsent } from "../core/life";
  import { observeSync } from "../core/observe";
  import { t as tx, lang, setLang } from "../core/i18n.svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Seg from "../ui/Seg.svelte";
  import EatPick from "../ui/EatPick.svelte";
  import { THEMES, theme, applyTheme, toast, builtIn } from "../core/ui.svelte";
  import { cur, favs, ord } from "../core/kitchen.svelte";
  import { CURS, REPORT_TO } from "../core/constants";
  import { backup, restore, read, KEYS } from "../core/store.svelte";
  import { kept } from "../core/keep";
  import { mineList, ROOT } from "../core/catalog";
  import { saveFile, today } from "../core/files";
  import { saveOffline, autoOffline, autoOn, autoKey } from "../core/offline";
  let offAuto = $state(autoOn());
  import { tour } from "../core/tour.svelte";
  import { who } from "../core/who.svelte";
  import { NEWS } from "../core/news.svelte";
  import { H } from "../core/haccp.svelte";
  import { seasonsOn, setSeasonsOn } from "../core/seasons";
  import { fuegoSet, animOn } from "../core/fuego.svelte";
  import FuegoArt from "../ui/FuegoArt.svelte";
  import ReportProblem from "../ui/ReportProblem.svelte";
  let seaOn = $state(seasonsOn());
  import { S } from "../core/stock.svelte";
  import { cloud } from "../core/cloud.svelte";
  import { applyReminders, reminderSupport } from "../core/remind";
  const rs = reminderSupport();
  let newT = $state("15:00");
  async function remSave(ask = false) {
    cloud.save(); const ok = await applyReminders(ask);
    if (ask && cloud.a.rem.on && !ok) { cloud.a.rem.on = false; cloud.save(); toast.show(rs === "push" ? "Allow notifications for this site in the browser, then try again" : "Could not set reminders here"); return; }
    if (ask) toast.show(cloud.a.rem.on ? "Reminders are on" : "Reminders are off");
  }
  function remOn(e: Event) { cloud.a.rem.on = (e.target as HTMLInputElement).checked; if (cloud.a.rem.on && H.v.on && !cloud.a.rem.haccp.length) cloud.a.rem.haccp = ["08:00", "15:00"]; remSave(true); }
  function addT() { if (!/^\d\d:\d\d$/.test(newT) || cloud.a.rem.haccp.includes(newT) || cloud.a.rem.haccp.length >= 6) return; cloud.a.rem.haccp = [...cloud.a.rem.haccp, newT].sort(); remSave(); }
  function delT(t: string) { cloud.a.rem.haccp = cloud.a.rem.haccp.filter((x) => x !== t); remSave(); }
  let showNews = $state(false);
  const AND = navigator.userAgent.match(/ChefsheetApp\/(\d+)/)?.[1];
  async function checkCards() {
    toast.show(tx("Checking…"));
    const r = await (await import("../core/data")).refreshData(true);
    toast.show(r.error ? tx("No connection to the server. Try again later.") : r.changed ? tx("New tech cards are ready: they open the next time you start the app.") : tx("All tech cards are up to date."));
  }
  const VERSION = __APP_VERSION__ + " (" + __BUILD__ + (AND ? ", Android " + AND : document.documentElement.classList.contains("ios-app") ? ", iPhone app" : "") + ")";
  let ti = $state(Math.max(0, THEMES.findIndex((t) => t[0] === theme.v)));
  function setTheme(i: number) { theme.set(THEMES[i][0]); applyTheme(); }
  let li = $state(lang.v === "es" ? 1 : 0);
  const learn = read<any>(KEYS.learn, {});
  const counts = [
    [favs.v.length, "favourites"], [mineList().length, "own recipes"], [ord.v.lines.length, "dishes in the order"],
    [read<unknown[]>(KEYS.saved, []).length, "saved orders"], [read<unknown[]>(KEYS.menus, []).length, "menus"],
    [Object.keys(learn?.done || {}).length, "lessons done"],
  ] as [number, string][];
  function backupAll() { kept(); saveFile("Toquebook_Backup_" + today() + ".json", JSON.stringify(backup(), null, 1)); }
  function restoreAll(e: Event) {
    const inp = e.target as HTMLInputElement, f = inp.files?.[0]; if (!f) return;
    f.text().then((t) => {
      inp.value = "";
      let n = -1; try { n = restore(JSON.parse(t)); } catch {}
      if (n < 0) { toast.show(tx("This file is not a Toquebook backup")); return; }
      toast.show(n + " " + tx("parts restored. Reloading…")); setTimeout(() => location.reload(), 900);
    });
  }
  const SECS = $derived([
    ["look", "Look", "Theme, language, currency, Fuego", "theme"],
    ["offline", "Without internet", builtIn() ? "Check for new tech cards" : "Keep every recipe on this device", "tab-orders"],
    ["sections", "Extra sections", "Home or work, region, HACCP, stock, holiday packs, team", "kitchen"],
    ...(rs !== "no" ? [["reminders", "Reminders", "Prep days, cooling and temperature checks", "timer"]] : []),
    ...(iw ? [["install", "Home screen", "Open Toquebook like an app", "plus"]] : []),
    ["account", "Account", "Optional sign-in, usage counts and error reports", "gear"],
    ["data", "Your data", "Back up everything to a file, restore", "share"],
    ["help", "Help", "What's new, the welcome tour, feedback, privacy", "book"],
  ] as [string, string, string, string][]);
  const cur0 = $derived(SECS.find((x) => x[0] === sec));
  const on = (k: string) => cur0?.[0] === k;
  const mail = "mailto:" + REPORT_TO + "?subject=" + encodeURIComponent("Toquebook " + VERSION + ": feedback") + "&body=" + encodeURIComponent("Device: " + navigator.userAgent + "\n\nWhat happened:\n");
</script>
<div class="page">
  {#if cur0}<a class="back" href="#settings"><Icon name="back" size={16} />{tx("Settings")}</a><div class="head"><h1>{tx(cur0[1])}</h1></div>
  {:else}<div class="mast"><h1>{tx("Settings")}</h1></div>
    <nav class="card idx" aria-label={tx("Settings")}>{#each SECS as [k, t, x, ic]}<a class="row" href="#settings-{k}"><Icon name={ic} size={18} /><span><b>{tx(t)}</b><small>{tx(x)}</small></span><Icon name="fwd" size={16} /></a>{/each}</nav>{/if}
  <div class="cols">

  {#if on("look")}<section class="card pad st">
    <h2>{tx("Look")}</h2>
    <div class="tf"><span>{tx("Theme")}</span><Seg wrap options={THEMES.map((t) => tx(t[1]))} bind:value={ti} onchange={setTheme} /></div>
    <div class="tf"><span>{tx("Language")}</span><Seg options={["English", "Español"]} bind:value={li} onchange={(i) => setLang(i ? "es" : "en")} /></div>
    <label class="tf"><span>{tx("Currency for food cost")}</span>
      <select bind:value={cur.v}>{#each CURS as [c, s]}<option value={c}>{c} · {s}</option>{/each}</select></label>
    <label class="sw"><input type="checkbox" checked={fuegoSet.v.on} onchange={(e) => { fuegoSet.v.on = (e.target as HTMLInputElement).checked; fuegoSet.save(); toast.show(fuegoSet.v.on ? "Fuego is back on the stove" : "Fuego is off"); }} />
      <span><b>{tx("Fuego, the kitchen flame")}</b><small>{tx("Lives on Today, on empty screens and in the welcome tour. Follows your finger, nods when you save a recipe, jumps when a timer rings.")}</small></span></label>
    {#if fuegoSet.v.on}<div class="toy"><FuegoArt artboard="FuegoToy" sm="Toy" size={72} touch /><small>{tx("Turn the knob on his burner: low, full, off. Flick it fast and see what happens.")}</small></div>{/if}
    <label class="sw"><input type="checkbox" checked={animOn()} onchange={(e) => { fuegoSet.v.anim = (e.target as HTMLInputElement).checked; fuegoSet.save(); toast.show(fuegoSet.v.anim ? "Animations are on" : "Animations are off"); }} />
      <span><b>{tx("Animated icons")}</b><small>{tx("The burner on timers, the tab and tool icons, ticks on steps, the loader and Service! at the end of cook mode. Off: plain icons.")}</small></span></label>
    <label class="sw"><input type="checkbox" checked={fuegoSet.v.bell !== false} onchange={(e) => { fuegoSet.v.bell = (e.target as HTMLInputElement).checked; fuegoSet.save(); toast.show(fuegoSet.v.bell ? "Bell sound on" : "Bell sound off"); }} />
      <span><b>{tx("Bell sound")}</b><small>{tx("The bell on the pass rings at Service! and at a new rank. Timer alarms always ring.")}</small></span></label>
  </section>{/if}

  {#if on("offline")}<section class="card pad st">
    <h2>{tx("Without internet")}</h2>
    {#if builtIn()}
    <p class="note">{tx("Every tool, lesson and tech card is inside the app: it works with no internet at all.")}</p>
    <div><Button icon="check" onclick={checkCards}>{tx("Check for new tech cards")}</Button></div>
    {:else}
    <p class="note">{tx("Tools, lessons and recipes you opened already work offline.")}</p>
    <label class="sw"><input type="checkbox" checked={offAuto} onchange={(e) => { offAuto = (e.target as HTMLInputElement).checked; try { localStorage.setItem(autoKey, offAuto ? "1" : "0"); } catch {} if (offAuto) autoOffline(); }} />
      <span><b>{tx("Keep every recipe on this device")}</b><small>{who.home ? tx("Saved quietly on Wi-Fi, about 5 MB with the drawings, updated when the library changes. Never on mobile data.") : tx("Saved quietly on Wi-Fi, about 1.5 MB, updated when the library changes. Never on mobile data.")}</small></span></label>
    <div><Button icon="check" onclick={saveOffline}>{tx("Save all recipes now")}</Button></div>
    {/if}
  </section>{/if}

  {#if on("sections")}<section class="card pad st">
    <h2>{tx("Extra sections")}</h2>
    <div class="rr"><span><b>{tx("Where you cook")}</b><small>{tx("At home the menu shows My week. Kitchen and Learn stay on the Home screen.")}</small></span>
      <select aria-label={tx("Where you cook")} value={myRole} onchange={async (e) => { const v = (e.target as HTMLSelectElement).value as Role; myRole = v; await setRole(v); if (v === "student") gmOn = true; toast.show("Saved"); }}>
        <option value="" disabled>{tx("Choose")}</option><option value="home">{tx("I cook at home")}</option>{#each ROLES as [k, name]}<option value={k}>{tx(name)}</option>{/each}</select></div>
    {#if myRole === "home"}<div class="eat"><b>{tx("What don't you eat?")}</b><small>{tx("The sets change to fit you")}</small><EatPick /></div>{/if}
    <div class="rr"><span><b>{tx("Region and food safety rules")}</b><small>{tx(REGIONS.find((x) => x[0] === myReg)?.[2] || "")}</small></span>
      <select aria-label={tx("Region and food safety rules")} value={myReg} onchange={(e) => { const v = (e.target as HTMLSelectElement).value as Region; myReg = v; setRegion(v); toast.show("Saved"); }}>
        {#each REGIONS as [k, name]}<option value={k}>{tx(name)}</option>{/each}</select></div>
    <label class="sw"><input type="checkbox" checked={H.v.on} onchange={(e) => { H.v.on = (e.target as HTMLInputElement).checked; H.save(); toast.show(H.v.on ? "Food safety logs are in Kitchen now" : "Food safety logs hidden. Records are kept"); }} />
      <span><b>{tx("Food safety logs (HACCP)")}</b><small>{tx("Fridge and freezer temperatures, cooling, deliveries, a monthly PDF. Shows in Kitchen.")}</small></span></label>
    <label class="sw"><input type="checkbox" checked={S.v.on} onchange={(e) => { S.v.on = (e.target as HTMLInputElement).checked; S.save(); toast.show(S.v.on ? "Stock is in Kitchen now" : "Stock hidden. Records are kept"); }} />
      <span><b>{tx("Stock and write-offs")}</b><small>{tx("What you have on hand, write-offs with a reason and their value, what to buy for an order. Shows in Kitchen, with menu engineering in Tools.")}</small></span></label>
    <label class="sw"><input type="checkbox" bind:checked={gmOn} onchange={() => { setGames(gmOn); if (cloud.a.rem.on) remSave(); toast.show(gmOn ? "Ranks and badges are on in Learn" : "Learn shows lessons, tests and certificates"); }} />
      <span><b>{tx("Learning games")}</b><small>{tx("Ranks, XP, streaks and badges in Learn, and Fuego's outfit for your rank. Good for students.")}</small></span></label>
    <label class="sw"><input type="checkbox" bind:checked={seaOn} onchange={() => { setSeasonsOn(seaOn); toast.show(seaOn ? "Holiday packs are on" : "Holiday packs hidden"); }} />
      <span><b>{tx("Holiday packs")}</b><small>{tx("Before Christmas, New Year, Easter and other big holidays: festive tech cards on Today and in Recipes.")}</small></span></label>
    <label class="sw"><input type="checkbox" bind:checked={cloud.a.team} onchange={() => { cloud.save(); toast.show(cloud.a.team ? "Shared kitchen is on" : "Shared kitchen hidden"); }} />
      <span><b>{tx("Shared kitchen")}</b><small>{tx("Your team on one kitchen: roles, shared orders and a live prep board. Needs a free account.")}</small></span></label>
  </section>{/if}

  {#if rs !== "no"}{#if on("reminders")}<section class="card pad st" id="reminders">
    <h2>{tx("Reminders")}</h2>
    {#if rs === "update"}<p class="note">{tx("Reminders come with the next update of the Android app.")}</p>
    {:else}
      <label class="sw"><input type="checkbox" checked={cloud.a.rem.on} onchange={remOn} />
        <span><b>{tx("Remind me")}</b><small>{tx(rs === "app" ? "Quiet notifications on this phone. They work offline." : "Notifications from this site, also when it is closed. Needs a connection.")}</small></span></label>
      {#if cloud.a.rem.on}
        <label class="sw"><input type="checkbox" checked={cloud.a.rem.week !== false} onchange={(e) => { cloud.a.rem.week = (e.target as HTMLInputElement).checked; remSave(); }} /><span><b>{tx("My week")}</b><small>{tx("To buy the day before, to cook, and to move the next box from the freezer to the fridge")}</small></span></label>
        <div class="rr"><span><b>{tx("Prep plan days")}</b><small>{tx("Two days before, the day before and on the day of an event with a date: what to start")}</small></span><input type="time" aria-label={tx("Prep plan reminder time")} value={cloud.a.rem.prep ?? "07:30"} onchange={(e) => { cloud.a.rem.prep = (e.target as HTMLInputElement).value; remSave(); }} /></div>
        {#if H.v.on}<label class="sw"><input type="checkbox" checked={cloud.a.rem.cool !== false} onchange={(e) => { cloud.a.rem.cool = (e.target as HTMLInputElement).checked; remSave(); }} /><span><b>{tx("Cooling checks")}</b><small>{tx("90 minutes and 6 hours after you start a cooling log")}</small></span></label>{/if}
        {#if gmOn}<div class="rr"><span><b>{tx("Card of the day")}</b><small>{tx("Keeps your Learn streak going")}</small></span><input type="time" aria-label={tx("Card of the day time")} bind:value={cloud.a.rem.card} onchange={() => remSave()} /></div>{/if}
        {#if H.v.on}<div class="rr"><span><b>{tx("Temperature checks")}</b><small>{tx(cloud.a.rem.haccp.length ? "Every day at" : "No times yet")}</small></span></div>
          <div class="tc">{#each cloud.a.rem.haccp as t (t)}<button class="chip on" aria-label="Remove {t}" onclick={() => delT(t)}>{t} ×</button>{/each}
            <input type="time" aria-label={tx("New check time")} bind:value={newT} /><Button onclick={addT}>{tx("Add")}</Button></div>{/if}
        <label class="sw"><input type="checkbox" bind:checked={cloud.a.rem.packs} onchange={() => remSave()} /><span><b>{tx("New holiday packs")}</b><small>{tx("On the day a pack opens, at 10:00")}</small></span></label>
      {/if}
    {/if}
  </section>{/if}{/if}

  {#if iw}{#if on("install")}<section class="card pad st" id="install">
    <h2>{tx("Home screen")}</h2>
    {#if iw === "ios"}<p class="note">{tx("In Safari tap Share, then “Add to Home Screen”. Toquebook opens full screen and works offline.")}</p>
    {:else}<div class="rr"><span><b>{tx("Install on this device")}</b><small>{tx("Opens full screen like an app and works offline.")}</small></span><Button onclick={async () => { if (await install()) toast.show(tx("Toquebook is on your home screen")); iw = installWay(); }}>{tx("Install")}</Button></div>{/if}
  </section>{/if}{/if}

  {#if on("account")}<section class="card pad st">
    <h2>{tx("Account")}</h2>
    {#if cloud.signed}<a class="row" href="#account"><Icon name="check" size={18} /><span>{cloud.a.user?.name} {tx("· cloud copy, kitchens")}</span><Icon name="fwd" size={16} /></a>
    {:else}<p class="note">{tx("Optional. Sign in for a cloud copy on all your devices and certificates with a QR. Without it everything works as now.")}</p>
      <div><Button href="#account">{tx("Sign in")}</Button></div>{/if}
    <label class="sw"><input type="checkbox" bind:checked={cloud.a.stats} onchange={() => { cloud.save(); observeSync(); if (cloud.a.stats) lifeConsent(); }} />
      <span><b>{tx("Send anonymous usage counts")}</b><small>{tx("Only which screens and tools are opened, with no account, device or person id. Helps decide what to improve.")}</small></span></label>
    <label class="sw"><input type="checkbox" bind:checked={cloud.a.errs} onchange={() => { cloud.save(); observeSync(); }} />
      <span><b>{tx("Send error reports")}</b><small>{tx("If something breaks: the error text, app version and screen. No account, device or person id.")}</small></span></label>
  </section>{/if}

  {#if on("data")}<section class="card pad st" id="data">
    <h2>{tx("Your data")}</h2>
    <p class="note">{tx(cloud.signed ? "Saved on this device, and in the cloud when you save a cloud copy." : "Everything is saved on this device only.")} {tx("Back it up to a file to move to a new phone or to keep it safe.")}</p>
    {#if counts.some(([n]) => n)}<ul class="cnt">{#each counts.filter(([n]) => n) as [n, t]}<li><b class="num">{n}</b><small>{tx(t)}</small></li>{/each}</ul>{/if}
    <div class="acts">
      <Button kind="pri" icon="share" onclick={backupAll}>{tx("Back up everything")}</Button>
      <label class="btnf"><Icon name="plus" size={16} />{tx("Restore from a file")}<input type="file" accept=".json,application/json" onchange={restoreAll} hidden /></label>
    </div>
    <p class="note">{tx("Restoring replaces what is on this device with the data from the file.")}</p>
  </section>{/if}

  {#if on("help")}<section class="card pad st">
    <h2>{tx("Help")}</h2>
    <div class="links">
      <button class="row" aria-expanded={showNews} onclick={() => (showNews = !showNews)}><Icon name="star" size={18} /><span>{tx("What's new")}</span><Icon name="fwd" size={16} /></button>
      {#if showNews}<div class="nw">{#each NEWS as n}<p class="eyebrow">{tx(n.date)}</p><ul>{#each n.items as [t, x]}<li><b>{tx(t)}</b> · {tx(x)}</li>{/each}</ul>{/each}</div>{/if}
      <button class="row" onclick={() => tour.open()}><Icon name="book" size={18} /><span>{tx("Show the welcome tour again")}</span><Icon name="fwd" size={16} /></button>
      <ReportProblem {mail} />
      <a class="row" href="{ROOT}privacy.html"><Icon name="check" size={18} /><span>{tx("Privacy policy")}</span><Icon name="fwd" size={16} /></a>
      <a class="row" href="{ROOT}terms.html"><Icon name="book" size={18} /><span>{tx("Terms of use")}</span><Icon name="fwd" size={16} /></a>
    </div>
  </section>{/if}
  </div>
  <p class="note ver">{tx("Toquebook")} {VERSION} {tx("· free, no ads, account optional")}</p>
</div>
<style>
  .toy { display: flex; align-items: center; gap: 18px; padding: 18px 4px 4px; } .toy small { color: var(--muted); font-size: 13px; line-height: 1.45; }
  .head { margin: 22px 0 16px; display: grid; gap: 6px; }
  .st { display: grid; gap: 14px; margin-top: 14px; max-width: 760px; }
  .st h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .idx { padding: 4px 16px; margin-top: 6px; max-width: 760px; } .idx .row span { display: grid; gap: 1px; } .idx .row b { font-weight: 600; } .idx .row small { font-size: 13px; color: var(--muted); }

  .cnt { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; }
  .cnt li { display: grid; gap: 2px; padding: 10px 12px; border-radius: var(--r-s); background: var(--sunk); }
  .cnt b { font: 700 20px var(--f-display); } .cnt small { font-size: 12px; color: var(--muted); }
  .btnf { display: inline-flex; align-items: center; gap: 6px; height: 44px; padding: 0 16px; border-radius: var(--r-c); background: var(--surface); box-shadow: var(--sh-1), inset 0 0 0 1px var(--hair); font-size: 14px; font-weight: 500; cursor: pointer; }
  .links { display: grid; }
  .row { display: flex; align-items: center; gap: 12px; padding: 13px 2px; border: 0; background: none; color: var(--ink); font-size: 15px; text-align: left; box-shadow: inset 0 -1px 0 var(--hair); }
  .row:last-child { box-shadow: none; }
  .row span { flex: 1; } .row :global(svg) { color: var(--muted); flex: none; }
  .nw { padding: 6px 2px 12px; box-shadow: inset 0 -1px 0 var(--hair); } .nw ul { margin: 6px 0 0; padding-left: 18px; display: grid; gap: 6px; font-size: 14px; color: var(--ink-2); }
  .eat > b { font-weight: 600; font-size: 15px; } .eat > small { display: block; margin: 2px 0 12px; font-size: 13px; color: var(--muted); }
  .rr { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; } .rr > span { min-width: 200px; } .rr span { flex: 1; display: grid; gap: 2px; } .rr b { font-weight: 600; font-size: 15px; } .rr small { font-size: 13px; color: var(--muted); }
  .rr input, .rr select, .tc input { padding: 8px 10px; border-radius: var(--r-s); border: 1px solid var(--line); background: var(--surface); font-size: 15px; color: var(--ink); }
  .tc { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .tc .chip { border: 0; padding: 8px 12px; border-radius: var(--r-c); background: var(--ink); color: var(--bg); font-weight: 600; font-size: 14px; }
  .sw { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; cursor: pointer; } .sw input { width: 24px; height: 24px; margin-top: 1px; accent-color: var(--accent); flex: none; }
  .sw span { display: grid; gap: 2px; } .sw b { font-weight: 600; font-size: 15px; } .sw small { font-size: 13px; color: var(--muted); }
  .ver { margin: 18px 0 8px; text-align: center; }
</style>
