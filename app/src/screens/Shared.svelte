<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // A tech card a cook sent by link (#shared-<id>): read it, save a copy to My recipes.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import { api, errText } from "../core/cloud.svelte";
  import { mineSave, euAlgs, type Mine } from "../core/catalog";
  import { ALG } from "../core/constants";
  import { toast } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  import { fmtD } from "../core/files";
  let { id = "" }: { id?: string } = $props();
  type Full = { id: string; name: string; at: number; data: Mine };
  let one = $state<Full | null>(null), loading = $state(true), err = $state("");
  async function open(sid: string) {
    one = null; loading = true;
    try { const r = (await api("GET", "/share/" + sid)).recipe; one = { id: sid, name: r.name, at: r.at, data: r.data }; err = ""; }
    catch (e) { err = errText(e); }
    loading = false;
  }
  $effect(() => { if (id) open(id); });
  function save(f: Full) { const nid = "s" + f.id; mineSave(euAlgs({ ...f.data, id: nid })); toast.show(tx("Saved to your recipes. Change it as you like")); router.go("#r-" + nid); }
  const qty = (x: number | string) => (typeof x === "number" ? (x >= 1000 ? Math.round(x / 10) / 100 + " kg" : x + " g") : x);
</script>
<div class="page">
  <a class="back" href="#recipes"><Icon name="back" size={16} />{tx("Recipes")}</a>
  {#if one}
    <div class="head"><p class="eyebrow">{tx("Sent to you by link")} · {fmtD(one.at)}</p><h1>{one.name}</h1></div>
    <section class="card pad st">
      <p class="note">{one.data.N} portion{one.data.N === 1 ? "" : "s"}{one.data.algs?.length ? " · allergens: " + euAlgs({ ...one.data }).algs.map((a) => ALG[a]).filter(Boolean).join(", ") : ""}</p>
      <ul class="ing">{#each one.data.ing as [n, x]}<li><span>{n}</span><b>{qty(x)}</b></li>{/each}</ul>
      {#if one.data.steps?.length}<ol class="steps">{#each one.data.steps as s}<li>{s}</li>{/each}</ol>{/if}
      <div class="acts"><Button kind="pri" icon="plus" onclick={() => save(one!)}>{tx("Save to my recipes")}</Button></div>
      <p class="note">{tx("Sent by a cook, not checked by Toquebook. Check allergens and food safety before you cook it for guests.")}</p>
    </section>
  {:else if loading}<p class="note">{tx("Loading…")}</p>
  {:else}<Empty title={tx("Recipe not found")}>{err} {tx("The link may be wrong, or the cook removed the card.")}</Empty>{/if}
</div>
<style>
  .back { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; color: var(--ink-2); margin: 16px 0 4px; padding: 6px 12px 6px 8px; border-radius: 999px; background: var(--surface); box-shadow: var(--sh-1); }
  .head { margin: 14px 0 14px; display: grid; gap: 6px; }
  .st { display: grid; gap: 12px; margin-top: 18px; max-width: 760px; }
  .ing { list-style: none; margin: 0; padding: 0; } .ing li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; box-shadow: inset 0 -1px 0 var(--hair); font-size: 15px; }
  .ing b { font: 600 15px var(--f-display); white-space: nowrap; }
  .steps { margin: 4px 0 0; padding-left: 20px; display: grid; gap: 8px; font-size: 15px; }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; }
</style>
