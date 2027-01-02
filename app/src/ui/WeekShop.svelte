<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // One shopping list for the week: the recipes' products, your own lines, and what has run out at home. It can be ticked from two phones.
  import Icon from "./Icon.svelte";
  import BuyList, { type Buy } from "./BuyList.svelte";
  import ShareList from "./ShareList.svelte";
  import { D } from "../core/catalog";
  import { copyText, shareText, haptic } from "../core/ui.svelte";
  import { manyStocks, frac, leftovers, loc, prodName } from "../core/home";
  import { undoable } from "../core/undo";
  import { addOwn, dropOwn, eat, home, knownSec, lineKey, neededFor, weekDishes, weekShop, wk } from "../core/weekState.svelte";
  import { listNet, watchList, weekLines } from "../core/slist.svelte";
  import { putOwn } from "../core/aisle";
  import { useUp } from "../core/eat";
  import { plainName } from "../core/week";
  import { por, sideOf } from "../core/weekText";
  const w = $derived(wk.v);
  const list = $derived.by(() => { void JSON.stringify(w.items); return weekDishes(); });
  const both = $derived.by(() => { void JSON.stringify(w.items); void home.d; return weekShop(); });
  // home recipes and sides: their own shopping lines (whole cans and onions), in the same shop sections
  const hs = $derived(both.hs);
  const over = $derived(home.d ? leftovers(hs.secs).map((x) => ({ ...x, to: useUp(home.d!, x.e.k, x.left, w.items.map((y) => y.id), eat.v) })) : []);
  const lines = $derived.by(() => { void JSON.stringify(w.items); void home.d; return weekLines(); });
  // what each product is for, when there is more than one dish
  const why = $derived.by(() => { void JSON.stringify(w.items); void home.d; const m = neededFor(); return new Map(hs.secs.flat().map((e) => [lineKey(e), (m.get(e.k) || []).map((r) => plainName(r)[0]).join(", ")])); });
  const secs = $derived(D.sections.map((_, i): Buy[] => lines.filter((x) => x[1] === i).map(([k, , n, a]) => ({ k, n, a, f: why.get(k) }))));
  // added by hand, or run out at home: the last part of the same list
  const own = $derived((w.own || []).map((n): Buy => ({ k: "o:" + n, n, a: "" }))), staples = $derived(hs.home.map((e) => prodName(e, lang.v)).filter((n) => !w.own?.includes(n)));
  const got = $derived(new Set(w.done));
  let sheet = $state(false);
  $effect(() => (w.sh?.id ? watchList("week") : undefined));
  function tick(k: string) { haptic(8); w.done = got.has(k) ? w.done.filter((x) => x !== k) : [...w.done, k]; wk.save(); }
  function text() {
    let t = tx("Shopping list") + " · " + tx("My week") + "\n";
    const put = putOwn(secs, own, knownSec);
    put.secs.forEach((x, i) => { const y = x.filter((it) => !got.has(it.k)); if (y.length) t += "\n" + tx(D.sections[i]).toUpperCase() + "\n" + y.map((it) => it.n + (it.a && " — " + it.a)).join("\n") + "\n"; });
    const mine = put.rest.filter((it) => !got.has(it.k)); if (mine.length) t += "\n" + tx("Also buy").toUpperCase() + "\n" + mine.map((it) => it.n).join("\n") + "\n";
    if (staples.length) t += "\n" + tx("Check at home") + ": " + staples.join(", ") + "\n";
    return t + "\n" + list.map(({ r, days }) => "- " + plainName(r)[0] + " (" + por(days.length * w.people) + ")").join("\n");
  }
</script>
{#snippet head()}<div class="ta"><button aria-label={tx("Copy")} onclick={() => copyText(text(), "Order list copied")}><Icon name="copy" size={20} /></button><button aria-label={tx("Share")} onclick={() => shareText(tx("Shopping list"), text())}><Icon name="share" size={20} /></button></div>
  <button class="two" onclick={() => (sheet = true)}><b>{tx(w.sh ? "Shared list" : "Shop together")}</b><span>{tx(!w.sh ? "Send a link and tick the list from two phones" : listNet.s === "off" ? "No connection. Your ticks are kept and sent later" : "Ticks from the other phone appear here")}</span><Icon name="fwd" size={18} /></button>{/snippet}
{#snippet pantry()}{#if manyStocks(hs.secs)}<p class="note" style:margin-top="12px">{tx("There is more than one kind of stock here. Vegetable stock alone is enough for all the dishes.")}</p>{/if}{#if staples.length}<h3>{tx("Check at home")}</h3><p class="note">{tx("Tap what has run out. It goes on the list.")}</p><div class="hm">{#each staples as n (n)}<button aria-label="{tx('Add to the list')}: {n}" onclick={() => { haptic(8); addOwn([n]); }}>{n}</button>{/each}</div>{/if}
  {#each list.filter((x) => x.r.home?.d && !sideOf(home.d, w, x.r.id)) as { r } (r.id)}<p class="note">{tx("To serve with")} {plainName(r)[0]}: {loc(r.home!.d, lang.v)}</p>{/each}
  {#if both.miss.length}<p class="note">{tx("Not counted (no product data yet):")} {both.miss.join(", ")}</p>{/if}{/snippet}
<BuyList {secs} {own} {got} {head} home={pantry} known={knownSec} ontick={tick} onadd={addOwn} ondrop={(n) => undoable("Removed", [wk], () => dropOwn(n))} />
{#if sheet}<ShareList onclose={() => (sheet = false)} />{/if}
{#if over.length}<section class="lo"><h2>{tx("What is left over")}</h2><p class="note">{tx("Move what is left of a can to a box: two days in the fridge, or freeze it. Herbs freeze well chopped.")}</p>
  <ul>{#each over as { e, left, to } (e.k)}<li><b>{prodName(e, lang.v)}<small>{e.u === "can" ? frac(left) + " " + tx("can") : tx("most of a bunch")}</small></b>{#if to.length}<span>{tx("Goes into")} {#each to as h, i (h.k)}{i ? ", " : ""}<a href="#h-{h.k}">{loc(h.n, lang.v)}</a>{/each}</span>{/if}</li>{/each}</ul></section>{/if}
<style>
  .ta { display: flex; margin: -4px -10px 0 0; } .ta button { width: 46px; height: 46px; display: grid; place-items: center; border: 0; background: none; color: inherit; border-radius: var(--r-c); } .two { flex: 1 0 100%; display: grid; gap: 1px; min-height: 52px; padding: 10px 28px 10px 0; border: 0; box-shadow: inset 0 -1px 0 var(--hair); background: none; order: 2; margin-top: -6px; color: inherit; text-align: left; position: relative; } .two :global(svg) { position: absolute; right: 2px; top: calc(50% - 9px); color: var(--muted); } .two b { font-size: 15.5px; font-weight: 600; } .two span { font-size: 14px; color: var(--muted); }
  .hm { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px 0 4px; } .hm button { min-height: 44px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: inherit; font-size: 15px; }
  .lo { max-width: 720px; margin-top: 28px; } .lo h2 { font: 600 20px var(--f-display); } .lo ul { list-style: none; margin: 6px 0 0; padding: 0; } .lo li { padding: 12px 0; font-size: 15px; line-height: 1.45; box-shadow: inset 0 -1px 0 var(--hair); } .lo li b { display: flex; justify-content: space-between; gap: 12px; font-weight: 600; font-size: 16px; } .lo small { font-size: 14px; font-weight: 400; color: var(--muted); } .lo a { font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
</style>
