<script lang="ts">
  import { t as tx, pn } from "../core/i18n.svelte";
  // Station screen: a tablet on the wall of one station. Big type, no tabs, the screen stays on.
  // Today's tasks (the kitchen's live board when signed in, else this device's prep plan), timers with big digits, cooling checks due.
  // The station name and source stay on this device only (cs-station): each tablet is its own station.
  import { untrack } from "svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Board from "./Board.svelte";
  import { ord } from "../core/kitchen.svelte";
  import { timers } from "../core/ui.svelte";
  import { cloud } from "../core/cloud.svelte";
  import { router } from "../core/router.svelte";
  import { fmtG } from "../core/util";
  import { withF } from "../core/region";
  import type { Task } from "../core/plan";

  type Cfg = { name: string; k: string };
  const KEY = "cs-station", DONE = "cs-station-done";
  const load = (): Cfg => { try { return { name: "", k: "", ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { name: "", k: "" }; } };
  let cfg = $state<Cfg>(load());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch {} };
  const kitchens = $derived(cloud.signed ? cloud.a.kitchens : []);
  const kid = $derived(kitchens.some((k) => k.id === cfg.k) ? cfg.k : "");

  /* this device's prep plan for today */
  let today = new Date().toDateString();
  let tasks = $state<Task[] | null>(null), cool = $state<{ id: string; food: string; at: number; first: boolean; max: number }[]>([]);
  let done = $state<Set<string>>((() => { try { const j = JSON.parse(localStorage.getItem(DONE) || "{}"); return new Set(j.d === today ? j.k : []); } catch { return new Set<string>(); } })());
  function tick(k: string) { const n = new Set(done); n.has(k) ? n.delete(k) : n.add(k); done = n; try { localStorage.setItem(DONE, JSON.stringify({ d: today, k: [...n] })); } catch {} }
  async function refresh() {
    const d = new Date().toDateString(); if (d !== today) { today = d; done = new Set(); } // the tablet hangs on the wall all night: a new day starts with no ticks
    const S = await import("../core/shift");
    try { tasks = (await S.shiftTasks())?.tasks || []; } catch { tasks = []; }
    cool = S.coolDue();
  }

  /* clock, keep the screen on */
  let now = $state(Date.now()), lock: any = null;
  async function wake(on: boolean) {
    const A = window.ChefsheetApp; if (A?.keepScreenOn) { try { A.keepScreenOn(on); } catch {} return; }
    try { const n: any = navigator; if (on && n.wakeLock && !lock) { lock = await n.wakeLock.request("screen"); lock.addEventListener("release", () => (lock = null)); } else if (!on && lock) { await lock.release(); lock = null; } } catch {}
  }
  $effect(() => {
    untrack(() => { refresh(); wake(true); });
    const iv = setInterval(() => { now = Date.now(); }, 1000), iv2 = setInterval(refresh, 60e3);
    const vis = () => { if (document.visibilityState === "visible") { wake(true); refresh(); } };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(iv); clearInterval(iv2); document.removeEventListener("visibilitychange", vis); wake(false); };
  });
  const hm = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const mmss = (s: number) => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
  const QUICK = [1, 3, 5, 10, 15, 20, 30, 45];
  let set = $state(false), armX = $state(false);
  function exit() { if (!armX) { armX = true; setTimeout(() => (armX = false), 3000); return; } router.go("#kitchen"); }
  const left = $derived(tasks ? tasks.filter((t) => !done.has(t.k)).length : 0);
</script>
<div class="stn">
  <header>
    <div class="nm"><p class="eyebrow">{tx("Station")}</p><h1>{cfg.name || tx("Station screen")}</h1></div>
    <b class="clock num">{hm(now)}</b>
    <div class="acts"><Button small icon="tools" onclick={() => (set = !set)} pressed={set}>{tx("Set up")}</Button><Button small icon="back" onclick={exit}>{armX ? tx("Tap again to exit") : tx("Exit")}</Button></div>
  </header>
  {#if set}<section class="card pad cfg">
    <label class="tf"><span>{tx("Station name")}</span><input bind:value={cfg.name} oninput={save} maxlength="40" placeholder={tx("e.g. Sauce, Grill, Pastry")} /></label>
    <label class="tf"><span>{tx("Tasks from")}</span><select bind:value={cfg.k} onchange={save}><option value="">{tx("This device's prep plan")}</option>{#each kitchens as k (k.id)}<option value={k.id}>{tx("Live board ·")} {k.name}</option>{/each}</select></label>
    <p class="note">{document.documentElement.classList.contains("ios-app") ? tx("The screen stays on while this page is open. On an iPad or iPhone, turn on Guided Access (Settings → Accessibility → Guided Access) to keep the tablet on this screen.") : tx("The screen stays on while this page is open. In Android, pin the app (Settings → Security → App pinning) to keep the tablet on this screen.")}</p>
  </section>{/if}
  <div class="cols">
    <section class="col">
      <h2>{tx("Today")}{#if !kid && tasks?.length}<small>{left} {tx("of")} {tasks.length} {tx("left")}</small>{/if}</h2>
      {#if kid}<Board id={kid} embed />
      {:else if tasks === null}<p class="note">{tx("Loading…")}</p>
      {:else if !tasks.length}<p class="note big">{#if ord.v.lines.length && !ord.v.date}{tx("The order in Kitchen has no date yet. Set it and the prep tasks of the day show here.")} <a href="#kitchen">{tx("Open order")}</a>{:else}{tx("No prep tasks for today. Plan an event in Kitchen and its prep plan shows here by day.")}{/if}</p>
      {:else}<ul class="tl card">{#each tasks as x (x.k)}<li class:done={done.has(x.k)}><button onclick={() => tick(x.k)}><i class="ck">{#if done.has(x.k)}<Icon name="check" size={20} />{/if}</i><span><b>{pn(x.dish)}</b><small>{withF(tx(x.what))}</small></span><em class="num">{fmtG(x.g)}</em></button></li>{/each}</ul>{/if}
    </section>
    <section class="col side">
      <h2>{tx("Timers")}</h2>
      {#if timers.list.length}<ul class="tms">{#each timers.list as t (t.id)}<li class:fired={t.fired} class:paused={!t.run && !t.fired}>
        <button class="tt" onclick={() => (t.fired ? timers.remove(t.id) : timers.pause(t.id))} aria-label={t.label}><b class="num">{t.fired ? tx("Time!") : mmss(t.left)}</b><small>{t.label}{t.ctx ? " · " + t.ctx : ""}</small></button>
        <button class="x" aria-label={tx("Stop timer")} onclick={() => timers.remove(t.id)}><Icon name="close" size={18} /></button></li>{/each}</ul>{/if}
      <div class="quick">{#each QUICK as q}<button onclick={() => timers.add(q * 60, q + " min", cfg.name)}>{q}<small>min</small></button>{/each}</div>
      {#if cool.length}<h2>{tx("Cooling checks")}</h2>
        <ul class="tl card">{#each cool as c (c.id)}<li class:late={c.at < now}><a href="#haccp"><span><b>{c.food}</b><small>{withF(tx("Probe: below") + " " + c.max + " °C")}</small></span><em class="num">{hm(c.at)}</em></a></li>{/each}</ul>{/if}
    </section>
  </div>
</div>
<style>
  .stn { min-height: 100dvh; padding: max(16px, env(safe-area-inset-top)) clamp(16px, 3vw, 36px) 32px; display: grid; gap: 16px; align-content: start; background: var(--bg); }
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; }
  .nm { flex: 1; min-width: 200px; } .nm h1 { font-size: clamp(28px, 4vw, 44px); }
  .clock { font: 700 clamp(36px, 6vw, 64px) var(--f-num); letter-spacing: -.02em; }
  .acts { display: flex; gap: 8px; }
  .cfg { display: grid; gap: 12px; max-width: 760px; }
  .cols { display: grid; gap: 20px; }
  @media (min-width: 900px) { .cols { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); } }
  .col { display: grid; gap: 12px; align-content: start; min-width: 0; }
  h2 { font-size: 22px; display: flex; align-items: baseline; gap: 12px; } h2 small { font-size: 15px; color: var(--muted); font-weight: 500; }
  .big { font-size: 17px; }
  .tl { list-style: none; margin: 0; padding: 4px 16px; }
  .tl li { box-shadow: inset 0 -1px 0 var(--hair); } .tl li:last-child { box-shadow: none; }
  .tl button, .tl a { width: 100%; display: flex; align-items: center; gap: 14px; padding: 16px 0; border: 0; background: transparent; text-align: left; color: var(--ink); min-height: 64px; }
  .tl span { flex: 1; display: grid; min-width: 0; } .tl b { font-size: 20px; font-weight: 600; } .tl small { font-size: 15px; color: var(--muted); }
  .tl em { font: 700 20px var(--f-num); font-style: normal; white-space: nowrap; }
  .ck { width: 34px; height: 34px; border-radius: var(--r-c); border: 2px solid var(--line); display: grid; place-items: center; color: #fff; flex: none; }
  .done .ck { background: var(--accent); border-color: var(--accent); } .done b { text-decoration: line-through; color: var(--muted); }
  .late em { color: var(--warn); }
  .tms { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .tms li { display: flex; align-items: center; gap: 8px; border-radius: var(--r-m); background: var(--surface); box-shadow: var(--sh-1); padding: 8px 10px 8px 18px; }
  .tms li.fired { background: var(--accent); color: #fff; animation: pulse 1s infinite alternate; } .tms li.paused { opacity: .6; }
  @keyframes pulse { to { filter: brightness(1.15); } }
  .tt { flex: 1; display: grid; text-align: left; border: 0; background: transparent; color: inherit; padding: 0; }
  .tt b { font: 700 clamp(40px, 6vw, 60px) var(--f-num); line-height: 1.1; } .tt small { font-size: 15px; opacity: .8; }
  .x { width: 48px; height: 48px; border: 0; border-radius: var(--r-c); background: transparent; color: inherit; display: grid; place-items: center; }
  .quick { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .quick button { min-height: 64px; border: 0; border-radius: var(--r-m); background: var(--surface); box-shadow: var(--sh-1); font: 700 24px var(--f-num); color: var(--ink); display: grid; place-items: center; gap: 0; }
  .quick small { font: 500 12px var(--f-body, inherit); color: var(--muted); }
</style>
