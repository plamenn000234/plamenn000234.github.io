<script lang="ts">
  import { t as tx, lang, dloc } from "../core/i18n.svelte";
  // One ready set: its three dishes drawn large, what they are, how long the cooking takes.
  import { ROOT } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { loc, session, type HomeData, type HomeSet } from "../core/home";
  import { fitSet } from "../core/eat";
  import { weeks, table } from "../core/weekState.svelte";
  import { dayOf } from "../core/week";
  let { s, d }: { s: HomeSet; d: HomeData } = $props();
  const fit = $derived(fitSet(d, s, table()));
  const dishes = $derived(fit.r.map((id) => d.r[id]));
  const was = $derived(weeks.v.find((x) => x.set === s.id)?.start);
  const S = $derived(session(dishes));
</script>
<a class="sc" href="#set-{s.id}">
  <span class="im" aria-hidden="true">{#each dishes as x (x.k)}<img src="{ROOT}img/dish/{x.art}.webp" alt="" width="112" height="112" loading="lazy" decoding="async" />{/each}</span>
  <b>{loc(s.n, lang.v)}</b>
  <span class="ds">{dishes.map((x) => loc(x.n, lang.v)).join(", ")}</span>
  <small><span class="nobr">{minText(S.total)}</span>, {tx("hands-on")} <span class="nobr">{minText(S.hands)}</span></small>
  {#if was}<small class="wa">{tx("Cooked on")} {dayOf(was, 0).toLocaleDateString(dloc(), { day: "numeric", month: "long" })}</small>{/if}
  {#if fit.out.length}<small class="ch">{tx("Changed for you")}: {fit.out.map(([, b]) => loc(d.r[b].n, lang.v)).join(", ")}</small>{/if}
</a>
<style>
  .sc { display: grid; gap: 4px; align-content: start; padding: 14px 16px 16px; border-radius: var(--r); background: var(--raised); box-shadow: var(--sh-1); color: var(--ink); }
  .im { display: flex; justify-content: space-between; max-width: 340px; margin: 0 -4px 8px; } .im img { width: 33%; max-width: 112px; height: auto; aspect-ratio: 1; object-fit: contain; filter: var(--dish-f); }
  b { font: 800 27px/1 var(--f-mark); letter-spacing: -.01em; } .ds { font-size: 14.5px; line-height: 1.4; color: var(--ink-2); } small { margin-top: 4px; font-size: 13px; color: var(--muted); } .wa { margin-top: 0; } .ch { margin-top: 0; color: var(--ok); }
  @media (hover: hover) { .sc:hover { box-shadow: var(--sh-2); } } .sc:active { transform: scale(.985); }
</style>
