<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // A home recipe: a library card in plain words, spoons beside the grams, one step at a time.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Stepper from "../ui/Stepper.svelte";
  import Timed from "../ui/Timed.svelte";
  import Allergen from "../ui/Allergen.svelte";
  import Empty from "../ui/Empty.svelte";
  import { ROOT, byId } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { fmtG } from "../core/util";
  import { haptic, toast } from "../core/ui.svelte";
  import { home, inWeek, setHome, toggleWeek, wk } from "../core/weekState.svelte";
  import { BASE, fill, homeTime, ingAmount, loc } from "../core/home";
  import { router } from "../core/router.svelte";
  let { id }: { id: string } = $props();
  home.load().catch(() => {});
  const hit = $derived.by(() => { void home.d; return home.bySlug(id); });
  const h = $derived(hit?.dish), card = $derived(hit ? byId.get(hit.id) : undefined);
  const q0 = Math.round(Number(router.route.q.get("p")));
  let p = $state(q0 >= 1 && q0 <= 60 ? q0 : BASE);
  const f = $derived(p / BASE), T = $derived(h ? homeTime(h) : null);
  const on = $derived.by(() => { void wk.v.items.length; return !!hit && inWeek(hit.id); });
  let got = $state(new Set<string>());
  const tick = (k: string) => { haptic(8); const n = new Set(got); if (n.has(k)) n.delete(k); else n.add(k); got = n; };
  function week() { if (!hit) return; const a = toggleWeek(hit.id); if (a) setHome(hit.id, true); toast.show(tx(a ? "Added to my week" : "Removed from my week")); }
  const main = $derived(h ? h.i.map((x, i) => ({ x, i })) : []);
  const back = (e: Event) => { if (history.length > 1) { e.preventDefault(); history.back(); } };
</script>
<div class="page">
  {#if home.d && !h}<Empty art="search" title={tx("This dish is not on the menu")}><a href="#sets">{tx("Ready sets")}</a></Empty>
  {:else if h && T}
  <div class="mast hm"><a class="bk" href="#sets" onclick={back}><Icon name="back" size={16} />{tx("Back")}</a>
    <h1>{loc(h.n, lang.v)}</h1>
    <p class="note">{minText(T.total)}, {tx("hands-on")} {minText(T.active)}. {h.nu[3]} kcal, {h.nu[0]} g {tx("protein per portion")}.</p>
    <span class="pic"><img src="{ROOT}img/dish/{h.art}.webp" alt="" width="150" height="150" /></span></div>
  <div class="bar"><div class="pp"><span>{tx("Portions")}</span><Stepper min={1} max={60} bind:value={p} /></div><Button icon={on ? "check" : "plus"} kind={on ? "line" : "pri"} onclick={week}>{tx(on ? "In my week" : "Add to my week")}</Button></div>
  <div class="body">
    <section><h2>{tx("Ingredients")}</h2>
      <ul class="ing">{#each main as { x, i } (i)}{@const [a, g] = ingAmount(x, f, lang.v)}<li class:got={got.has("i" + i)}><button aria-pressed={got.has("i" + i)} onclick={() => tick("i" + i)}><span>{lang.v === "es" ? x[6] : x[5]}{#if x[3].includes("e")}<small>{tx("for the evening")}</small>{:else if x[3].includes("d")}<small>{tx("weight after draining")}</small>{/if}</span><span class="am"><b>{a || fmtG(g)}</b>{#if a && g}<small>{fmtG(g)}</small>{/if}</span></button></li>{/each}</ul>
      {#if h.l}<p class="note">{loc(h.l, lang.v)}</p>{/if}
    </section>
    <section><h2>{tx("Method")}</h2>
      <ol>{#each h.s as s, i (i)}<li class:got={got.has("s" + i)}><button class="n" aria-label="{tx('Step')} {i + 1}" aria-pressed={got.has("s" + i)} onclick={() => tick("s" + i)}>{i + 1}</button><p><Timed text={fill(lang.v === "es" ? s[6] : s[5], f, lang.v)} ctx={loc(h.n, lang.v)} /></p></li>{/each}</ol>
      <div class="eve ticket"><h3>{tx("On the evening")}</h3><p><Timed text={fill(loc(h.e, lang.v), f, lang.v)} ctx={loc(h.n, lang.v)} /></p>{#if h.d}<p class="sv">{tx("Serve with")}: {loc(h.d, lang.v)}</p>{/if}</div>
    </section>
  </div>
  <section class="keep"><h2>{tx("Keeping it")}</h2><p>{tx("Cool it within 2 hours and pack it in portions. Two days in the fridge at 5 °C or colder.")} {tx(h.fz ? "For later evenings freeze it on the cooking day and thaw it overnight in the fridge." : "This one does not freeze well.")} {tx("Reheat to 75 °C all through, once.")}</p>
    <h3>{tx("Allergens")}</h3>{#if h.al.length}<div class="al">{#each h.al as a (a)}<Allergen {a} />{/each}</div>{:else}<p>{tx("No allergens from the list of 14.")}</p>{/if}
    <p class="note">{tx("Allergens and calories come from the listed ingredients. Always check the labels of what you buy.")}</p>
    {#if card}<a class="pro" href="#r-{card.id}?p={p}"><span><b>{tx("The professional card")}</b><small>{tx("Every gram, temperature and storage note for any number of portions")}</small></span><Icon name="fwd" size={16} /></a>{/if}</section>
  {/if}
</div>
<style>
  .hm { grid-template-columns: minmax(0, 1fr) auto; } .hm > * { grid-column: 1 / -1; } .hm h1 { grid-column: 1; max-width: 12ch; } .hm .note { grid-column: 1; }
  .pic { grid-row: 2 / span 2; grid-column: 2 !important; align-self: end; margin: 0 -10px -6px 0; } .pic img { display: block; width: 116px; height: 116px; object-fit: contain; filter: invert(.88) hue-rotate(180deg) saturate(.55); }
  @media (max-width: 360px) { .pic img { width: 92px; height: 92px; } }
  .bar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 24px; } .pp { display: grid; gap: 5px; font-size: 13px; color: var(--muted); }
  .body { display: grid; gap: 32px; } @media (min-width: 860px) { .body { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 48px; } }
  h2 { margin-bottom: 8px; } ul, ol { list-style: none; margin: 0; padding: 0; }
  .ing { box-shadow: inset 0 1.5px 0 var(--ink); } .ing li { box-shadow: inset 0 -1px 0 var(--line); } .ing button { width: 100%; display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 11px 0; border: 0; background: none; text-align: left; font-size: 16px; color: inherit; } .ing small { display: block; font-size: 13px; color: var(--muted); }
  .am { text-align: right; flex: none; } .am b { font-weight: 700; white-space: nowrap; }
  .ing .got { color: var(--muted); text-decoration: line-through; }
  ol li { display: flex; gap: 14px; padding: 14px 0; box-shadow: inset 0 -1px 0 var(--line); } ol p { font-size: 17px; line-height: 1.5; padding-top: 7px; } .n { flex: none; width: 40px; height: 44px; margin-left: -6px; border: 0; background: none; color: var(--accent); font: 800 30px/1 var(--f-mark); } ol .got { color: var(--muted); } ol .got .n { color: var(--ok); }
  .eve { margin: 22px 0 14px; padding: 16px 18px 18px; display: grid; gap: 4px; } .eve p { font-size: 16px; } .sv { color: var(--muted); }
  .keep { margin-top: 36px; display: grid; gap: 8px; max-width: 68ch; } .keep h2 { margin: 0; } .keep h3 { margin-top: 10px; } .al { display: flex; flex-wrap: wrap; gap: 6px; }
  .pro { display: flex; align-items: center; gap: 12px; margin-top: 14px; padding: 14px 0; color: var(--ink); box-shadow: inset 0 1.5px 0 var(--ink), inset 0 -1px 0 var(--line); } .pro span { flex: 1; display: grid; } .pro b { font: 600 16px var(--f-display); } .pro small { font-size: 13.5px; color: var(--muted); }
</style>
