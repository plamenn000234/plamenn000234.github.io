<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Gastronorm and tins: scale a recipe from one pan to another by area (same depth) or by volume.
  // the multiplier with 2 decimals: GN 1/2 of a GN 1/1 is 0.48 (inside sizes), and "0.5" made a cook multiply wrong
  const k2 = (v: number) => (isFinite(v) && v ? (Math.round(v * 100) / 100).toLocaleString("en") : "–");
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte"; import Select from "../ui/Select.svelte"; import Seg from "../ui/Seg.svelte";
  let { s }: { s: any } = $props();
  // inner size in mm (nominal GN minus the rim)
  const PANS: [string, number, number][] = [["GN 2/1 · 650×530", 630, 510], ["GN 1/1 · 530×325", 510, 305], ["GN 2/3 · 354×325", 335, 305], ["GN 1/2 · 325×265", 305, 245], ["GN 1/3 · 325×176", 305, 158], ["GN 1/4 · 265×162", 245, 142], ["GN 1/6 · 176×162", 158, 142], ["GN 1/9 · 176×108", 158, 90], ["Baking tray 60×40", 580, 380], ["Round tin", 0, 0], ["Square or rectangle", -1, -1]];
  s.a ??= 1; s.b ??= 3; s.da ??= 240; s.db ??= 260; s.wa ??= 300; s.la ??= 200; s.wb ??= 250; s.lb ??= 250; s.ha ??= 40; s.hb ??= 40; s.dep ??= 0; s.q ??= 2400;
  function area(i: number, d: number, w: number, l: number) { const p = PANS[i]; if (p[1] === 0) return Math.PI * (d / 2) ** 2; if (p[1] < 0) return w * l; return p[1] * p[2]; }
  const A = $derived(area(s.a, +s.da || 0, +s.wa || 0, +s.la || 0)), Bv = $derived(area(s.b, +s.db || 0, +s.wb || 0, +s.lb || 0));
  const k = $derived(A > 0 ? (Bv * (s.dep ? +s.hb || 0 : 1)) / (A * (s.dep ? +s.ha || 0 : 1)) : 0);
</script>
{#snippet pan(lbl: string, key: string, dk: string, wk: string, lk: string, hk: string)}
  <Select label={lbl} options={PANS.map((p) => p[0])} bind:value={s[key]} />
  {#if PANS[s[key]][1] === 0}<Field label={tx("Diameter")} unit="mm" bind:value={s[dk]} />{:else if PANS[s[key]][1] < 0}<div class="g2"><Field label={tx("Width")} unit="mm" bind:value={s[wk]} /><Field label={tx("Length")} unit="mm" bind:value={s[lk]} /></div>{/if}
  {#if s.dep}<Field label={tx("Filling depth")} unit="mm" bind:value={s[hk]} />{/if}
{/snippet}
<Seg options={["Same depth", "Different depth"]} bind:value={s.dep} />
<div class="g2"><div class="col">{@render pan("Recipe is for", "a", "da", "wa", "la", "ha")}</div><div class="col">{@render pan("I bake in", "b", "db", "wb", "lb", "hb")}</div></div>
<Field label={tx("Quantity in the recipe (any unit)")} bind:value={s.q} />
<Outs items={[["Multiply by", k2(k), "×"], ["New quantity", k ? Math.round((+s.q || 0) * k).toLocaleString("en") : "–", ""], ["Pans of the recipe for one of mine", k ? k2(k) : "–", ""]]} />
<p class="note">{tx("GN sizes use the inside of the pan. A thicker layer bakes longer: about +25 % time for each extra 1 cm of depth; check the core.")}</p>
<style> .col { display: grid; gap: 10px; align-content: start; } </style>
