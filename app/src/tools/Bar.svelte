<script lang="ts">
  // Drink strength and batching (analysis 10.12, item 14): the ABV of a mixed drink after dilution,
  // and a pre-diluted batch for an event (ingredients × drinks + the water the ice would have added).
  import { t as tx } from "../core/i18n.svelte";
  import { f0, f1 } from "../core/util";
  import Seg from "../ui/Seg.svelte"; import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte";
  let { s }: { s: any } = $props();
  // dilution from the ice, % of the undiluted drink (stirred, shaken, built over ice, blended)
  const DIL = [["Stirred", 22], ["Shaken", 28], ["Built on ice", 12], ["No ice / already diluted", 0]] as [string, number][];
  s.rows ??= [{ n: "Gin", ml: 50, a: 40 }, { n: "Vermouth", ml: 25, a: 17 }, { n: "", ml: "", a: "" }, { n: "", ml: "", a: "" }];
  s.k ??= 0; s.g ??= 100; s.dr ??= 2;
  const rows = $derived((s.rows as { n: string; ml: number | ""; a: number | "" }[]).filter((x) => +x.ml > 0));
  const vol = $derived(rows.reduce((t, x) => t + (+x.ml || 0), 0));
  // ABV is a share of the volume: a typo like 400 counts as 100 %, never as more alcohol than liquid
  const alc = $derived(rows.reduce((t, x) => t + ((+x.ml || 0) * Math.min(100, Math.max(0, +x.a || 0))) / 100, 0));
  const dil = $derived(DIL[s.k][1]);
  const water = $derived((vol * dil) / 100);
  const fin = $derived(vol + water);
  const abv = $derived(fin ? (alc / fin) * 100 : 0);
  const n = $derived((+s.g || 0) * (+s.dr || 0));
  // a UK unit is 10 ml of pure alcohol; a US standard drink 14 g ≈ 17.7 ml
  const units = $derived(alc / 10);
</script>
<div class="rows">
  {#each s.rows as x, i (i)}
    <div class="row">
      <label class="nm"><span>{tx("Ingredient")} {i + 1}</span><input type="text" bind:value={x.n} placeholder={i ? tx("e.g. syrup, juice") : tx("e.g. gin")} /></label>
      <Field label="ml" bind:value={x.ml} />
      <Field label={tx("ABV %")} bind:value={x.a} />
    </div>
  {/each}
  <button class="add" onclick={() => s.rows.push({ n: "", ml: "", a: "" })}>+ {tx("Add a line")}</button>
</div>
<Seg options={DIL.map((x) => x[0])} bind:value={s.k} />
<Outs items={[["ABV in the glass", f1(abv), " %"], ["Drink volume", f0(fin), " ml"], ["Alcohol", f1(units), " " + tx("UK units")]]} />
<h2 class="sh">{tx("Batch for an event")}</h2>
<div class="g2"><Field label={tx("Guests")} bind:value={s.g} /><Field label={tx("Drinks each")} bind:value={s.dr} /></div>
{#if n && rows.length}
  <ul class="bl">{#each rows as x}<li><span>{x.n || tx("Ingredient")}</span><b>{f1(((+x.ml || 0) * n) / 1000)}&nbsp;L</b></li>{/each}
    {#if water}<li><span>{tx("Water, chilled (the dilution the ice would add)")}</span><b>{f1((water * n) / 1000)}&nbsp;L</b></li>{/if}
    <li class="tot"><span>{n} {tx("drinks")}</span><b>{f1((fin * n) / 1000)}&nbsp;L</b></li></ul>
  <p class="note">{tx("Pre-diluted batches keep in sealed bottles at 0–4 °C (or the freezer for spirit-forward drinks); add fresh citrus juice on the day. Serve over fresh ice without shaking again, or the drink dilutes twice.")}</p>
{/if}
<style>
  .rows { display: grid; gap: 10px; margin-bottom: 12px; }
  .row { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr); gap: 8px; align-items: end; }
  .nm { display: grid; gap: 6px; min-width: 0; font-size: 12.5px; color: var(--muted); font-weight: 500; }
  .nm input { border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 13px 12px; font-size: 16px; color: var(--ink); min-width: 0; }
  .add { justify-self: start; border: 0; background: none; color: var(--accent); font-weight: 600; min-height: 44px; padding: 0; }
  .sh { margin: 18px 0 8px; font-size: 15px; }
  .bl { list-style: none; margin: 10px 0; padding: 0; }
  .bl li { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; box-shadow: inset 0 -1px 0 var(--hair); }
  .bl b { font-family: var(--f-num); font-variant-numeric: tabular-nums; }
  .bl .tot { font-weight: 700; box-shadow: none; }
</style>
