<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // Another dish for the same evenings: the ones that use the same shopping come first.
  import PickSheet from "./PickSheet.svelte";
  import { loc, prodKey, type HomeData, type HomeDish } from "../core/home";
  import { options, shared } from "../core/eat";
  import { loved, recentIds, table } from "../core/weekState.svelte";
  import { favs } from "../core/kitchen.svelte";
  let { d, was, others, days, onpick, onclose }: { d: HomeData; was: string; others: string[]; days: number[]; onpick: (id: string) => void; onclose: () => void } = $props();
  /** "Same shopping: onion, carrot" in the words of the list. */
  function same(h: HomeDish) {
    const k = new Set(shared(h, others.map((x) => d.r[x]).filter(Boolean))), out: string[] = [];
    for (const x of h.i) { const key = prodKey(x[5]); if (k.delete(key)) out.push(loc([x[5], x[6]], lang.v).replace(/[,(].*$/, "").trim().toLowerCase()); }
    return out.length ? tx("Same shopping") + ": " + out.slice(0, 4).join(", ") : "";
  }
  const rows = $derived(options(d, others, days, table(), was, recentIds(), loved()).map((id) => ({ id, h: d.r[id], good: [favs.v.includes(id) ? tx("One of your favourites") : loved().includes(id) ? tx("Worth cooking again") : "", same(d.r[id])].filter(Boolean).join(". ") })));
</script>
<PickSheet title={tx("Choose another dish")} note={d.r[was] ? tx("In place of") + " " + loc(d.r[was].n, lang.v) : ""} groups={[{ rows }]} empty={tx("Nothing else fits what you do not eat on these evenings.")} {onpick} {onclose} />
