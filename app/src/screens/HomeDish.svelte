<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // A home recipe: a library card in plain words, spoons beside the grams, one step at a time.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Stepper from "../ui/Stepper.svelte";
  import Timed from "../ui/Timed.svelte";
  import Allergen from "../ui/Allergen.svelte";
  import Empty from "../ui/Empty.svelte";
  import BigDish from "../ui/BigDish.svelte";
  import { byId } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { withUS } from "../core/region";
  import { fits, serveFits } from "../core/eat";
  import { haptic, shareText, toast } from "../core/ui.svelte";
  import { notIn } from "../core/weekText";
  import { eat, home, inWeek, setHome, toggleExtra, toggleWeek, wk } from "../core/weekState.svelte";
  import { BASE, fill, homeTime, ingText, loc, sizeNote } from "../core/home";
  import { router } from "../core/router.svelte";
  import { favs, seen, toggleFav } from "../core/kitchen.svelte";
  import DishLog from "../ui/DishLog.svelte";
  import SubSheet from "../ui/SubSheet.svelte";
  import { subsFor } from "../core/subs";
  import { shareDish } from "../core/shareDish";
  import { untrack } from "svelte";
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
  // a side has no library card of its own: it is chosen on the dish it goes with
  const side = $derived(!!hit && !hit.id);
  /** What of this dish the table does not eat: "pork, milk". */
  const no = $derived(h ? notIn(h, eat.v) : "");
  function week() { if (!hit) return; if (h?.c) { toggleExtra(hit.id); toast.show(tx(inWeek(hit.id) ? "Added to my week" : "Removed from my week")); return; } const a = toggleWeek(hit.id); if (a) setHome(hit.id, true); toast.show(tx(a ? "Added to my week" : "Removed from my week")); }
  const main = $derived(h ? h.i.map((x, i) => ({ x, i })) : []);
  // the photo the cook took of it stands in the header instead of the drawing
  const key = $derived(hit ? hit.id || id : "");
  let photo = $state<string | undefined>(undefined), lacks = $state(false);
  $effect(() => { const i = hit?.id; if (i) untrack(() => seen(i)); });
  const subs = $derived(h ? subsFor(h.i.map((x) => [x[5], x[6]]), eat.v, lang.v) : []);
  const back = (e: Event) => { if (history.length > 1) { e.preventDefault(); history.back(); } };
</script>
<div class="page">
  {#if home.d && !h}<Empty art="search" title={tx("This dish is not on the menu")}><a href="#sets">{tx("Ready sets")}</a></Empty>
  {:else if h && T}
  <div class="mast hm"><div class="tl"><a class="bk" href="#sets" onclick={back}><Icon name="back" size={16} />{tx("Back")}</a><button class="fav" aria-label={tx("Share the recipe")} onclick={() => shareText(loc(h.n, lang.v), shareDish(h, p, lang.v))}><Icon name="share" size={20} /></button>{#if card}<button class="fav" aria-pressed={favs.v.includes(card.id)} aria-label={tx("Favourite")} onclick={() => { haptic(8); toast.show(tx(toggleFav(card.id) ? "Added to favourites" : "Removed from favourites")); }}><Icon name="star" size={22} /></button>{/if}</div>
    <span class="pic" class:ph={!!photo}>{#if photo}<img src={photo} alt="" />{:else}<BigDish art={h.art} small={side} />{/if}</span></div>
  <section class="ticket hang hd"><div class="nm"><h1 class:long={loc(h.n, lang.v).length > 22}>{loc(h.n, lang.v)}</h1>
    <p class="note">{minText(T.total)}, {tx("hands-on")} {minText(T.active)}. {h.nu[3]}&nbsp;kcal, {h.nu[0]}&nbsp;g {tx("protein per portion")}.</p></div>
    <div class="bar"><div class="pp"><span>{tx("Portions")}</span><Stepper min={1} max={60} bind:value={p} /></div><div class="do"><Button icon="flame" kind="pri" href="#session-h:{id}?p={p}">{tx("Cook")}</Button>{#if !side}<Button icon={on ? "check" : "plus"} onclick={week}>{tx(on ? "In my week" : "Add to my week")}</Button>{/if}</div></div></section>
  {#if no}<p class="warn" role="note">{tx("You said you do not eat")}: {no}.</p>{/if}
  <div class="body">
    <section><h2>{tx("Ingredients")}</h2>
      <ul class="ing">{#each main as { x, i } (i)}{@const [a, g] = ingText(x, f, lang.v)}<li class:got={got.has("i" + i)}><button aria-pressed={got.has("i" + i)} onclick={() => tick("i" + i)}><span>{loc([x[5], x[6]], lang.v)}{#if x[3].includes("e")}<small>{tx(h.c ? "when you serve it" : "for the evening")}</small>{:else if x[3].includes("d")}<small>{tx("weight after draining")}</small>{/if}</span><span class="am"><b>{a}</b>{#if g}<small>{g}</small>{/if}</span></button></li>{/each}</ul>
      {#if h.l}<p class="note">{loc(h.l, lang.v)}</p>{/if}
      {#if subs.length}<button class="mis" onclick={() => (lacks = true)}><Icon name="instead" size={18} />{tx("Something missing? What to use instead")}</button>{/if}
    </section>
    <section><h2>{tx("Method")}</h2>
      <ol>{#each h.s as s, i (i)}<li class:got={got.has("s" + i)}><button class="n" aria-label="{tx('Step')} {i + 1}" aria-pressed={got.has("s" + i)} onclick={() => tick("s" + i)}>{i + 1}</button><p><Timed text={withUS(fill(loc([s[5], s[6]], lang.v), f, lang.v))} ctx={loc(h.n, lang.v)} /></p></li>{/each}</ol>
      {#if !side && !h.c && sizeNote(f)}<p class="note sz">{tx(sizeNote(f))}</p>{/if}
      {#if h.e}<div class="eve ticket"><h3>{tx(h.c ? "To serve" : "On the evening")}</h3><p><Timed text={withUS(fill(loc(h.e, lang.v), f, lang.v))} ctx={loc(h.n, lang.v)} /></p>{#if h.d && serveFits(h.d[0], eat.v)}<p class="sv">{tx("Serve with")}: {loc(h.d, lang.v)}</p>{/if}
        {#if h.sd && home.d}<p class="sds">{#each h.sd as k (k)}{#if home.d.sd[k] && fits(home.d.sd[k], eat.v)}<a href="#h-{k}?p={p}">{loc(home.d.sd[k].n, lang.v)}</a>{/if}{/each}</p>{/if}</div>{/if}
    </section>
  </div>
  <DishLog id={key} name={loc(h.n, lang.v)} bind:photo />
  <section class="keep">{#if h.c}<h2>{tx("Keeping it")}</h2><p>{tx("It keeps for")} {Math.floor((h.kp || 48) / 24)} {tx("days")}{h.l ? "" : ", " + withUS(tx("in the fridge at 5 °C or colder"))}.{#if h.fz}{" "}{tx("It freezes well: thaw it overnight in the fridge.")}{/if}</p>
    {:else if !side}<h2>{tx("Keeping it")}</h2><p>{withUS(tx("Cool it within 2 hours and pack it in portions. Two days in the fridge at 5 °C or colder."))} {tx(h.fz ? "For later evenings freeze it on the cooking day and thaw it overnight in the fridge." : "We keep this one for the fridge only.")} {withUS(tx("Reheat to 75 °C all through, once."))}</p>{/if}
    <h3>{tx("Allergens")}</h3>{#if h.al.length}<div class="al">{#each h.al as a (a)}<Allergen {a} />{/each}</div>{:else}<p>{tx("None of the 14 allergens is in the ingredients here. Check the labels of what you buy.")}</p>{/if}
    <h3>{tx("One portion")}</h3><dl class="nu">{#each [[h.nu[3] + " kcal", "Energy"], [h.nu[0] + " g", "Protein"], [h.nu[1] + " g", "Fat"], [h.nu[2] + " g", "Carbs"]] as [v, k] (k)}<div><dd>{v}</dd><dt>{tx(k)}</dt></div>{/each}</dl>
    <p class="note">{tx("Allergens and calories come from the listed ingredients. Always check the labels of what you buy.")}</p>
    {#if card}<a class="pro" href="#r-{card.id}?p={p}"><span><b>{tx("The professional card")}</b><small>{tx("Every gram, temperature and storage note for any number of portions")}</small></span><Icon name="fwd" size={16} /></a>{/if}</section>
  {/if}
</div>
{#if lacks}<SubSheet rows={subs} onclose={() => (lacks = false)} />{/if}
<style>
  .sz { margin-top: 12px; }
  /* the dish stands on the steel rail of the pass, its ticket hangs under it */
  .hm { margin-bottom: 30px; padding-bottom: 5px; } .tl { display: flex; align-items: center; gap: 8px; } .tl .bk { margin: 0 auto 0 -4px; }
  .pic { position: relative; z-index: 1; justify-self: center; display: grid; grid-template-rows: 100%; align-items: end; justify-items: center; width: 100%; height: clamp(160px, 26vh, 230px); margin: -6px 0 -12px; }
  .pic.ph img { display: block; height: 100%; width: auto; max-width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--r) var(--r) 0 0; }
  .hd { padding: 34px 18px 16px; margin-bottom: 26px; display: grid; gap: 16px; } .nm { display: grid; gap: 8px; } .hd h1 { font-size: 42px; max-width: 18ch; } .hd h1.long { font-size: 34px; max-width: 24ch; }
  .fav { width: 48px; height: 48px; display: grid; place-items: center; border: 0; border-radius: var(--r-c); background: var(--fr-2); color: var(--fr-ink); } .fav[aria-pressed="true"] :global(svg) { fill: currentColor; }
  @media (min-width: 740px) { .pic { height: clamp(220px, 34vh, 320px); } .hd { padding: 44px 28px 24px; gap: 22px; } .hd h1 { font-size: 54px; } .hd h1.long { font-size: 44px; } }
  @media (min-width: 981px) { .hd { grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 24px; } }
  .mis { display: inline-flex; align-items: center; gap: 8px; min-height: 48px; margin-top: 6px; padding: 0; border: 0; background: none; color: var(--ink); font-size: 15px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; text-align: left; }
  .bar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px 20px; } .do { display: flex; flex-wrap: wrap; gap: 10px; flex: 1 1 auto; justify-content: flex-end; } @media (max-width: 560px) { .bar { display: grid; justify-content: stretch; } .do > :global(*) { flex: 1 1 auto; } } .pp { display: grid; justify-items: start; gap: 5px; font-size: 13px; color: var(--muted); } @media (max-width: 739px) { .pp { display: flex; align-items: center; justify-content: space-between; font-size: 15px; } }
  .body { display: grid; gap: 32px; } @media (min-width: 740px) { .body { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 32px; } } @media (min-width: 981px) { .body { gap: 48px; } }
  @media (max-width: 699px) { :global(html.bigtext) dl.nu { grid-template-columns: repeat(2, auto); justify-content: start; gap: 8px 40px; } }
  .nu { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: 8px 12px; max-width: 420px; margin: 4px 0 14px; } .nu dd { margin: 0; font-size: 18px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; } .nu dt { font-size: 14px; color: var(--muted); }
  h2 { margin-bottom: 8px; } ul, ol { list-style: none; margin: 0; padding: 0; }
  .ing { box-shadow: inset 0 1.5px 0 var(--ink); } .ing li { box-shadow: inset 0 -1px 0 var(--line); } .ing button { width: 100%; display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 11px 0; border: 0; background: none; text-align: left; font-size: 16px; color: inherit; } .ing small { display: block; font-size: 13px; color: var(--muted); }
  .am { text-align: right; flex: none; } .am b { font-weight: 700; white-space: nowrap; }
  .ing .got { color: var(--muted); text-decoration: line-through; }
  ol li { display: flex; gap: 14px; padding: 14px 0; box-shadow: inset 0 -1px 0 var(--line); } ol p { font-size: 17px; line-height: 1.5; padding-top: 7px; } .n { flex: none; width: 40px; height: 44px; margin-left: -6px; border: 0; background: none; color: var(--accent); font: 800 30px/1 var(--f-mark); } ol .got { color: var(--muted); } ol .got .n { color: var(--ok); }
  .eve { margin: 22px 0 14px; padding: 16px 18px 18px; display: grid; gap: 4px; } .eve p { font-size: 16px; } .sv { color: var(--muted); } .sds { display: flex; flex-wrap: wrap; gap: 4px 16px; } .sds a { min-height: 40px; display: inline-flex; align-items: center; color: var(--ink); font-weight: 600; font-size: 15px; text-decoration: underline; text-underline-offset: 3px; }
  .warn { margin: -8px 0 20px; padding: 12px 14px; border-radius: var(--r-c); box-shadow: inset 0 0 0 1.5px var(--warn); color: var(--warn); font-size: 15px; font-weight: 600; }
  .keep { margin-top: 36px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; max-width: 68ch; } .keep h2 { margin: 0; } .keep h3 { margin-top: 10px; } .al { display: flex; flex-wrap: wrap; gap: 6px; }
  .pro { display: flex; align-items: center; gap: 12px; margin-top: 14px; padding: 14px 0; color: var(--ink); box-shadow: inset 0 1.5px 0 var(--ink), inset 0 -1px 0 var(--line); } .pro span { flex: 1; display: grid; } .pro b { font: 600 16px var(--f-display); } .pro small { font-size: 13.5px; color: var(--muted); }
</style>
