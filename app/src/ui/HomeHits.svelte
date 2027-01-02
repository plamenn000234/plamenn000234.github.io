<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // For someone cooking at home: the plain-word home dishes come before the tech cards, in a search and in "What can I cook?".
  import Icon from "./Icon.svelte";
  import { ROOT, homeHits, pickMatch, type Pick } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { homeTime, loc } from "../core/home";
  import { homeHave, queryWords } from "../core/homeFind";
  import { guests } from "../core/plainSearch";
  import { fits } from "../core/eat";
  import { eat, home } from "../core/weekState.svelte";
  let { q = "", alt = null, picks, note, small = false }: { q?: string; /** the words the library was searched with when nothing had all of them; "" = any dinner */ alt?: string | null; /** what is in the fridge, for "What can I cook?" */ picks?: Pick[]; note?: (h: { hit: number; miss: number }) => string; small?: boolean } = $props();
  home.load().catch(() => {});
  const hits = $derived.by(() => {
    const d = home.d; if (!d) return [];
    const mine = Object.entries(d.r).filter(([, h]) => fits(h, eat.v)); if (picks) return homeHave(mine, picks.map(pickMatch)).map((x) => ({ id: x.id, uses: [note!(x)] }));
    const hits = queryWords(q).length ? homeHits(mine, q, lang.v) : [];
    if (hits.length || alt === null) return hits;
    return alt ? homeHits(mine, alt, lang.v) : d.sets.flatMap((s) => s.r.filter((id) => d.r[id] && fits(d.r[id], eat.v))).map((id) => ({ id, uses: [] }));
  });
  const N = 3, p = $derived(Math.min(60, guests(q).n)); // a home dish goes up to 60 portions
</script>
{#if home.d && hits.length}{@const d = home.d}<section class:small><div class="hd"><h4>{tx("Home dishes")}</h4>{#if !picks && hits.length > N && alt !== ""}<a href="#dinners?q={encodeURIComponent(alt || q)}">{tx("Show all")}</a>{:else}<a href="#dinners">{tx("All home dishes")}</a>{/if}</div>
  {#each hits.slice(0, N) as { id, uses } (id)}{@const h = d.r[id]}<a class="hh" href="#h-{h.k}{p ? `?p=${p}` : ``}"><img src="{ROOT}img/dish/{h.art}.webp" alt="" width="56" height="56" loading="lazy" decoding="async" /><span><b>{loc(h.n, lang.v)}</b><small>{minText(homeTime(h).total)}, {h.nu[3]} kcal, {h.nu[0]} g {tx("protein")}</small>{#if uses.length}<small class="us">{picks ? uses[0] : tx("Uses") + ": " + uses.join(", ")}</small>{/if}</span><Icon name="fwd" size={16} /></a>{/each}</section>{/if}
<style>
  section { margin: 4px 0 18px; } .small { margin: 0; } .hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; } h4 { margin: 0; font: 600 17px var(--f-display); } .small h4 { font-size: 15px; } .hd a { min-height: 44px; display: inline-flex; align-items: center; color: var(--accent); font-size: 14.5px; }
  .hh { display: flex; align-items: center; gap: 14px; padding: 8px 0; box-shadow: inset 0 1px 0 var(--line); color: var(--ink); } .hh:last-child { box-shadow: inset 0 1px 0 var(--line), inset 0 -1px 0 var(--line); } img { flex: none; object-fit: contain; filter: var(--dish-f); }
  span { flex: 1; min-width: 0; display: grid; gap: 2px; } b { font: 600 16px/1.25 var(--f-display); } small { font-size: 13px; line-height: 1.4; color: var(--muted); } .us { color: var(--ink-2); } @media (hover: hover) { .hh:hover b { text-decoration: underline; text-underline-offset: 3px; } }
</style>
