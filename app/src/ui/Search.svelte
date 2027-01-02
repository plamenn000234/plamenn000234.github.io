<script lang="ts">
  import { t as tx, lang, rt } from "../core/i18n.svelte";
  // One search for everything: tools, recipes, lessons, glossary.
  import Icon from "./Icon.svelte";
  import RecipeRow from "./RecipeRow.svelte";
  import HomeHits from "./HomeHits.svelte";
  import { who } from "../core/who.svelte";
  import { TOOLS } from "../tools/registry.svelte";
  import { byId, dishPic, search } from "../core/catalog";
  import { looseNote } from "../core/plainSearch";
  import Dish from "./Dish.svelte";
  import { lessonArt } from "../core/cardArt";
  import { untrack } from "svelte";
  import { finds } from "../core/finds.svelte";
  import { recent } from "../core/kitchen.svelte";
  import { home } from "../core/weekState.svelte";
  import { loc } from "../core/home";
  import { LD, loadLearn } from "../core/learn";
  import { fold } from "../core/util";
  import { router } from "../core/router.svelte";
  import { PLACES, places } from "../core/places";
  import { Typed } from "../core/typed.svelte";
  import { backClose } from "../core/backstack";
  let { open = $bindable() }: { open: boolean } = $props();
  const find = new Typed(), q = $derived(find.q);
  let el: HTMLInputElement | undefined = $state();
  let learnReady = $state(LD.ready);
  $effect(() => { if (open) { setTimeout(() => el?.focus(), 30); if (who.home) home.load().catch(() => {}); if (!LD.ready) loadLearn().then(() => (learnReady = true)).catch(() => {}); } });
  const ways = PLACES.filter((p) => ["#recipes-have", "#import", "#new"].includes(p.href)); // nothing found: three ways on
  const toks = $derived(fold(q).split(/\s+/).filter((t) => t.length > 1));
  const tools = $derived(toks.length ? TOOLS.filter((t) => toks.every((k) => fold(t.name + " " + t.desc + " " + t.kw + " " + t.group).includes(k))) : TOOLS.filter((t) => !t.hide?.()).slice(0, 4));
  const spots = $derived(toks.length ? places(q, who.home) : []);
  const res = $derived.by(() => { const r = toks.length ? search({ q, coll: -1, diet: 0, free: new Set(), low: false, sort: "rel", home: who.home }) : { list: [], q: null, n: 0 }; return r.q && (spots.length || tools.length) ? { ...r, list: [], q: null } : r; }), recipes = $derived(res.list.slice(0, 8));
  const lessons = $derived.by(() => { learnReady; if (!toks.length || !LD.ready) return []; const out: { id: string; t: string; m: string }[] = [];
    for (const m of LD.mods) for (const l of m.L) if (toks.every((k) => fold(l.t + " " + l.k + " " + m.t).includes(k))) out.push({ id: l.id, t: l.t, m: m.t });
    return out.slice(0, 5); });
  const gloss = $derived.by(() => { learnReady; if (!toks.length || !LD.ready) return []; return LD.gloss.flatMap(([, rows]) => rows).filter((r) => toks.every((k) => r.some((c) => fold(c).includes(k)))).slice(0, 4); });
  // nothing typed yet: the last searches and the last dishes, one tap away
  const last = $derived(open && !toks.length ? recent.v.map((id) => byId.get(id)).filter((r) => !!r).slice(0, 4).map((r) => ({ r, h: who.home ? home.d?.r[r.id] : undefined })) : []);
  const again = (s: string) => { find.text = s; find.now(); el?.focus(); };
  function close() { if (open && toks.length && (recipes.length || tools.length || lessons.length || spots.length)) finds.add(find.text); open = false; find.clear(); }
  $effect(() => { router.hash; untrack(close); });
  $effect(() => { if (open) return backClose(close); });
</script>
{#if open}
  <div class="scrim" onclick={close} role="presentation"></div>
  <div class="panel" role="dialog" aria-label={tx("Search")}>
    <div class="bar"><Icon name="search" size={18} /><input bind:this={el} bind:value={find.text} oninput={find.type} onchange={find.now} type="search" placeholder={tx("Salt, brine, risotto, braise…")} autocomplete="off" onkeydown={(e) => e.key === "Escape" && close()} /><button onclick={close} aria-label={tx("Close search")}><Icon name="close" /></button></div>
    <div class="res">
      {#if !toks.length && finds.v.length}<div class="hd"><h4 class="eyebrow">{tx("Recent searches")}</h4><button onclick={() => finds.clear()}>{tx("Clear")}</button></div>
        <div class="ch">{#each finds.v as s (s)}<button onclick={() => again(s)}>{s}</button>{/each}</div>{/if}
      {#if last.length}<h4 class="eyebrow">{tx("Recently opened")}</h4><div class="tl">{#each last as { r, h } (r.id)}<a href={h ? "#h-" + h.k : "#r-" + r.id}><Dish kind={dishPic(r)} art={h?.art || ""} size={32} /><span><b>{h ? loc(h.n, lang.v) : rt(r)}</b></span></a>{/each}</div>{/if}
      {#if spots.length}<h4 class="eyebrow">{tx("In the app")}</h4><div class="tl">{#each spots as s (s.href)}<a href={s.href}><Icon name={s.icon} size={22} /><span><b>{tx(s.name)}</b><small>{tx(s.desc)}</small></span></a>{/each}</div>{/if}
      {#if who.home && toks.length}<HomeHits {q} alt={res.q} small />{/if}
      {#if tools.length}<h4 class="eyebrow">{tx("Tools")}</h4><div class="tl">{#each tools as t}<a href="#tool-{t.id}"><Icon name={t.icon} size={22} /><span><b>{tx(t.name)}</b><small>{tx(t.desc)}</small></span></a>{/each}</div>{/if}
      {#if recipes.length}<h4 class="eyebrow">{tx("Recipes")}</h4>{#if res.q}<p class="note say">{tx(looseNote(q))} “{res.q}”.</p>{/if}<div class="rl">{#each recipes as r (r.id)}<RecipeRow {r} p={res.n} />{/each}</div><a class="more" href="#recipes?q={encodeURIComponent(q)}" onclick={(e) => { e.preventDefault(); const h = e.currentTarget.hash; close(); router.ask(h); }}>{tx("All recipes for “")}{q}”</a>{/if}
      {#if lessons.length}<h4 class="eyebrow">{tx("Lessons")}</h4><div class="tl">{#each lessons as l}<a href="#l-{l.id}"><Dish kind="" art={lessonArt(l.id)} size={40} /><span><b>{l.t}</b><small>{l.m}</small></span></a>{/each}</div>{/if}
      {#if gloss.length}<h4 class="eyebrow">{tx("Glossary")}</h4><div class="gl">{#each gloss as g}<div><b>{g[0]}</b><span>{g[1]}</span><span>{g[2]}</span></div>{/each}</div>{/if}
      {#if toks.length && !spots.length && !tools.length && !recipes.length && !lessons.length && !gloss.length}<p class="note" style="padding:20px 4px 6px">{tx("Nothing on the pass for “")}{q}{tx("”. Try another word.")}</p>
        <div class="tl">{#each ways as s (s.href)}<a href={s.href}><Icon name={s.icon} size={22} /><span><b>{tx(s.name)}</b><small>{tx(s.desc)}</small></span></a>{/each}</div>{/if}
    </div>
  </div>
{/if}
<style>
  .scrim { position: fixed; inset: 0; z-index: 40; background: rgba(20, 18, 15, .4); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); animation: f .2s; }
  .panel { position: fixed; z-index: 41; top: calc(var(--sat) + 8px); left: 8px; right: 8px; max-width: 680px; margin: 0 auto; max-height: calc(100vh - var(--sat) - 16px); max-height: calc(100dvh - var(--sat) - 16px); display: flex; flex-direction: column;
    background: var(--bg); border-radius: var(--r); box-shadow: var(--sh-3); overflow: hidden; animation: d .25s var(--ease); }
  .bar { display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 14px; border-bottom: 1px solid var(--line-2); }
  input { flex: 1; min-width: 0; border: 0; background: transparent; font-size: 17px; padding: 8px 0; outline: none; }
  .bar button { width: 40px; height: 40px; border: 0; background: transparent; display: grid; place-items: center; }
  /* a column of blocks, each at its full height: in a height-limited grid the recipe list (overflow: hidden) shrank to
     nothing on short screens (keyboard open), so there was nothing to scroll (Plamen 15.12) */
  .res { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 6px 14px 16px; display: flex; flex-direction: column; gap: 8px; }
  .res > * { flex: none; }
  h4 { margin-top: 10px; font-family: var(--f-body); }
  .tl { display: grid; gap: 2px; }
  .tl a { display: flex; align-items: center; gap: 12px; padding: 9px 6px; border-radius: 3px; color: var(--ink); }
  .tl a:hover { background: var(--sunk); }
  .tl span { display: grid; } .tl b { font: 600 15px var(--f-display); } .tl small { font-size: 12.5px; color: var(--muted); }
  .rl { display: grid; background: var(--surface); border-radius: var(--r-m); overflow: hidden; box-shadow: var(--sh-1); }
  .rl > :global(* + *) { box-shadow: inset 0 1px 0 var(--hair); }
  .hd { display: flex; align-items: center; justify-content: space-between; } .hd h4 { margin: 0; } .hd button { border: 0; background: none; min-height: 44px; padding: 0 4px; color: var(--ink-2); font-size: 13.5px; text-decoration: underline; text-underline-offset: 3px; }
  .ch { display: flex; flex-wrap: wrap; gap: 8px; } .ch button { min-height: 44px; padding: 0 16px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 15px; font-weight: 500; }
  .say { margin: 0; font-size: 13.5px; } .more { font-size: 13.5px; padding: 4px 2px; }
  .gl div { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; font-size: 13.5px; padding: 7px 2px; border-bottom: 1px solid var(--line-2); }
  @keyframes f { from { opacity: 0; } } @keyframes d { from { opacity: 0; transform: translateY(-8px); } }
</style>
