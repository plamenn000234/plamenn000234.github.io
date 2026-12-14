<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Thawing: safe ways and times by product and weight, and when it must be used.
  import { f1 } from "../core/util";
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte"; import Select from "../ui/Select.svelte";
  let { s }: { s: any } = $props();
  // [name, hours per kg in a fridge at 0–4 °C, hours per kg under cold running water (in a sealed bag), use within days after thawing, note]
  const P: [string, number, number, number, string][] = [
    ["Whole poultry (turkey, chicken, duck)", 10, 1, 1, "Thaw on a tray, lowest shelf, away from ready-to-eat food. No ice crystals in the cavity before cooking."],
    ["Poultry portions", 8, 1, 1, ""], ["Large joints of meat", 10, 1.2, 2, ""], ["Steaks, chops, diced meat", 6, 0.8, 2, ""], ["Minced meat", 8, 1, 1, ""],
    ["Whole fish", 8, 0.8, 1, ""], ["Fish fillets", 5, 0.5, 1, "Thin fillets can be cooked from frozen."], ["Prawns, shellfish", 4, 0.3, 1, ""], ["Cooked dishes, sauces, soups", 8, 1, 2, "Or reheat from frozen to 75 °C core."], ["Pastry, doughs", 6, 0, 2, ""],
  ];
  s.p ??= 0; s.w ??= 5;
  const w = $derived(+s.w || 0), x = $derived(P[s.p]);
  const fr = $derived(Math.max(4, x[1] * w)), wa = $derived(x[2] * w);
  const nice = (h: number) => (h >= 24 ? f1(h / 24) + " days" : Math.round(h) + " h");
</script>
<Select label={tx("Product")} options={P.map((p) => p[0])} bind:value={s.p} />
<Field label={tx("Weight")} unit="kg" bind:value={s.w} />
<Outs items={[["In the fridge", nice(fr), ""], ["Cold running water", x[2] ? nice(Math.max(0.5, wa)) : "–", ""], ["Use within", x[3] + (x[3] === 1 ? " day" : " days"), ""]]} />
<p class="note">{x[4] ? tx(x[4]) + " " : ""}{tx("Never thaw at room temperature or in warm water. Under running water: sealed bag, water ≤ 20 °C, cook at once. Microwave thawing only when you cook straight away. Do not refreeze raw food once thawed; it can be frozen again after cooking.")}</p>
