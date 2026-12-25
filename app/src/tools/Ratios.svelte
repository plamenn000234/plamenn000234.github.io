<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Base ratios by weight: give one part (or the total) and get every part.
  import { who } from "../core/who.svelte";
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte"; import Select from "../ui/Select.svelte"; import Seg from "../ui/Seg.svelte";
  let { s }: { s: any } = $props();
  const R: [string, [string, number][], string][] = [
    ["Vinaigrette", [["Oil", 3], ["Vinegar or citrus", 1]], "Add mustard (5 % of the total) to hold the emulsion; salt in the acid first."],
    ["Mayonnaise", [["Oil", 20], ["Egg yolk, pasteurised", 1], ["Acid", 1]], "One yolk (18 g) holds up to about 350 g oil."],
    ["Roux", [["Flour", 1], ["Butter", 1]], "Thickens about 10× its weight of liquid to a sauce: 100 g roux per litre of béchamel or velouté."],
    ["Bread dough", [["Flour", 5], ["Water", 3], ["Salt", 0.1], ["Yeast, fresh", 0.1]], "60 % hydration; salt 2 %, fresh yeast 1–2 % of flour."],
    ["Fresh pasta", [["Flour 00", 3], ["Whole egg", 2]], "Or 1 kg flour : 10 whole eggs; yolk-rich: half the eggs as yolks."],
    ["Shortcrust (pâte brisée)", [["Flour", 3], ["Butter", 2], ["Ice water", 1]], "Pinch of salt; rest at least 1 h."],
    ["Sweet pastry (pâte sucrée)", [["Flour", 3], ["Butter", 2], ["Sugar", 1], ["Egg", 0.5]], ""],
    ["Choux pastry", [["Water or milk", 2], ["Butter", 1], ["Flour", 1], ["Egg", 2]], "Add the egg little by little: the paste should fall from the spoon in a V."],
    ["Pound cake", [["Flour", 1], ["Butter", 1], ["Sugar", 1], ["Egg", 1]], ""],
    ["Crêpes", [["Milk", 2], ["Egg", 2], ["Flour", 1]], "Add 10 % melted butter; rest 30 min."],
    ["Baked custard / crème caramel", [["Milk or cream", 2], ["Egg", 1]], "Sugar 15–20 % of the liquid; bake in a bain-marie at 150 °C to 80 °C core."],
    ["Crème anglaise", [["Milk or cream", 4], ["Egg yolk", 1], ["Sugar", 1]], "Cook to 82–84 °C, never boil."],
    ["Brine, standard", [["Water", 20], ["Salt", 1]], "5 %: for pork and poultry 8–24 h, chilled."],
    ["Pickling liquid", [["Water", 3], ["Vinegar 6 %", 2], ["Sugar", 1]], "Salt 2–3 % of the liquid."],
    ["Risotto", [["Stock", 3.5], ["Rice, carnaroli or arborio", 1]], "By volume about 3:1."],
    ["Rice, absorption (long grain)", [["Water", 1.5], ["Rice", 1]], "Basmati washed 1.3–1.4."],
    ["Polenta, soft", [["Water or stock", 5], ["Polenta", 1]], "4:1 for firm polenta to set and grill."],
    ["Gremolata / dry rub base", [["Salt", 1], ["Sugar", 1], ["Spices", 1]], ""],
  ];
  s.r ??= 0; s.by ??= 0; s.p ??= 0; s.w ??= who.home ? 100 : 1000;
  const parts = $derived(R[s.r][1]), sum = $derived(parts.reduce((a, p) => a + p[1], 0));
  const unit = $derived(s.by ? (+s.w || 0) / sum : (+s.w || 0) / (parts[Math.min(s.p, parts.length - 1)]?.[1] || 1));
</script>
<Select label={tx("Base")} options={R.map((r) => r[0] + " · " + r[1].map((p) => +p[1].toFixed(2)).join(":"))} bind:value={s.r} />
<Seg options={["From one part", "From the total"]} bind:value={s.by} />
<div class="g2">{#if !s.by}<Select label={tx("I have")} options={parts.map((p) => p[0])} bind:value={s.p} />{/if}<Field label={s.by ? "Total weight" : "Weight of it"} unit="g" bind:value={s.w} /></div>
<Outs items={parts.map((p) => [p[0], Math.round(p[1] * unit).toLocaleString("en"), "g"] as [string, string, string])} />
{#if R[s.r][2]}<p class="note">{tx(R[s.r][2])}</p>{/if}
<p class="note">{tx("All ratios by weight. They are starting points that pros adjust to the flour, the eggs and the dish.")}</p>
