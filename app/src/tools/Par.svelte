<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Par level: how much to prep or order so you don't run out before the next prep day or delivery.
  import { f1 } from "../core/util";
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte";
  let { s }: { s: any } = $props();
  s.u ??= 4; s.d ??= 2; s.sf ??= 20; s.h ??= 3; s.unit ??= "kg";
  const par = $derived((+s.u || 0) * (+s.d || 0) * (1 + (+s.sf || 0) / 100));
  const need = $derived(Math.max(0, par - (+s.h || 0)));
</script>
<div class="g2"><Field label={tx("Average use a day")} bind:value={s.u} /><label class="tf"><span>{tx("Unit")}</span><input bind:value={s.unit} maxlength="12" /></label></div>
<div class="g2"><Field label={tx("Days until next prep or delivery")} bind:value={s.d} /><Field label={tx("Safety stock")} unit="%" bind:value={s.sf} /></div>
<Field label={tx("On hand now")} bind:value={s.h} />
<Outs items={[["Prep or order", f1(need), s.unit], ["Par level", f1(par), s.unit], ["Lasts now", (+s.u || 0) > 0 ? f1((+s.h || 0) / (+s.u || 1)) : "–", "days"]]} />
<p class="note">{tx("Par = average use × days covered + safety stock. Take the average of the same weekday over the last 3–4 weeks, and raise it for events. Shelf life limits the par: never prep more than you can use before the use-by date.")}</p>
<style> .tf { display: grid; gap: 6px; } .tf span { font-size: 12.5px; color: var(--muted); font-weight: 500; } .tf input { border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 12px 14px; font-size: 16px; color: var(--ink); min-width: 0; } </style>
