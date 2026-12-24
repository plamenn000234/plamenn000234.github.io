<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // One shopping list for the week, by shop section. What is in the basket moves to the end, so the top is always what is left to find.
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { D } from "../core/catalog";
  import { fmtQU } from "../core/util";
  import { copyText, shareText, haptic } from "../core/ui.svelte";
  import { buyText, frac, leftovers, loc, prodName } from "../core/home";
  import { addOwn, dropOwn, eat, weekDishes, weekShop, wk } from "../core/weekState.svelte";
  import { useUp } from "../core/eat";
  import { plainName } from "../core/week";
  import { por, sideOf } from "../core/weekText";
  import { home } from "../core/weekState.svelte";
  const w = $derived(wk.v);
  const list = $derived.by(() => { void JSON.stringify(w.items); return weekDishes(); });
  const both = $derived.by(() => { void JSON.stringify(w.items); void home.d; return weekShop(); }), shop = $derived(both.lib);
  // home recipes and sides: their own shopping lines (whole cans and onions), in the same shop sections
  const hs = $derived(both.hs);
  const over = $derived(home.d ? leftovers(hs.secs).map((x) => ({ ...x, to: useUp(home.d!, x.e.k, x.left, w.items.map((y) => y.id), eat.v) })) : []);
  interface Buy { k: string; n: string; a: string }
  const secs = $derived(D.sections.map((_, i): Buy[] => [...(hs.secs[i] || []).map((e) => ({ k: "h:" + e.k, n: prodName(e, lang.v), a: buyText(e, lang.v) })), ...(shop.secs[i] || []).map((it) => ({ k: "b:" + it.name, n: it.name, a: fmtQU(it.q, it.unit).join(" ") }))]));
  // added by hand, or run out at home: the last part of the same list
  const own = $derived((w.own || []).map((n): Buy => ({ k: "o:" + n, n, a: "" }))), staples = $derived(hs.home.map((e) => prodName(e, lang.v)).filter((n) => !w.own?.includes(n)));
  let more = $state("");
  function add(e: SubmitEvent) { e.preventDefault(); if (more.trim()) { addOwn(more); more = ""; } }
  const all = $derived([...secs.flat(), ...own]), got = $derived(new Set(w.done)), bought = $derived(all.filter((x) => got.has(x.k)));
  function tick(k: string) { haptic(8); w.done = got.has(k) ? w.done.filter((x) => x !== k) : [...w.done, k]; wk.save(); }
  function text() {
    let t = tx("Shopping list") + " · " + tx("My week") + "\n";
    secs.forEach((x, i) => { const y = x.filter((it) => !got.has(it.k)); if (y.length) t += "\n" + tx(D.sections[i]).toUpperCase() + "\n" + y.map((it) => it.n + " — " + it.a).join("\n") + "\n"; });
    const mine = own.filter((it) => !got.has(it.k)); if (mine.length) t += "\n" + tx("Also buy").toUpperCase() + "\n" + mine.map((it) => it.n).join("\n") + "\n";
    if (staples.length) t += "\n" + tx("Check at home") + ": " + staples.join(", ") + "\n";
    return t + "\n" + list.map(({ r, days }) => "- " + plainName(r)[0] + " (" + por(days.length * w.people) + ")").join("\n");
  }
</script>
{#snippet row(it: Buy)}<li class:got={got.has(it.k)}><button aria-pressed={got.has(it.k)} onclick={() => tick(it.k)}><i class="tk" aria-hidden="true"></i><span>{it.n}</span>{#if it.a}<b class="num">{it.a}</b>{/if}</button>{#if it.k.startsWith("o:")}<button class="rm" aria-label="{tx('Remove from the list')}: {it.n}" onclick={() => dropOwn(it.n)}><Icon name="close" size={18} /></button>{/if}</li>{/snippet}
<section class="ticket paper shop"><div class="th"><div><h2>{tx("Shopping list")}</h2><p class="note" role="status">{all.length - bought.length ? all.length - bought.length + " " + tx("of") + " " + all.length + " " + tx("left to buy") : tx("Everything is in the basket")}</p></div>
  <div class="ta"><Button small icon="copy" onclick={() => copyText(text(), "Order list copied")}>{tx("Copy")}</Button><Button small icon="share" onclick={() => shareText(tx("Shopping list"), text())}>{tx("Share")}</Button></div></div>
  {#each secs as x, i (i)}{@const y = x.filter((it) => !got.has(it.k))}{#if y.length}<h3>{tx(D.sections[i])}</h3><ul>{#each y as it (it.k)}{@render row(it)}{/each}</ul>{/if}{/each}
  <h3>{tx("Also buy")}</h3>{#if own.some((it) => !got.has(it.k))}<ul>{#each own.filter((it) => !got.has(it.k)) as it (it.k)}{@render row(it)}{/each}</ul>{/if}
  <form class="add" onsubmit={add}><input bind:value={more} maxlength="200" enterkeyhint="done" aria-label={tx("Add to the list")} placeholder={tx("Milk, coffee")} /><button type="submit" disabled={!more.trim()}>{tx("Add")}</button></form>
  {#if staples.length}<h3>{tx("Check at home")}</h3><p class="note">{tx("Tap what has run out. It goes on the list.")}</p><div class="hm">{#each staples as n (n)}<button aria-label="{tx('Add to the list')}: {n}" onclick={() => { haptic(8); addOwn([n]); }}>{n}</button>{/each}</div>{/if}
  {#if bought.length}<h3 class="bk">{tx("In the basket")} <small>{bought.length}</small></h3><ul>{#each bought as it (it.k)}{@render row(it)}{/each}</ul>{/if}
  {#each list.filter((x) => x.r.home?.d && !sideOf(home.d, w, x.r.id)) as { r } (r.id)}<p class="note">{tx("To serve with")} {plainName(r)[0]}: {loc(r.home!.d, lang.v)}</p>{/each}
  {#if shop.miss.length}<p class="note">{tx("Not counted (no product data yet):")} {shop.miss.join(", ")}</p>{/if}
</section>
{#if over.length}<section class="lo"><h2>{tx("What is left over")}</h2><p class="note">{tx("Move what is left of a can to a box: two days in the fridge, or freeze it. Herbs freeze well chopped.")}</p>
  <ul>{#each over as { e, left, to } (e.k)}<li><b>{prodName(e, lang.v)}<small>{e.u === "can" ? frac(left) + " " + tx("can") : tx("most of a bunch")}</small></b>{#if to.length}<span>{tx("Goes into")} {#each to as h, i (h.k)}{i ? ", " : ""}<a href="#h-{h.k}">{loc(h.n, lang.v)}</a>{/each}</span>{/if}</li>{/each}</ul></section>{/if}
<style>
  .shop { padding: 18px 20px 20px; max-width: 720px; } .th { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; } .ta { display: flex; gap: 8px; } h2 { font: 800 27px/1.05 var(--f-mark); }
  h3 { font-size: 16px; margin: 20px 0 0; } .bk { margin-top: 30px; } .bk small { font-weight: 500; color: var(--muted); } ul { list-style: none; margin: 6px 0 0; padding: 0; } .hm { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px 0 4px; } .hm button { min-height: 44px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: inherit; font-size: 15px; }
  .add { display: flex; gap: 8px; margin-top: 8px; } .add input { flex: 1; min-width: 0; min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: inherit; font-size: 16px; } .add button { min-height: 48px; padding: 0 18px; border: 0; border-radius: var(--r-c); background: none; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ink) 38%, transparent); color: inherit; font-size: 15px; font-weight: 600; } .add button:disabled { opacity: .5; } p.note { margin-top: 4px; }
  li { display: flex; align-items: center; box-shadow: inset 0 -1px 0 var(--hair); } li button.rm { flex: none; width: 44px; justify-content: center; color: var(--muted); } li button { width: 100%; display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 10px 0; border: 0; background: none; text-align: left; font-size: 16px; color: inherit; } li span { flex: 1; min-width: 0; } li b { font-weight: 600; font-size: 14.5px; text-align: right; white-space: nowrap; }
  .lo { max-width: 720px; margin-top: 28px; } .lo h2 { font: 600 20px var(--f-display); } .lo li { display: block; padding: 12px 0; font-size: 15px; line-height: 1.45; } .lo li b { display: flex; justify-content: space-between; gap: 12px; font-size: 16px; text-align: left; } .lo small { font-size: 14px; font-weight: 400; color: var(--muted); } .lo a { font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
  .tk { flex: none; width: 24px; height: 24px; border-radius: 4px; box-shadow: inset 0 0 0 1.5px var(--muted); } .got .tk { background: var(--ok); box-shadow: none; } .got button { color: var(--muted); } .got span { text-decoration: line-through; }
</style>
