<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Units: weight ↔ volume with the product's density, US/imperial measures, eggs and oven °C/°F.
  import { f0, f1 } from "../core/util";
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte"; import Select from "../ui/Select.svelte";
  let { s }: { s: any } = $props();
  // g per ml (packed as kitchens measure: spooned and levelled for powders)
  const P: [string, number][] = [["Water, stock, wine", 1], ["Milk", 1.03], ["Cream 35 %", 1.0], ["Oil", 0.92], ["Butter, melted", 0.91], ["Honey, glucose", 1.42], ["Flour", 0.53], ["Sugar, caster", 0.85], ["Icing sugar", 0.56], ["Brown sugar, packed", 0.93], ["Cocoa powder", 0.42], ["Salt, fine", 1.2], ["Salt, flaky", 0.6], ["Rice, raw", 0.85], ["Oats, rolled", 0.38], ["Breadcrumbs, dry", 0.45], ["Grated cheese", 0.42], ["Yogurt", 1.04]];
  const U: [string, number, boolean][] = [["g", 1, false], ["kg", 1000, false], ["oz", 28.3495, false], ["lb", 453.592, false], ["ml", 1, true], ["l", 1000, true], ["tsp", 4.929, true], ["tbsp", 14.787, true], ["cup (US)", 236.59, true], ["fl oz (US)", 29.574, true], ["pint (US)", 473.18, true], ["quart (US)", 946.35, true]];
  s.v ??= 1; s.u ??= 8; s.p ??= 6; s.t ??= 180; s.e ??= 6;
  const d = $derived(P[s.p][1]);
  const grams = $derived.by(() => { const [, k, vol] = U[s.u]; const x = (+s.v || 0) * k; return vol ? x * d : x; });
  const to = (i: number) => { const [, k, vol] = U[i]; const x = vol ? grams / d / k : grams / k; return x >= 100 ? f0(x) : f1(x); };
  const F = $derived((+s.t || 0) * 9 / 5 + 32), C = $derived(((+s.t || 0) - 32) * 5 / 9);
  const e = $derived(+s.e || 0);
</script>
<div class="g2"><Field label={tx("Amount")} bind:value={s.v} /><Select label={tx("Unit")} options={U.map((u) => u[0])} bind:value={s.u} /></div>
<Select label={tx("Product (for cups and spoons)")} options={P.map((p) => p[0] + " · " + p[1] + " g/ml")} bind:value={s.p} />
<Outs items={[["Weight", grams >= 1000 ? f1(grams / 1000) : Math.round(grams).toLocaleString("en"), grams >= 1000 ? "kg" : "g"], ["Volume", to(4), "ml"], ["Cups (US)", to(8), ""], ["Tablespoons", to(7), ""]]} />
<table class="tb"><tbody>{#each U as u, i}<tr><td>{tx(u[0])}</td><td class="num">{to(i)}</td></tr>{/each}</tbody></table>
<h2 class="th">{tx("Oven temperature")}</h2>
<div class="io"><Field label={tx("Temperature")} bind:value={s.t} /><Outs items={[["°C → °F", Math.round(F) + "", "°F"], ["°F → °C", Math.round(C) + "", "°C"]]} /></div>
<h2 class="th">{tx("Eggs")}</h2>
<div class="io"><Field label={tx("Eggs, size L")} bind:value={s.e} /><Outs items={[["Whole, out of shell", Math.round(e * 55) + "", "g"], ["Yolks", Math.round(e * 18) + "", "g"], ["Whites", Math.round(e * 35) + "", "g"]]} /></div>
<p class="note">{tx("Cups and spoons depend on how the product is filled; for pastry weigh, don't measure. Egg L ≈ 63 g in shell: 55 g out of shell, 18 g yolk, 35 g white.")}</p>
<style>
  .io { display: grid; gap: 12px; align-items: start; } @media (min-width: 620px) { .io { grid-template-columns: minmax(0, 220px) minmax(0, 1fr); gap: 20px; } }
  .tb { width: 100%; border-collapse: collapse; margin-top: 4px; } .tb td { padding: 8px 4px; box-shadow: inset 0 -1px 0 var(--hair); font-size: 14.5px; } .tb td.num { text-align: right; font-weight: 600; }
</style>
