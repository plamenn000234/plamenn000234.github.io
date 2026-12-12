<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Oven settings: conventional ↔ fan (convection) ↔ °F ↔ gas mark, and time for a fuller oven.
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte"; import Seg from "../ui/Seg.svelte";
  let { s }: { s: any } = $props();
  const GAS: [number, number][] = [[140, 1], [150, 2], [170, 3], [180, 4], [190, 5], [200, 6], [220, 7], [230, 8], [240, 9]];
  s.t ??= 180; s.m ??= 0; s.min ??= 40; s.tr ??= 1;
  const conv = $derived(s.m === 0 ? +s.t || 0 : s.m === 1 ? (+s.t || 0) + 20 : (((+s.t || 0) - 32) * 5) / 9);
  const fan = $derived(conv - 20), fahr = $derived((conv * 9) / 5 + 32);
  const gas = $derived(GAS.reduce((b, g) => (Math.abs(g[0] - conv) < Math.abs(b[0] - conv) ? g : b), GAS[0])[1]);
  const time = $derived(Math.round((+s.min || 0) * (1 + 0.1 * Math.max(0, (+s.tr || 1) - 1))));
</script>
<Seg options={["Conventional °C", "Fan / combi °C", "°F"]} bind:value={s.m} />
<Field label={tx("Recipe temperature")} bind:value={s.t} />
<Outs items={[["Fan / combi hot air", Math.round(fan) + "", "°C"], ["Conventional", Math.round(conv) + "", "°C"], ["Fahrenheit", Math.round(fahr / 5) * 5 + "", "°F"], ["Gas mark", conv < 130 ? "<1" : gas + "", ""]]} />
<h2 class="th">{tx("Fuller oven")}</h2>
<div class="g2"><Field label={tx("Time for one tray")} unit="min" bind:value={s.min} /><Field label={tx("Trays at once")} bind:value={s.tr} /></div>
<Outs items={[["Expect about", time + "", "min"]]} />
<p class="note">{tx("Fan ovens run about 20 °C hotter than conventional. Every extra tray adds roughly 10 % time; rotate trays halfway and go by colour and core temperature.")}</p>
