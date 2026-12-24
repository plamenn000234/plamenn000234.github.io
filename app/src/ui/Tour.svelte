<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Welcome tour: two questions on the first start. Where do you cook? Then the people at home, or your station at work. Swipe, arrows or the buttons move between them.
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
  import { ROOT } from "../core/catalog";
  import { wk } from "../core/weekState.svelte";
  import Stepper from "./Stepper.svelte";
  import EatPick from "./EatPick.svelte";
  const r0 = role();
  // home until the cook says otherwise: whoever skips the questions gets the simple menu
  let place = $state<"" | "home" | "work">(r0 === "home" ? "home" : r0 ? "work" : "");
  let picked = $state<Role | "">(r0 === "home" ? "" : r0);
  let people = $state(wk.v.people || 2);
  // no answer: the link that opened the app says it. A class or a lesson is a student, an order or a prep plan is a cook, the rest cook at home
  async function skip() {
    const { tab, view } = router.route, work = tab === "kitchen" && !["week", "sets", "set", "homedish", "session"].includes(view);
    if (!role()) await setRole(tab === "learn" ? "student" : work ? "cook" : "home"); tour.close();
  }
  // last card: Fuego dresses for the station picked (tall toque for the chef, neckerchief for the cook, toque for pastry, badge for a student)
  let stVm: any = $state(null);
  $effect(() => { const e = stVm?.enum("station"); if (e) e.value = picked || "none"; });
  // Back on the first start closes the tour instead of closing the app
  $effect(() => backClose(() => skip()));
  // a cook (or someone who picked nothing) lands on the recipe of the day at 50 portions: the grams for a real batch
  // in the first seconds; chefs, pastry and students go to their own start (role.ts START_AT)
  async function finish() {
    tour.close();
    if (place === "home") { wk.v.people = people; wk.save(); const h = await setRole("home"); await new Promise((ok) => setTimeout(ok, 120)); router.go(h); return; }
    const to = picked ? await setRole(picked) : "#today";
    // the library may still be loading on a slow first start: wait for it (up to 15 s)
    if (to === "#today") for (let i = 0; i < 75 && !R.length; i++) await new Promise((ok) => setTimeout(ok, 200));
    const r = to === "#today" ? recipeOfDay() : null;
    // after the tour's own history entry is gone (backstack.ts), or Back would undo this step
    if (r) await new Promise((ok) => setTimeout(ok, 120));
    if (r) { router.go("#r-" + r.id + "?p=50"); toast.show("Recipe of the day for 50 portions. Change the number at the top"); }
    else if (to !== "#today") router.go(to);
  }
  let i = $state(0);
  const last = $derived(i === 1);
  // Fuego greets on the first card, nods at each next one and is proud on the last
  function go(d: number) { const n = i + d; if (n === 1 && !place) return; if (n >= 0 && n < 2) { i = n; fuego.cue(d < 0 ? "behind" : "proud"); } else if (n >= 2) finish(); }
  function choose(x: "home" | "work") { place = x; i = 1; fuego.cue("nod"); }
  let x0 = 0;
  const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "Escape") skip(); };
  $effect(() => { addEventListener("keydown", key); return () => removeEventListener("keydown", key); });
</script>
<div class="tour" role="dialog" aria-modal="true" aria-label={tx("Welcome to Toquebook")}>
  <div class="card" onpointerdown={(e) => (x0 = e.clientX)} onpointerup={(e) => { const d = e.clientX - x0; if (Math.abs(d) > 60) go(d < 0 ? 1 : -1); }} role="presentation">
    <div class="hero"><b class="brand">{tx("Toquebook")}</b>{#if fuegoSet.v.on && !(last && place === "home")}<span class="fz">{#if last}<FuegoArt artboard="StationPick" sm="Station" size={60} setup={(vm) => { stVm = vm; return () => (stVm = null); }} />{:else}<Fuego size={56} cue="tap" mood={0} />{/if}</span>{/if}</div>
    <div class="body">
      {#key i}<div class="sl">
        {#if !last}<h2>{tx("Where do you cook?")}</h2>
          <div class="wh"><button class="home" onclick={() => choose("home")}><img src="{ROOT}img/dish/potjie.webp" alt="" width="84" height="84" /><span><b>{tx("At home")}</b><small>{tx("Dinners for the week: one shopping list, one cooking session, boxes with the day on them")}</small></span></button>
          <button class="work" onclick={() => choose("work")}><img src="{ROOT}img/dish/cloche.webp" alt="" width="84" height="84" /><span><b>{tx("At work")}</b><small>{tx("Grams for any number of guests, orders, prep plans, costs, food safety logs")}</small></span></button></div>
          <p class="hint">{R.length.toLocaleString("en")} {tx("recipes in both. You can change this in Settings.")}</p>
        {:else if place === "home"}<h2>{tx("How many people do you cook for?")}</h2>
          <div><Stepper min={1} max={12} label="People" bind:value={people} /></div>
          <h2 class="q2">{tx("What don't you eat?")}</h2><EatPick />
        {:else}<h2>{tx("What do you do in the kitchen?")}</h2><div class="roles" role="radiogroup" aria-label={tx("What do you do in the kitchen?")}>
          {#each ROLES as [k, name, what] (k)}<button role="radio" aria-checked={picked === k} onclick={() => (picked = picked === k ? "" : k)}><b>{tx(name)}</b><small>{tx(what)}</small></button>{/each}</div>
          <p class="hint">{tx("It only sets your starting tools. Change it any time in Settings.")}</p>{/if}</div>{/key}
      <div class="dots" aria-hidden="true"><i class:on={i === 0}></i><i class:on={i === 1}></i></div>
      <p class="sr" aria-live="polite">{tx("Card")} {i + 1} / 2</p>
      <div class="bt">
        {#if !last}<button class="skip" onclick={skip}>{tx("Skip")}</button><span class="free">{tx("Free · no account · works offline")}</span>
        {:else}<button class="skip" onclick={() => go(-1)}>{tx("Back")}</button><button class="nx" onclick={() => go(1)}>{tx(place === "home" ? "Choose a set" : "Start cooking")}</button>{/if}
      </div>
    </div>
  </div>
</div>
<style>
  .tour { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: calc(var(--sat) + 16px) 16px calc(var(--sab) + 16px); background: var(--fr); animation: fade .25s var(--ease); }
  @keyframes fade { from { opacity: 0; } }
  .card { width: min(460px, 100%); max-height: 100%; overflow-y: auto; background: var(--surface); color: var(--ink); border-radius: var(--r); box-shadow: none; touch-action: pan-y; }
  .hero { position: relative; height: 96px; background: var(--fr); display: flex; align-items: flex-end; justify-content: space-between; padding: 0 22px 24px; } .hero::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 9px; background: var(--rail); box-shadow: var(--rail-e); }
  .fz { margin: 0 -6px -8px 0; }
  .brand { color: var(--fr-ink); font: 800 44px/.9 var(--f-mark); letter-spacing: -.015em; }
  .wh { display: grid; gap: 10px; } .wh button { display: grid; grid-template-columns: 84px minmax(0, 1fr); align-items: center; gap: 14px; padding: 12px 14px 12px 10px; border: 0; border-radius: var(--r); background: var(--raised); box-shadow: inset 0 0 0 1.5px var(--line); color: var(--ink); text-align: left; } .wh button:active { box-shadow: inset 0 0 0 2px var(--accent); }
  .wh img { filter: var(--dish-f); } .wh span { display: grid; gap: 3px; } .wh b { font: 800 27px/1 var(--f-mark); } .wh small { font-size: 14px; line-height: 1.4; color: var(--muted); }
  .body { padding: 20px 22px 18px; display: grid; gap: 14px; }
  .sl { animation: in .25s var(--ease); display: grid; gap: 12px; min-height: 236px; align-content: start; }
  @keyframes in { from { opacity: 0; transform: translateX(14px); } }
  h2 { font-size: 22px; line-height: 1.2; letter-spacing: -.01em; }
  .q2 { margin-top: 12px; }
  p { color: var(--ink-2); font-size: 15.5px; line-height: 1.5; }
  .roles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 2px; }
  .roles button { border: 0; border-radius: var(--r); padding: 12px; min-height: 76px; background: var(--sunk); color: var(--ink); text-align: left; display: grid; align-content: start; gap: 3px; transition: background .2s, color .2s; }
  .roles b { font-size: 14.5px; line-height: 1.25; } .roles small { font-size: 12.5px; line-height: 1.3; color: var(--muted); }
  .roles button[aria-checked="true"] { background: var(--pri); color: var(--pri-ink); } .roles button[aria-checked="true"] small { color: inherit; opacity: .75; }
  .hint { font-size: 13px; color: var(--muted); }
  .dots { display: flex; gap: 6px; } .dots i { width: 7px; height: 7px; border-radius: 999px; background: var(--line); transition: width .2s var(--ease), background .2s; } .dots i.on { width: 22px; background: var(--accent); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .bt { position: sticky; bottom: 0; margin: 0 -22px -18px; padding: 10px 22px 16px; background: var(--surface); box-shadow: 0 -1px 0 var(--line); display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .skip { border: 0; background: none; color: var(--muted); font-size: 15px; padding: 10px 4px; }
  .free { font-size: 12.5px; color: var(--muted); min-width: 0; }
  .nx { white-space: nowrap; flex: none; display: inline-flex; align-items: center; gap: 8px; height: 50px; padding: 0 22px; border: 0; border-radius: var(--r-c); background: var(--accent); color: var(--accent-ink); font-size: 16px; font-weight: 600; }
  @media (prefers-reduced-motion: reduce) { .tour, .sl { animation: none; } }
</style>
