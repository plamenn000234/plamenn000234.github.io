<script lang="ts">
  import { t as tx, tf, lang, spoonText, tp, pn, rt } from "../core/i18n.svelte";
  // Cook mode: one step at a time in large type, the screen stays on, swipe or tap to move, times start timers.
  import { untrack } from "svelte";
  import { win } from "../core/review";
  import { awakeHeld, wake } from "../core/awake";
  import Icon from "../ui/Icon.svelte";
  import Timed from "../ui/Timed.svelte";
  import { byId, detail, headIn, isEs, piecesIn, stepsIn, type Detail } from "../core/catalog";
  import { cardUses, type Use } from "../core/stepUse";
  import { partOf, fmtG, por, eggPcs, spoons, vegPcs } from "../core/util";
  import { router } from "../core/router.svelte";
  import { toast } from "../core/ui.svelte";
  import { noteOf } from "../core/notes.svelte";
  import { who } from "../core/who.svelte";
  import { plainWords } from "../core/plain";
  import Plain from "../ui/Plain.svelte";
  import { cookedNow } from "../core/diary.svelte";
  import Service from "../ui/Service.svelte";
  import { voice, type Said } from "../core/voice.svelte";
  import { SvelteSet } from "svelte/reactivity";
  let { id }: { id: string } = $props();
  const r = $derived(byId.get(id));
  const p = $derived(Math.max(1, Number(router.route.q.get("p")) || r?.N || 1));
  const f = $derived(r ? p / r.N : 1);
  const small = (n: string, g: number) => eggPcs(n, g) || (p <= 12 ? spoonText(spoons(n, g) || (who.home ? vegPcs(n, g) : "")) : "");
  const note = $derived(noteOf(id));
  let d = $state<Detail | null>(null), err = $state(false), i = $state(0), showIng = $state(false), awake = $state(false);
  $effect(() => { const rr = r; if (rr) detail(rr).then((x) => (d = x || { c: [] })).catch(() => (err = true)); });
  const uses = $derived(d ? cardUses(d.c) : []);
  const steps = $derived(d ? d.c.flatMap((c, n) => stepsIn(d, c).map((s, k) => ({ comp: d!.c.length > 1 ? headIn(d, c) : "", s, use: uses[n][k]?.use ?? [], rest: uses[n][k]?.rest ?? [], c, k }))) : []);
  const ings = $derived(d ? d.c.flatMap((c) => c[2].map((x) => ({ comp: d!.c.length > 1 ? headIn(d, c) : "", n: x[0], q: x[1] }))) : []);

  $effect(() => {
    untrack(() => wake(true).then((ok) => { awake = ok; if (!ok) { try { if (!sessionStorage.getItem("bb-wake-told")) { sessionStorage.setItem("bb-wake-told", "1"); toast.show(tx("This browser can't keep the screen on")); } } catch {} } }));
    const vis = () => { if (document.visibilityState === "visible" && !awakeHeld() && !window.ChefsheetApp) wake(true); };
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight" || e.key === " ") go(1); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "Escape") exit(); };
    document.addEventListener("visibilitychange", vis); addEventListener("keydown", key);
    document.documentElement.classList.add("cooking");
    return () => { wake(false); document.removeEventListener("visibilitychange", vis); removeEventListener("keydown", key); document.documentElement.classList.remove("cooking"); };
  });
  // what is already weighed or in the pot: a tick on the amount, kept with the place
  const ticks = new SvelteSet<string>();
  const tick = (k: string) => { if (!ticks.delete(k)) ticks.add(k); };
  const nameOf = (u: Use) => pn(u.full) === u.full ? u.n : pn(u.full).split(/[,(]/)[0].trim();
  // read aloud: the step in the language of the card, then its amounts
  const read = () => {
    const s = steps[i]; if (!s || !d) return;
    const say: Said[] = [[s.s, isEs(d) ? "es" : "en"]], amounts = s.use.filter((u) => !ticks.has(i + ":" + u.key) && u.from < 0).map((u) => nameOf(u) + ", " + fmtG(u.q * f));
    if (amounts.length) say.push([amounts.join(". ") + ".", lang.v === "es" ? "es" : "en"]);
    voice.say(say);
  };
  $effect(() => { void i; if (!voice.on || !steps.length || served || showIng) return; untrack(read); });
  $effect(() => () => voice.stop());
  // a call or a closed app does not lose the place: the step is kept on this device for six hours
  const PLACE = "cs-cook";
  let back = false;
  $effect(() => {
    const n = steps.length, at = i, k = [...ticks]; if (!n) return;
    untrack(() => {
      if (!back) { back = true; try { const k = JSON.parse(localStorage.getItem(PLACE) || "null"); if (k?.id === id && (k.i > 0 || k.k?.length) && k.i < n && Date.now() - k.t < 216e5) { for (const x of k.k || []) ticks.add(x); if (!k.i) return; i = k.i; toast.show(tx("You stopped at this step")); return; } } catch {} }
      try { if ((at || k.length) && !served) localStorage.setItem(PLACE, JSON.stringify({ id, i: at, t: Date.now(), k })); else localStorage.removeItem(PLACE); } catch {}
    });
  });
  let box = $state<HTMLElement>();
  $effect(() => { void i; box?.scrollTo(0, 0); });
  function go(dir: number) { const n = i + dir; if (n >= 0 && n < steps.length) i = n; else if (n >= steps.length) finish(); }
  // the last step: "Service!" (the bell on the pass), what was cooked, then back to the recipe
  const t0 = Date.now();
  let served = $state(false);
  function finish() { if (served) return; win("cook:done"); if (who.home && r) cookedNow([r.id]); served = true; try { localStorage.removeItem(PLACE); } catch {} }
  function exit() { router.go(r ? "#r-" + id : "#recipes"); }
  let x0 = 0, y0 = 0;
  const down = (e: PointerEvent) => { x0 = e.clientX; y0 = e.clientY; };
  const up = (e: PointerEvent) => { const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); };
</script>
{#snippet amount(u: Use)}{@const k = i + ":" + u.key}<li><button aria-pressed={ticks.has(k)} onclick={() => tick(k)}>{#if ticks.has(k)}<Icon name="check" size={16} />{/if}<span>{nameOf(u)}</span>{#if u.from >= 0}<small>{tf("from step {0}", u.from + 1)}</small>{:else}<b class="num">{fmtG(u.q * f)}{small(u.n, u.q * f)}</b>{#if u.many}<small>{tx("in all")}</small>{/if}{/if}</button></li>{/snippet}
{#if served}<Service dish={(r && rt(r)) || tx("Recipe")} portions={tp(por(p))} steps={steps.length} mins={Math.round((Date.now() - t0) / 60000)} onclose={exit} onagain={() => { served = false; ticks.clear(); i = 0; }} />{/if}
<div class="cook" role="dialog" aria-modal="true" aria-label={tx("Cook mode")}>
  <header>
    <button class="ib" aria-label={tx("Exit cook mode")} onclick={exit}><Icon name="close" size={20} /></button>
    <div class="ttl"><b>{(r && rt(r)) || tx("Recipe")}</b><small>{tp(por(p))}{awake ? " · " + tx("screen stays on") : ""}</small></div>
    {#if voice.can}<button class="ib" class:on={voice.on} aria-pressed={voice.on} aria-label={tx("Read the steps aloud")} onclick={() => voice.toggle()}><Icon name="voice" size={20} /></button>{/if}
    <button class="ib" class:on={showIng} aria-pressed={showIng} aria-label={tx("Ingredients")} onclick={() => (showIng = !showIng)}><Icon name="tool-prep" size={20} /></button>
  </header>
  {#if !r}<div class="wait"><p role="alert">{tx("This dish is not on the menu")}</p><a class="btn pri" href="#recipes"><span>{tx("Back to all recipes")}</span></a></div>
  {:else if err && !d}<p class="wait" role="alert">{tx("Could not load this recipe. Check your connection and open it again.")}</p>
  {:else if !d}<p class="wait">{tx("Loading…")}</p>
  {:else if showIng}
    <section class="ing">{#if note}<p class="cnote"><span>{tx("My notes")}</span>{note}</p>{/if}<h2>{tx("Ingredients for")} {tp(por(p))}</h2>
      <ul>{#each ings as x}<li><span>{pn(x.n)}{#if x.comp}<small>{partOf(x.comp, p !== r.N)}</small>{/if}</span><b class="num">{typeof x.q === "number" ? fmtG(x.q * f) + small(x.n, x.q * f) : x.q}</b></li>{/each}</ul>
      <button class="back2" onclick={() => (showIng = false)}>{tx("Back to the steps")}</button></section>
  {:else if !steps.length}<p class="wait">{tx("This recipe has no method yet.")}</p>
  {:else}
    <div class="bar"><i style="width:{((i + 1) / steps.length) * 100}%"></i></div>
    <section class="step" bind:this={box} onpointerdown={down} onpointerup={up} role="presentation">
      <div class="sh"><p class="n">{tx("Step")} {i + 1} {tx("of")} {steps.length}{steps[i].comp ? " · " + partOf(steps[i].comp, p !== r.N) : ""}</p>{#if voice.on && voice.can}<button class="rd" onclick={read}><Icon name="voice" size={16} />{tx("Read again")}</button>{/if}</div>
      <div aria-live="polite">{#key i}<p class="tx" class:short={steps[i].s.length < 110}><Timed text={steps[i].s} ctx={r ? rt(r) : ""} /></p>{/key}</div>
      {#key i}
        {@const pcs = piecesIn(d, steps[i].c, steps[i].k, r?.N || 1, p)}{#if steps[i].use.length || pcs.length}<ul class="use" aria-label={tx("Quantities for this step")}>{#each steps[i].use as u (u.key)}{@render amount(u)}{/each}{#each pcs as [q, w] (w)}<li class="pc"><span>{w}</span><b class="num">{q}</b></li>{/each}</ul>{/if}
        {#if steps[i].rest.length}<p class="rl">{tx("Also in the recipe")}</p><ul class="use">{#each steps[i].rest as u (u.key)}{@render amount(u)}{/each}</ul>{/if}{/key}
      {#if who.home && !isEs(d)}{@const words = plainWords([steps[i].s])}{#if words.length}<div class="next"><Plain {words} /></div>{/if}{/if}
      {#if i === 0 && note}<p class="next cn"><span>{tx("My notes")}</span>{note}</p>{/if}
      {#if steps[i + 1]}<button class="next nxt" onclick={() => go(1)}><span>{tx("Next")}</span>{steps[i + 1].s}</button>{/if}
    </section>
    <nav class="nav">
      <button class="pv" disabled={i === 0} onclick={() => go(-1)}><Icon name="back" size={22} />{tx("Back")}</button>
      {#if i < steps.length - 1}<button class="nx" onclick={() => go(1)}>{tx("Next step")}<Icon name="fwd" size={22} /></button>
      {:else}<button class="nx" onclick={finish}>{tx("Finish")}<Icon name="check" size={22} /></button>{/if}
    </nav>
  {/if}
</div>
<style>
  .use { list-style: none; margin: 14px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .use button, .use .pc { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 12px; border: 0; border-radius: var(--r); background: var(--surface); color: var(--ink); box-shadow: inset 0 0 0 1px var(--hair); font: inherit; font-size: 15px; text-align: left; }
  /* ticked: weighed or in the pot */
  .use button[aria-pressed="true"] { background: var(--sunk); box-shadow: none; color: var(--muted); } .use button[aria-pressed="true"] b { color: var(--muted); } .use button[aria-pressed="true"] span { text-decoration: line-through; }
  .use b { font-size: 16px; color: var(--accent); } .use small { font-size: 13px; color: var(--muted); margin-left: -3px; } .rl { margin-top: 18px; font-size: 13px; font-weight: 600; color: var(--muted); } .rl + .use { margin-top: 8px; }
  .cook { position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; background: var(--bg); color: var(--ink); padding: 0 0 calc(var(--sab) + 14px); }
  header { display: flex; align-items: center; gap: 12px; padding: calc(var(--sat) + 10px) 16px 10px; background: var(--fr); --ink: var(--fr-ink); --muted: var(--fr-mute); --sunk: var(--fr-2); color: var(--ink); }
  .ttl { flex: 1; min-width: 0; display: grid; text-align: center; } .ttl b { font-size: 16px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .ttl small { font-size: 12.5px; color: var(--muted); }
  .ib { width: 46px; height: 46px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); display: grid; place-items: center; flex: none; }
  .ib.on { background: var(--fr-ink); color: var(--fr); }
  .bar { height: 9px; background: var(--rail); overflow: hidden; } .bar i { display: block; height: 100%; background: var(--accent); transition: width .25s var(--ease); }
  .step { flex: 1; overflow-y: auto; padding: 28px 24px 16px; max-width: 760px; width: 100%; margin: 0 auto; touch-action: pan-y; }
  .sh { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 20px; } .sh :global(.fuego) { margin: -14px -4px -4px 0; }
  .n { font-size: 13px; font-weight: 700; color: var(--accent); }
  /* a tablet on the wall or a laptop on the pass: the step reads from a metre away (deep analysis 10.12 item 13) */
  @media (min-width: 900px) { .step, .nav, .ing { max-width: 1000px; } .step .tx { font-size: clamp(34px, 3.4vw, 48px); line-height: 1.25; } .step .tx.short { font-size: clamp(40px, 4.2vw, 56px); line-height: 1.18; } .use button, .use .pc { font-size: 18px; } .next { font-size: 18px; } }
  .tx { font-size: clamp(24px, 6.4vw, 34px); line-height: 1.35; font-weight: 600; letter-spacing: -.01em; margin-top: 14px; animation: in .25s var(--ease); }
  .tx.short { font-size: clamp(28px, 7.8vw, 40px); line-height: 1.26; }
  .tx :global(button) { font-size: inherit; }
  @keyframes in { from { opacity: 0; transform: translateX(16px); } }
  .next { margin-top: 28px; padding: 14px 16px; border-radius: var(--r-m); background: var(--sunk); color: var(--ink-2); font-size: 15px; line-height: 1.45; }
  .nxt { display: block; width: 100%; border: 0; font-family: inherit; text-align: left; } .nxt:active { box-shadow: inset 0 0 0 2px var(--ink-2); }
  .rd { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; margin: -12px 0; border: 0; background: none; color: var(--ink-2); font: 600 14px var(--f-body, inherit); }
  .next span { display: block; font-size: 12px; font-weight: 700; color: var(--muted); margin-bottom: 4px; }
  .nav { display: grid; grid-template-columns: 1fr 2fr; gap: 10px; padding: 10px 16px 0; box-sizing: border-box; max-width: 1000px; width: 100%; margin: 0 auto; }
  .nav button { height: 76px; border: 0; border-radius: var(--r); display: inline-flex; align-items: center; justify-content: center; gap: 8px; font-size: 18px; font-weight: 700; }
  .pv { background: var(--sunk); color: var(--ink); } .pv:disabled { opacity: .4; }
  .nx { background: var(--accent); color: var(--accent-ink); }
  .ing { flex: 1; overflow-y: auto; padding: 16px 20px; max-width: 760px; width: 100%; margin: 0 auto; }
  .ing h2 { font-size: 20px; margin-bottom: 8px; }
  .ing ul { list-style: none; margin: 0; padding: 0; }
  .ing li { display: flex; justify-content: space-between; gap: 12px; padding: 13px 0; box-shadow: inset 0 -1px 0 var(--hair); font-size: 18px; }
  .ing li span { display: grid; } .ing li small { font-size: 12px; color: var(--muted); } .ing li b { font-weight: 700; white-space: nowrap; }
  .back2 { margin-top: 16px; width: 100%; height: 56px; border: 0; border-radius: var(--r); background: var(--pri); color: var(--pri-ink); font-size: 17px; font-weight: 700; }
  .cnote { margin-bottom: 16px; padding: 14px 16px; border-radius: var(--r-m); background: var(--sunk); font-size: 16px; line-height: 1.45; white-space: pre-wrap; }
  .cnote span, .cn span { display: block; font-size: 12px; font-weight: 700; color: var(--accent); margin-bottom: 4px; }
  .cn { white-space: pre-wrap; box-shadow: inset 3px 0 0 var(--accent); }
  .wait { padding: 40px 24px; color: var(--muted); }
  /* a phone on its side: the step and its amounts first, everything around them lower */
  @media (max-height: 480px) and (orientation: landscape) {
    header { padding: calc(var(--sat) + 4px) 16px 4px; } .step { padding: 14px 24px 12px; max-width: none; } .step .tx, .step .tx.short { font-size: 24px; } .nav { padding-top: 8px; max-width: none; } .nav button { height: 54px; }
  }
</style>
