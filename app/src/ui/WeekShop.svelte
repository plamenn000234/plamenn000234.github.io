<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // One shopping list for the week, by shop section. What is in the basket moves to the end, so the top is always what is left to find.
  import Button from "./Button.svelte";
  import { D } from "../core/catalog";
  import { tally } from "../core/kitchen.svelte";
  import { fmtQU } from "../core/util";
  import { copyText, shareText, haptic } from "../core/ui.svelte";
  import { buyText, frac, leftovers, loc, shopping } from "../core/home";
  import { eat, homeParts, weekDishes, wk } from "../core/weekState.svelte";
  import { useUp } from "../core/eat";
  import { plainName } from "../core/week";
  import { por, sideOf } from "../core/weekText";
  import { home } from "../core/weekState.svelte";
  const w = $derived(wk.v);
  const list = $derived.by(() => { void JSON.stringify(w.items); return weekDishes(); });
  const shop = $derived(tally(list.filter((x) => !x.r.home).map(({ r, days }) => ({ r, p: days.length * w.people }))));
  // home recipes and sides: their own shopping lines (whole cans and onions), in the same shop sections
  const hs = $derived.by(() => { void JSON.stringify(w.items); return shopping(homeParts()); });
  const over = $derived(home.d ? leftovers(hs.secs).map((x) => ({ ...x, to: useUp(home.d!, x.e.k, x.left, w.items.map((y) => y.id), eat.v) })) : []);
  interface Buy { k: string; n: string; a: string }
  const secs = $derived(D.sections.map((_, i): Buy[] => [...(hs.secs[i] || []).map((e) => ({ k: "h:" + e.k, n: lang.v === "es" ? e.es : e.en, a: buyText(e, lang.v) })), ...(shop.secs[i] || []).map((it) => ({ k: "b:" + it.name, n: it.name, a: fmtQU(it.q, it.unit).join(" ") }))]));
  const all = $derived(secs.flat()), got = $derived(new Set(w.done)), bought = $derived(all.filter((x) => got.has(x.k)));
  function tick(k: string) { haptic(8); w.done = got.has(k) ? w.done.filter((x) => x !== k) : [...w.done, k]; wk.save(); }
  function text() {
    let t = tx("Shopping list") + " · " + tx("My week") + "\n";
    secs.forEach((x, i) => { const y = x.filter((it) => !got.has(it.k)); if (y.length) t += "\n" + tx(D.sections[i]).toUpperCase() + "\n" + y.map((it) => it.n + " — " + it.a).join("\n") + "\n"; });
    if (hs.home.length) t += "\n" + tx("Check at home") + ": " + hs.home.map((e) => (lang.v === "es" ? e.es : e.en)).join(", ") + "\n";
    return t + "\n" + list.map(({ r, days }) => "- " + plainName(r)[0] + " (" + por(days.length * w.people) + ")").join("\n");
  }
</script>
{#snippet row(it: Buy)}<li class:got={got.has(it.k)}><button aria-pressed={got.has(it.k)} onclick={() => tick(it.k)}><i class="tk" aria-hidden="true"></i><span>{it.n}</span><b class="num">{it.a}</b></button></li>{/snippet}
<section class="ticket paper shop"><div class="th"><div><h2>{tx("Shopping list")}</h2><p class="note" role="status">{all.length - bought.length ? all.length - bought.length + " " + tx("of") + " " + all.length + " " + tx("left to buy") : tx("Everything is in the basket")}</p></div>
  <div class="ta"><Button small icon="copy" onclick={() => copyText(text(), "Order list copied")}>{tx("Copy")}</Button><Button small icon="share" onclick={() => shareText(tx("Shopping list"), text())}>{tx("Share")}</Button></div></div>
  {#each secs as x, i (i)}{@const y = x.filter((it) => !got.has(it.k))}{#if y.length}<h3>{tx(D.sections[i])}</h3><ul>{#each y as it (it.k)}{@render row(it)}{/each}</ul>{/if}{/each}
  {#if hs.home.length}<h3>{tx("Check at home")}</h3><p class="hm">{hs.home.map((e) => (lang.v === "es" ? e.es : e.en)).join(", ")}</p>{/if}
  {#if bought.length}<h3 class="bk">{tx("In the basket")} <small>{bought.length}</small></h3><ul>{#each bought as it (it.k)}{@render row(it)}{/each}</ul>{/if}
  {#each list.filter((x) => x.r.home?.d && !sideOf(home.d, w, x.r.id)) as { r } (r.id)}<p class="note">{tx("To serve with")} {plainName(r)[0]}: {loc(r.home!.d, lang.v)}</p>{/each}
  {#if shop.miss.length}<p class="note">{tx("Not counted (no product data yet):")} {shop.miss.join(", ")}</p>{/if}
</section>
{#if over.length}<section class="lo"><h2>{tx("What is left over")}</h2><p class="note">{tx("Move what is left of a can to a box: two days in the fridge, or freeze it. Herbs freeze well chopped.")}</p>
  <ul>{#each over as { e, left, to } (e.k)}<li><b>{lang.v === "es" ? e.es : e.en}<small>{e.u === "can" ? frac(left) + " " + tx("can") : tx("most of a bunch")}</small></b>{#if to.length}<span>{tx("Goes into")} {#each to as h, i (h.k)}{i ? ", " : ""}<a href="#h-{h.k}">{loc(h.n, lang.v)}</a>{/each}</span>{/if}</li>{/each}</ul></section>{/if}
<style>
  .shop { padding: 18px 20px 20px; max-width: 720px; } .th { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; } .ta { display: flex; gap: 8px; } h2 { font: 800 27px/1.05 var(--f-mark); }
  h3 { font-size: 16px; margin: 20px 0 0; } .bk { margin-top: 30px; } .bk small { font-weight: 500; color: var(--muted); } ul { list-style: none; margin: 6px 0 0; padding: 0; } .hm { font-size: 15px; padding: 8px 0; } p.note { margin-top: 4px; }
  li { box-shadow: inset 0 -1px 0 var(--hair); } li button { width: 100%; display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 10px 0; border: 0; background: none; text-align: left; font-size: 16px; color: inherit; } li span { flex: 1; min-width: 0; } li b { font-weight: 600; font-size: 14.5px; text-align: right; white-space: nowrap; }
  .lo { max-width: 720px; margin-top: 28px; } .lo h2 { font: 600 20px var(--f-display); } .lo li { padding: 12px 0; font-size: 15px; line-height: 1.45; } .lo li b { display: flex; justify-content: space-between; gap: 12px; font-size: 16px; text-align: left; } .lo small { font-size: 14px; font-weight: 400; color: var(--muted); } .lo a { font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
  .tk { flex: none; width: 24px; height: 24px; border-radius: 4px; box-shadow: inset 0 0 0 1.5px var(--muted); } .got .tk { background: var(--ok); box-shadow: none; } .got button { color: var(--muted); } .got span { text-decoration: line-through; }
</style>
