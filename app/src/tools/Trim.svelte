<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Brutto / netto: what you buy (gross) and what you get after cleaning and trimming (net), with the cost of a net kilo.
  import { f1 } from "../core/util";
  import { curSym } from "../core/kitchen.svelte";
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte"; import Select from "../ui/Select.svelte"; import Seg from "../ui/Seg.svelte";
  let { s }: { s: any } = $props();
  // typical trim and cleaning loss, % of the gross weight
  const T: [string, number][] = [["Custom", 0], ["Onion, peeled", 12], ["Carrot, peeled", 18], ["Potato, peeled by hand", 25], ["Potato, machine peeled", 20], ["Celeriac", 35], ["Leek, white and light green", 40], ["Garlic, peeled", 15], ["Cauliflower, florets", 40], ["Broccoli, florets", 35], ["Cabbage, cored", 20], ["Fennel", 30], ["Asparagus, peeled", 40], ["Mushrooms, trimmed", 5], ["Avocado", 30], ["Pineapple", 45], ["Melon", 45], ["Mango", 35], ["Lemon, juice only", 65], ["Beef tenderloin, trimmed", 22], ["Whole chicken → boneless meat", 38], ["Pork loin, bone in → boneless", 25], ["Whole salmon → skinless fillet", 45], ["Whole round fish → fillets", 55], ["Whole flat fish → fillets", 60], ["Mussels → meat", 75], ["Prawns, shell on → peeled", 45]];
  const c = curSym();
  s.i ??= 1; s.l ??= 12; s.m ??= 0; s.w ??= 10; s.p ??= 1.2;
  $effect(() => { const i = s.i; if (i > 0) s.l = T[i][1]; });
  const loss = $derived(Math.min(99, Math.max(0, +s.l || 0)) / 100);
  const gross = $derived(s.m ? (+s.w || 0) / (1 - loss) : +s.w || 0), net = $derived(s.m ? +s.w || 0 : (+s.w || 0) * (1 - loss));
</script>
<Select label={tx("Product")} options={T.map((t) => (t[1] ? t[0] + " · " + t[1] + " %" : t[0]))} bind:value={s.i} />
<Field label={tx("Trim loss")} unit="%" bind:value={s.l} />
<Seg options={["I have (gross)", "I need (net)"]} bind:value={s.m} />
<div class="g2"><Field label={s.m ? "Net weight needed" : "Gross weight"} unit="kg" bind:value={s.w} /><Field label={tx("Price per kg, as bought")} unit={c} bind:value={s.p} /></div>
<Outs items={[[s.m ? "Buy (gross)" : "You get (net)", f1(s.m ? gross : net), "kg"], ["Waste", f1(gross - net), "kg"], ["Cost per net kg", loss < 1 ? (Math.round(((+s.p || 0) / (1 - loss)) * 100) / 100).toFixed(2) : "–", c], ["Yield", Math.round((1 - loss) * 100) + "", "%"]]} />
<p class="note">{tx("Typical values. Weigh your own trim a few times and type the % you get: it depends on size, season and the cook. Cooking loss is a second step: use the Yield tool.")}</p>
