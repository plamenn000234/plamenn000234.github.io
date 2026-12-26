<script lang="ts">
  import { t as tx, spoonText, tp, pn, rt } from "../core/i18n.svelte";
  // Cook mode: one step at a time in large type, the screen stays on, swipe or tap to move, times start timers.
  import { untrack } from "svelte";
  import { win } from "../core/review";
  import { awakeHeld, wake } from "../core/awake";
  import Icon from "../ui/Icon.svelte";
  import Timed from "../ui/Timed.svelte";
  import { byId, detail, headIn, isEs, piecesIn, stepsIn, type Detail } from "../core/catalog";
  import { partOf, fmtG, por, eggPcs, spoons, vegPcs } from "../core/util";
  import { router } from "../core/router.svelte";
  import { toast } from "../core/ui.svelte";
  import { noteOf } from "../core/notes.svelte";
  import { who } from "../core/who.svelte";
  import { plainWords } from "../core/plain";
  import Plain from "../ui/Plain.svelte";
  import Service from "../ui/Service.svelte";
  let { id }: { id: string } = $props();
  const r = $derived(byId.get(id));
  const p = $derived(Math.max(1, Number(router.route.q.get("p")) || r?.N || 1));
  const f = $derived(r ? p / r.N : 1);
  const small = (n: string, g: number) => eggPcs(n, g) || (p <= 12 ? spoonText(spoons(n, g) || (who.home ? vegPcs(n, g) : "")) : "");
  const note = $derived(noteOf(id));
  let d = $state<Detail | null>(null), i = $state(0), showIng = $state(false), awake = $state(false);
  $effect(() => { const rr = r; if (rr) detail(rr).then((x) => (d = x || { c: [] })).catch(() => (d = { c: [] })); });
  // the grams of the ingredients a step names ("Season the beef with the salt and pepper" -> beef 2 kg · salt 20 g · pepper 5 g)
  const SKIP = new Set(["fresh", "ground", "whole", "chopped", "sliced", "diced", "peeled", "dried", "unsalted", "salted", "minced", "grated", "crushed", "large", "small", "medium", "white", "black", "green", "plain", "light", "dark", "extra", "virgin", "cold", "warm", "soft", "hard", "with", "without", "cooked", "raw", "house", "dice", "cubes", "leaves", "sprigs", "juice", "pieces"]);
  function named(text: string, list: Detail["c"][number][2]) {
    const t = " " + text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ") + " ";
    const out: { n: string; full: string; q: number }[] = []; const taken = new Set<string>();
    for (const x of list) {
      if (typeof x[1] !== "number" || /^(cooked |total )?yield/i.test(x[0])) continue;
      const base = x[0].split(/[,(;]/)[0].toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, " ").trim();
      const words = base.split(/\s+/).filter((w) => w.length >= 4 && !SKIP.has(w));
      // a word shared by two ingredients ("beef" in Beef chuck and Beef stock) goes to the first one unless the step names the other in full
      const full = t.includes(" " + base + " ");
      const w = words.find((w) => !taken.has(w) && (t.includes(" " + w + " ") || t.includes(" " + w + "s ") || (w.endsWith("s") && t.includes(" " + w.slice(0, -1) + " "))));
      if (full || w) { out.push({ n: x[0].split(/[,(]/)[0].trim(), full: x[0], q: x[1] }); if (w) taken.add(w); }
    }
    return out.slice(0, 6);
  }
  const steps = $derived(d ? d.c.flatMap((c) => stepsIn(d, c).map((s, k) => ({ comp: d!.c.length > 1 ? headIn(d, c) : "", s, use: named(c[3][k], c[2]), c, k }))) : []);
  const ings = $derived(d ? d.c.flatMap((c) => c[2].map((x) => ({ comp: d!.c.length > 1 ? headIn(d, c) : "", n: x[0], q: x[1] }))) : []);

  $effect(() => {
    untrack(() => wake(true).then((ok) => { awake = ok; if (!ok) { try { if (!sessionStorage.getItem("bb-wake-told")) { sessionStorage.setItem("bb-wake-told", "1"); toast.show(tx("This browser can't keep the screen on")); } } catch {} } }));
    const vis = () => { if (document.visibilityState === "visible" && !awakeHeld() && !window.ChefsheetApp) wake(true); };
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight" || e.key === " ") go(1); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "Escape") exit(); };
    document.addEventListener("visibilitychange", vis); addEventListener("keydown", key);
    document.documentElement.classList.add("cooking");
    return () => { wake(false); document.removeEventListener("visibilitychange", vis); removeEventListener("keydown", key); document.documentElement.classList.remove("cooking"); };
  });
  // a call or a closed app does not lose the place: the step is kept on this device for six hours
  const PLACE = "cs-cook";
  let back = false;
  $effect(() => {
    const n = steps.length, at = i; if (!n) return;
    untrack(() => {
      if (!back) { back = true; try { const k = JSON.parse(localStorage.getItem(PLACE) || "null"); if (k?.id === id && k.i > 0 && k.i < n && Date.now() - k.t < 216e5) { i = k.i; toast.show(tx("You stopped at this step")); return; } } catch {} }
      try { if (at && !served) localStorage.setItem(PLACE, JSON.stringify({ id, i: at, t: Date.now() })); else localStorage.removeItem(PLACE); } catch {}
    });
  });
  let box = $state<HTMLElement>();
  $effect(() => { void i; box?.scrollTo(0, 0); });
  function go(dir: number) { const n = i + dir; if (n >= 0 && n < steps.length) i = n; else if (n >= steps.length) finish(); }
  // the last step: "Service!" (the bell on the pass), what was cooked, then back to the recipe
  const t0 = Date.now();
  let served = $state(false);
  function finish() { if (served) return; win("cook:done"); served = true; try { localStorage.removeItem(PLACE); } catch {} }
  function exit() { router.go("#r-" + id); }
  let x0 = 0, y0 = 0;
  const down = (e: PointerEvent) => { x0 = e.clientX; y0 = e.clientY; };
  const up = (e: PointerEvent) => { const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); };
</script>
{#if served}<Service dish={(r && rt(r)) || tx("Recipe")} portions={tp(por(p))} steps={steps.length} mins={Math.round((Date.now() - t0) / 60000)} onclose={exit} onagain={() => { served = false; i = 0; }} />{/if}
<div class="cook" role="dialog" aria-modal="true" aria-label={tx("Cook mode")}>
  <header>
    <button class="ib" aria-label={tx("Exit cook mode")} onclick={exit}><Icon name="close" size={20} /></button>
    <div class="ttl"><b>{(r && rt(r)) || tx("Recipe")}</b><small>{tp(por(p))}{awake ? " · " + tx("screen stays on") : ""}</small></div>
    <button class="ib" class:on={showIng} aria-pressed={showIng} aria-label={tx("Ingredients")} onclick={() => (showIng = !showIng)}><Icon name="tool-prep" size={20} /></button>
  </header>
  {#if !d}<p class="wait">{tx("Loading…")}</p>
  {:else if showIng}
    <section class="ing">{#if note}<p class="cnote"><span>{tx("My notes")}</span>{note}</p>{/if}<h2>{tx("Ingredients for")} {por(p)}</h2>
      <ul>{#each ings as x}<li><span>{pn(x.n)}{#if x.comp}<small>{partOf(x.comp, p !== r.N)}</small>{/if}</span><b class="num">{typeof x.q === "number" ? fmtG(x.q * f) + small(x.n, x.q * f) : x.q}</b></li>{/each}</ul>
      <button class="back2" onclick={() => (showIng = false)}>{tx("Back to the steps")}</button></section>
  {:else if !steps.length}<p class="wait">{tx("This recipe has no method yet.")}</p>
  {:else}
    <div class="bar"><i style="width:{((i + 1) / steps.length) * 100}%"></i></div>
    <section class="step" bind:this={box} onpointerdown={down} onpointerup={up} role="presentation">
      <div class="sh"><p class="n">{tx("Step")} {i + 1} {tx("of")} {steps.length}{steps[i].comp ? " · " + partOf(steps[i].comp, p !== r.N) : ""}</p></div>
      {#key i}<p class="tx"><Timed text={steps[i].s} ctx={r ? rt(r) : ""} /></p>
        {@const pcs = piecesIn(d, steps[i].c, steps[i].k, r?.N || 1, p)}{#if steps[i].use.length || pcs.length}<ul class="use" aria-label={tx("Quantities for this step")}>{#each steps[i].use as u}<li><span>{pn(u.full) === u.full ? u.n : pn(u.full).split(/[,(]/)[0].trim()}</span><b class="num">{fmtG(u.q * f)}{small(u.n, u.q * f)}</b></li>{/each}{#each pcs as [q, w] (w)}<li><span>{w}</span><b class="num">{q}</b></li>{/each}</ul>{/if}{/key}
      {#if who.home && !isEs(d)}{@const words = plainWords([steps[i].s])}{#if words.length}<div class="next"><Plain {words} /></div>{/if}{/if}
      {#if i === 0 && note}<p class="next cn"><span>{tx("My notes")}</span>{note}</p>{/if}
      {#if steps[i + 1]}<p class="next"><span>{tx("Next")}</span>{steps[i + 1].s}</p>{/if}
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
  .use li { display: inline-flex; align-items: baseline; gap: 8px; padding: 8px 12px; border-radius: var(--r); background: var(--surface); box-shadow: inset 0 0 0 1px var(--hair); font-size: 15px; }
  .use b { font-size: 16px; color: var(--accent); }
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
  @media (min-width: 900px) { .step, .nav, .ing { max-width: 1000px; } .step .tx { font-size: clamp(34px, 3.4vw, 48px); line-height: 1.25; } .use li { font-size: 18px; } .next { font-size: 18px; } }
  .tx { font-size: clamp(24px, 6.4vw, 34px); line-height: 1.35; font-weight: 600; letter-spacing: -.01em; margin-top: 14px; animation: in .25s var(--ease); }
  .tx :global(button) { font-size: inherit; }
  @keyframes in { from { opacity: 0; transform: translateX(16px); } }
  .next { margin-top: 28px; padding: 14px 16px; border-radius: var(--r-m); background: var(--sunk); color: var(--ink-2); font-size: 15px; line-height: 1.45; }
  .next span { display: block; font-size: 12px; font-weight: 700; color: var(--muted); margin-bottom: 4px; }
  .nav { display: grid; grid-template-columns: 1fr 2fr; gap: 10px; padding: 10px 16px 0; max-width: 760px; width: 100%; margin: 0 auto; }
  .nav button { height: 64px; border: 0; border-radius: var(--r); display: inline-flex; align-items: center; justify-content: center; gap: 8px; font-size: 18px; font-weight: 700; }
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
</style>
