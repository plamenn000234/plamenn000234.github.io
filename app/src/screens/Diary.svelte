<script lang="ts">
  import { undoable } from "../core/undo";
  import { cap, t as tx, tf, lang, dloc, rt } from "../core/i18n.svelte";
  // The cooking diary: what was cooked, on which day, was it good, with the cook's own photo and note. It writes itself when a
  // dish is cooked step by step; "I cooked it today" on a dish adds the rest.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import { ROOT, byId, dishImg, dishPic } from "../core/catalog";
  import { months, type Mark } from "../core/diary";
  import { diary, forget } from "../core/diary.svelte";
  import { loc } from "../core/home";
  import { home } from "../core/weekState.svelte";
  import { dayOf } from "../core/week";
  import { noteOf, notes } from "../core/notes.svelte";
  import { photoGet } from "../core/photos";
  home.load().catch(() => {});
  const WORD: Record<string, string> = { "1": "Cook it again", "0": "Maybe again", "-1": "Not again" };
  /** The dish behind a line: a home dish, a side, or a card of the library. A dish that is gone leaves its line out. */
  function what(k: string) {
    const h = home.d?.r[k], side = h ? null : home.bySlug(k)?.dish, d = h || side; if (d) return { n: loc(d.n, lang.v), href: "#h-" + d.k, img: `${ROOT}img/dish/${d.art}.webp` };
    const r = byId.get(k); return r ? { n: rt(r), href: "#r-" + r.id, img: dishImg(dishPic(r)) } : null;
  }
  const all = $derived(diary.v.filter((e) => home.d && what(e.k))), M = $derived(months(all));
  const different = $derived(new Set(all.map((e) => e.k)).size);
  let mine = $state.raw<Record<string, string>>({});
  $effect(() => { const ks = [...new Set(diary.v.map((e) => e.k))]; Promise.all(ks.map((k) => photoGet("dish:" + k).then((u) => [k, u] as const))).then((x) => { mine = Object.fromEntries(x.filter((y): y is [string, string] => !!y[1])); }); });
  const mon = (k: string) => cap(dayOf(k + "-15", 0).toLocaleDateString(dloc(), { month: "long", year: "numeric" }));
  const day = (d: string) => dayOf(d, 0).toLocaleDateString(dloc(), { weekday: "short", day: "numeric" }).replace(".", "");
  const mark = (m: Mark | undefined) => (m === undefined ? "" : tx(WORD[String(m)]));
  let ed = $state(false);
</script>
<div class="page">
  <div class="mast"><a class="bk" href="#today"><Icon name="back" size={16} />{tx("Home")}</a><h1>{tx("Cooking diary")}</h1>
    {#if all.length}<p class="note">{all.length === 1 ? tx("Cooked 1 time, 1 dish.") : different === 1 ? tf("Cooked {0} times, 1 dish.", all.length) : tf("Cooked {0} times, {1} different dishes.", all.length, different)}</p>{/if}</div>
  {#if !diary.v.length || (home.d && !all.length)}
    <Empty art="diary" title={tx("Nothing cooked yet")}>{tx("Cook a dish step by step, or tap “I cooked it today” on its page. It shows up here with your photo and note.")}<div class="ea"><Button kind="pri" href="#dinners">{tx("All home dishes")}</Button></div></Empty>
  {:else if home.d}{void notes.v}
    <div class="tp"><Button small pressed={ed} onclick={() => (ed = !ed)}>{tx(ed ? "Done" : "Edit")}</Button></div>
    {#each M as m (m.k)}<section><h2>{mon(m.k)}</h2>
      <ul>{#each m.rows as e (e.k + e.d)}{@const w = what(e.k)}{#if w}{@const n = noteOf(e.k)}<li><a href={w.href}><span class="im" class:ph={!!mine[e.k]}><img src={mine[e.k] || w.img} alt="" width="64" height="64" loading="lazy" decoding="async" /></span>
        <span class="t"><small class="num">{day(e.d)}</small><b>{w.n}</b>{#if e.m !== undefined}<small class:good={e.m === 1}>{mark(e.m)}</small>{/if}{#if n}<small class="nt">{n}</small>{/if}</span></a>
        {#if ed}<button aria-label="{tx('Remove from the diary')}: {w.n}, {day(e.d)}" onclick={() => undoable("Removed from the diary", [diary], () => forget(e.k, e.d))}><Icon name="trash" size={18} /></button>{/if}</li>{/if}{/each}</ul></section>{/each}
  {/if}
</div>
<style>
  .ea { display: flex; justify-content: center; margin-top: 14px; } .tp { display: flex; justify-content: flex-end; margin: -8px 0 -30px; position: relative; z-index: 1; }
  section { margin-bottom: 30px; } h2 { font-size: 24px; padding-bottom: 8px; box-shadow: inset 0 -1.5px 0 var(--ink); } ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: center; gap: 10px; box-shadow: inset 0 -1px 0 var(--line); } li a { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 12px 0; color: var(--ink); }
  .im { flex: none; width: 64px; height: 64px; } .im img { display: block; width: 64px; height: 64px; object-fit: contain; filter: var(--dish-f); } .im.ph img { object-fit: cover; border-radius: var(--r-c); filter: none; }
  .t { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; min-width: 0; overflow-wrap: anywhere; } b { font: 600 17px/1.25 var(--f-display); } small { font-size: 14px; line-height: 1.4; color: var(--muted); } .good { color: var(--ok); font-weight: 600; } .nt { color: var(--ink-2); overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; }
  li button { flex: none; width: 48px; height: 48px; display: grid; place-items: center; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); }
  @media (min-width: 900px) { ul { display: grid; grid-template-columns: 1fr 1fr; column-gap: 40px; } }
</style>
