<script lang="ts">
  import { t as tx, tp } from "../core/i18n.svelte";
  // Welcome tour: two cards on the first start (what it does, then your station). Swipe, arrows or the buttons move between them.
  import Icon from "./Icon.svelte";
  import Fuego from "./Fuego.svelte";
  import FuegoArt from "./FuegoArt.svelte";
  import { tour } from "../core/tour.svelte";
  import { fuego, fuegoSet } from "../core/fuego.svelte";
  import { R } from "../core/catalog";
  import { ROLES, setRole, role, type Role } from "../core/role";
  import { router } from "../core/router.svelte";
  import { backClose } from "../core/backstack";
  import { recipeOfDay } from "../core/daypick";
  import { toast } from "../core/ui.svelte";
  let picked = $state<Role | "">(role());
  // last card: Fuego dresses for the station picked (tall toque for the chef, neckerchief for the cook, toque for pastry, badge for a student)
  let stVm: any = $state(null);
  $effect(() => { const e = stVm?.enum("station"); if (e) e.value = picked || "none"; });
  // Back on the first start closes the tour instead of closing the app
  $effect(() => backClose(() => tour.close()));
  // a cook (or someone who picked nothing) lands on the recipe of the day at 50 portions: the grams for a real batch
  // in the first seconds; chefs, pastry and students go to their own start (role.ts START_AT)
  async function finish() {
    tour.close();
    const to = picked ? await setRole(picked) : "#today";
    // the library may still be loading on a slow first start: wait for it (up to 15 s)
    if (to === "#today") for (let i = 0; i < 75 && !R.length; i++) await new Promise((ok) => setTimeout(ok, 200));
    const r = to === "#today" ? recipeOfDay() : null;
    // after the tour's own history entry is gone (backstack.ts), or Back would undo this step
    if (r) await new Promise((ok) => setTimeout(ok, 120));
    if (r) { router.go("#r-" + r.id + "?p=50"); toast.show("Recipe of the day for 50 portions. Change the number at the top"); }
    else if (to !== "#today") router.go(to);
  }
  const BASE = import.meta.env.BASE_URL;
  // two cards: what the app does in four lines, then the one question that sets the starting point
  const WHAT = [
    { i: "tab-recipes", t: `${R.length.toLocaleString("en")} tech cards in grams`, x: "Scale any dish to your guests, filter by allergens and diet" },
    { i: "kitchen", t: "Orders and prep", x: "The supplier list, the prep plan by day, labels and PDFs" },
    { i: "tools", t: "Kitchen tools", x: "Cost, yield, brines, sous-vide and timers that keep running" },
    { i: "cap", t: "Learn the craft", x: "Short lessons, tests and certificates for the team" },
  ];
  const S = [{ i: "", t: "Welcome, chef" }, { i: "chef", t: "What do you do in the kitchen?" }];
  let i = $state(0);
  const last = $derived(i === S.length - 1);
  // Fuego greets on the first card, nods at each next one and is proud on the last
  function go(d: number) { const n = i + d; if (n >= 0 && n < S.length) { i = n; fuego.cue(d < 0 ? "behind" : n === S.length - 1 ? "proud" : "nod"); } else if (n >= S.length) finish(); }
  let x0 = 0;
  const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "Escape") tour.close(); };
  $effect(() => { addEventListener("keydown", key); return () => removeEventListener("keydown", key); });
</script>
<div class="tour" role="dialog" aria-modal="true" aria-label={tx("Welcome to Toquebook")}>
  <div class="card" onpointerdown={(e) => (x0 = e.clientX)} onpointerup={(e) => { const d = e.clientX - x0; if (Math.abs(d) > 60) go(d < 0 ? 1 : -1); }} role="presentation">
    <div class="hero" style="--img:url({BASE}bg/today-dark.webp)"><span class="hl"><img class="ic app" src="{BASE}../icon-192.png" alt="" width="58" height="58" /><b class="brand">{tx("Toquebook")}</b></span>{#if fuegoSet.v.on}<span class="fz">{#if last}<FuegoArt artboard="StationPick" sm="Station" size={104} setup={(vm) => { stVm = vm; return () => (stVm = null); }} />{:else}<Fuego size={104} cue="tap" mood={0} />{/if}</span>{/if}</div>
    <div class="body">
      {#key i}<div class="sl"><h2>{tx(S[i].t)}</h2>
        {#if !last}<ul class="what">{#each WHAT as w}<li><span class="wi"><Icon name={w.i} size={20} /></span><span><b>{tp(w.t)}</b><small>{tx(w.x)}</small></span></li>{/each}</ul>
        {:else}<div class="roles" role="radiogroup" aria-label={tx("What do you do in the kitchen?")}>
          {#each ROLES as [k, name, what]}<button role="radio" aria-checked={picked === k} onclick={() => (picked = picked === k ? "" : k)}><b>{tx(name)}</b><small>{tx(what)}</small></button>{/each}</div>
          <p class="hint">{tx("It only sets your starting tools. Change it any time in Settings.")}</p>{/if}</div>{/key}
      <div class="dots" aria-hidden="true">{#each S as _, j}<i class:on={j === i}></i>{/each}</div>
      <p class="sr" aria-live="polite">{tx("Card")} {i + 1} of {S.length}</p>
      <div class="bt">
        {#if !last}<button class="skip" onclick={() => tour.close()}>{tx("Skip")}</button>{:else}<span class="free">{tx("Free · no account · works offline")}</span>{/if}
        <button class="nx" onclick={() => go(1)}>{last ? "Start cooking" : "Next"}<Icon name={last ? "check" : "fwd"} size={18} /></button>
      </div>
    </div>
  </div>
</div>
<style>
  .tour { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: calc(var(--sat) + 16px) 16px calc(var(--sab) + 16px); background: color-mix(in srgb, #000 55%, transparent); animation: fade .25s var(--ease); }
  @keyframes fade { from { opacity: 0; } }
  .card { width: min(440px, 100%); background: var(--surface); color: var(--ink); border-radius: 24px; overflow: hidden; box-shadow: var(--sh-3); touch-action: pan-y; }
  .hero { position: relative; height: 170px; background: linear-gradient(180deg, transparent 30%, color-mix(in srgb, var(--hero) 85%, transparent)), var(--img) center / cover no-repeat, var(--hero); display: flex; align-items: flex-end; justify-content: space-between; padding: 18px 20px; }
  .ic { width: 58px; height: 58px; border-radius: 16px; background: var(--accent); color: #fff; display: grid; place-items: center; box-shadow: 0 8px 24px rgba(0, 0, 0, .3); }
  .ic.app { display: block; object-fit: cover; background: none; }
  .hl { display: flex; align-items: center; gap: 12px; }
  .fz { margin: 0 -10px -14px 0; }
  .brand { color: #fff; font: 800 22px var(--f-display); letter-spacing: -.03em; }
  .body { padding: 20px 22px 18px; display: grid; gap: 14px; }
  .sl { animation: in .25s var(--ease); display: grid; gap: 12px; min-height: 236px; align-content: start; }
  @keyframes in { from { opacity: 0; transform: translateX(14px); } }
  h2 { font-size: 22px; line-height: 1.2; letter-spacing: -.01em; }
  p { color: var(--ink-2); font-size: 15.5px; line-height: 1.5; }
  .what { list-style: none; margin: 2px 0 0; padding: 0; display: grid; gap: 12px; }
  .what li { display: flex; gap: 12px; align-items: center; } .what li > span:last-child { display: grid; gap: 1px; }
  .what b { font-size: 15px; } .what small { font-size: 13.5px; color: var(--muted); line-height: 1.35; }
  .wi { flex: none; width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--accent-soft); color: var(--accent); }
  .roles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 2px; }
  .roles button { border: 0; border-radius: 16px; padding: 12px; min-height: 76px; background: var(--sunk); color: var(--ink); text-align: left; display: grid; align-content: start; gap: 3px; transition: background .2s, color .2s; }
  .roles b { font-size: 14.5px; line-height: 1.25; } .roles small { font-size: 12.5px; line-height: 1.3; color: var(--muted); }
  .roles button[aria-checked="true"] { background: var(--pri); color: var(--pri-ink); } .roles button[aria-checked="true"] small { color: inherit; opacity: .75; }
  .hint { font-size: 13px; color: var(--muted); }
  .dots { display: flex; gap: 6px; } .dots i { width: 7px; height: 7px; border-radius: 999px; background: var(--line); transition: width .2s var(--ease), background .2s; } .dots i.on { width: 22px; background: var(--accent); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .bt { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .skip { border: 0; background: none; color: var(--muted); font-size: 15px; padding: 10px 4px; }
  .free { font-size: 12.5px; color: var(--muted); min-width: 0; }
  .nx { white-space: nowrap; flex: none; display: inline-flex; align-items: center; gap: 8px; height: 50px; padding: 0 22px; border: 0; border-radius: 999px; background: var(--pri); color: var(--pri-ink); font-size: 16px; font-weight: 700; }
  @media (prefers-reduced-motion: reduce) { .tour, .sl { animation: none; } }
</style>
