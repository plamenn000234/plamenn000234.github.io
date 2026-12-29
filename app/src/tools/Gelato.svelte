<script lang="ts">
  // Gelato & sorbet balance (analysis 10.12, item 13): solids, fat, sugars, milk solids, PAC (anti-freezing power)
  // and POD (sweetness) of a mix, against the usual ranges for serving at about −11 to −13 °C.
  // PAC/POD are sucrose = 100; values per ingredient from the standard Italian gelato tables.
  import { t as tx } from "../core/i18n.svelte";
  import { f0, f1 } from "../core/util";
  import Seg from "../ui/Seg.svelte"; import Field from "../ui/Field.svelte";
  let { s }: { s: any } = $props();
  // name, % fat, % milk solids non-fat, % sugars, % other solids, PAC and POD per 100 g of the ingredient
  type Ing = [string, number, number, number, number, number, number];
  const I: Ing[] = [
    ["Whole milk 3.5 %", 3.5, 8.6, 0, 0, 4.6, 1.4],
    ["Cream 35 %", 35, 5.6, 0, 0, 3, 0.9],
    ["Skimmed milk powder", 1, 95, 0, 0, 51, 15],
    ["Sucrose (sugar)", 0, 0, 100, 0, 100, 100],
    ["Dextrose", 0, 0, 92, 0, 175, 64],
    ["Invert sugar", 0, 0, 75, 0, 143, 98],
    ["Glucose syrup DE 40 (80 % solids)", 0, 0, 80, 0, 72, 36],
    ["Glucose powder DE 38", 0, 0, 95, 0, 43, 21],
    ["Honey", 0, 0, 80, 0, 150, 104],
    ["Egg yolks", 30, 0, 0, 20, 0, 0],
    ["Stabiliser / neutral base", 0, 0, 0, 100, 0, 0],
    ["Cocoa powder 22 %", 22, 0, 0, 73, 0, 0],
    ["Dark chocolate 70 %", 40, 0, 29, 30, 29, 29],
    ["Nut paste 100 % (hazelnut, pistachio)", 55, 0, 4, 37, 4, 4],
    ["Fruit purée (≈ 10 % sugar)", 0, 0, 10, 2, 13, 10],
    ["Lemon juice", 0, 0, 2, 1, 3, 2],
    ["Water", 0, 0, 0, 0, 0, 0],
    ["Salt", 0, 0, 0, 100, 585, 0],
  ];
  // target ranges: gelato / sorbet
  const T = [
    { ts: [36, 42], fat: [6, 10], sug: [16, 22], msnf: [8, 11], pac: [240, 280], pod: [160, 200] },
    { ts: [28, 34], fat: [0, 1], sug: [24, 30], msnf: [0, 0], pac: [270, 330], pod: [220, 270] },
  ];
  s.k ??= 0;
  s.rows ??= [{ i: 0, g: 620 }, { i: 1, g: 150 }, { i: 2, g: 40 }, { i: 3, g: 140 }, { i: 4, g: 40 }, { i: 10, g: 5 }];
  const rows = $derived((s.rows as { i: number; g: number | "" }[]).filter((x) => +x.g > 0));
  const tot = $derived(rows.reduce((t, x) => t + (+x.g || 0), 0));
  const sum = (k: number) => rows.reduce((t, x) => t + ((+x.g || 0) * +I[x.i][k]) / 100, 0);
  const fat = $derived(sum(1)), msnf = $derived(sum(2)), sug = $derived(sum(3)), oth = $derived(sum(4));
  const pc = (v: number) => (tot ? (v / tot) * 100 : 0);
  // PAC and POD per kg of mix
  const pac = $derived(tot ? (sum(5) / tot) * 1000 : 0), pod = $derived(tot ? (sum(6) / tot) * 1000 : 0);
  const ts = $derived(pc(fat + msnf + sug + oth));
  const tg = $derived(T[s.k]);
  const flag = (v: number, r: number[]) => (v < r[0] - 0.05 ? "low" : v > r[1] + 0.05 ? "high" : "ok");
  const out = $derived([
    ["Total solids", ts, "%", tg.ts], ["Fat", pc(fat), "%", tg.fat], ["Sugars", pc(sug), "%", tg.sug], ["Milk solids non-fat", pc(msnf), "%", tg.msnf],
    ["PAC (anti-freeze)", pac, "", tg.pac], ["POD (sweetness)", pod, "", tg.pod],
  ] as [string, number, string, number[]][]);
</script>
<Seg options={["Gelato", "Sorbet"]} bind:value={s.k} />
<div class="rows">
  {#each s.rows as x, i (i)}
    <div class="row">
      <label class="nm"><span>{tx("Ingredient")} {i + 1}</span><select bind:value={x.i}>{#each I as it, j}<option value={j}>{tx(it[0])}</option>{/each}</select></label>
      <Field label="g" bind:value={x.g} />
    </div>
  {/each}
  <button class="add" onclick={() => s.rows.push({ i: 16, g: "" })}>+ {tx("Add a line")}</button>
</div>
<p class="note">{tx("Mix")}: <b>{f0(tot)} g</b></p>
<ul class="bal">{#each out as [n, v, u, r]}{@const fl = flag(v, r)}<li class={fl}><span>{tx(n)}</span><b>{u ? f1(v) + " " + u : f0(v)}</b><small>{r[0]}–{r[1]}{u ? " " + u : ""} · {fl === "ok" ? tx("in range") : fl === "low" ? tx("low") : tx("high")}</small></li>{/each}</ul>
<p class="note">{tx("PAC too low: the gelato sets hard; raise dextrose or invert sugar in place of some sucrose. PAC too high: soft and melting; use more sucrose or glucose powder. Ranges are for serving at about −11 to −13 °C from a display case. Pasteurise milk mixes at 85 °C (or 65 °C 30 min), cool to 4 °C within 90 min and age 4–12 h before churning.")}</p>
<style>
  .rows { display: grid; gap: 10px; margin: 12px 0; }
  .row { display: grid; grid-template-columns: minmax(0, 2.4fr) minmax(0, 1fr); gap: 8px; align-items: end; }
  .nm { display: grid; gap: 6px; min-width: 0; font-size: 12.5px; color: var(--muted); font-weight: 500; }
  .nm select { border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 13px 10px; font-size: 15px; color: var(--ink); min-width: 0; }
  .add { justify-self: start; border: 0; background: none; color: var(--accent); font-weight: 600; min-height: 44px; padding: 0; }
  .bal { list-style: none; margin: 8px 0 12px; padding: 0; display: grid; gap: 6px; }
  .bal li { display: grid; grid-template-columns: 1fr auto; padding: 10px 12px; border-radius: var(--r-s); background: var(--sunk); }
  .bal b { font: 700 18px var(--f-num); font-variant-numeric: tabular-nums; }
  .bal small { grid-column: 1 / -1; color: var(--muted); font-size: 12.5px; }
  .bal li.low, .bal li.high { box-shadow: inset 3px 0 0 var(--warn); }
  .bal li.ok { box-shadow: inset 3px 0 0 var(--ok); }
</style>
