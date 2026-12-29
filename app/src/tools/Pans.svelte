<script lang="ts">
  import { dec } from "../core/dec";
  import { t as tx } from "../core/i18n.svelte";
  // Gastronorm and tins: scale a recipe from one pan to another by area (same depth) or by volume.
  // the multiplier with 2 decimals: GN 1/2 of a GN 1/1 is 0.48 (inside sizes), and "0.5" made a cook multiply wrong
  const k2 = (v: number) => (isFinite(v) && v ? dec((Math.round(v * 100) / 100).toLocaleString("en")) : "–");
  import { who } from "../core/who.svelte"; import { region } from "../core/region"; import { usWords } from "../core/usWords";
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte"; import Select from "../ui/Select.svelte"; import Seg from "../ui/Seg.svelte";
  let { s }: { s: any } = $props();
  // inner size in mm (nominal GN minus the rim)
  const PANS: [string, number, number][] = [["GN 2/1 · 650×530", 630, 510], ["GN 1/1 · 530×325", 510, 305], ["GN 2/3 · 354×325", 335, 305], ["GN 1/2 · 325×265", 305, 245], ["GN 1/3 · 325×176", 305, 158], ["GN 1/4 · 265×162", 245, 142], ["GN 1/6 · 176×162", 158, 142], ["GN 1/9 · 176×108", 158, 90], ["Baking tray 60×40", 580, 380], ["Round tin", 0, 0], ["Square or rectangle", -1, -1]];
  // at home: tins by their size on the shelf, own sizes in cm or inches
  const IN = region() === "us", U = IN ? 25.4 : 10, w = (x: string) => usWords(tx(x)), tin = (kind: string, cm: string, inch: string) => w(kind) + " " + (IN ? inch + " in" : cm + " cm (" + inch + " in)");
  const mm = (m: number, inch: number) => (IN ? inch * 25.4 : m);
  const HOME: [string, number, number][] = [
    ...([[18, "7"], [20, "8"], [23, "9"], [26, "10"], [28, "11"]] as [number, string][]).map(([d, i]): [string, number, number] => [tin("Round tin", String(d), i), -2, IN ? +i * 25.4 : d * 10]),
    [tin("Square tin", "20", "8"), mm(200, 8), mm(200, 8)], [tin("Square tin", "23", "9"), mm(230, 9), mm(230, 9)], [tin("Rectangular tin", "33 × 23", "13 × 9"), mm(330, 13), mm(230, 9)], [tin("Loaf tin", "23 × 13", "9 × 5"), mm(230, 9), mm(130, 5)], [tin("Baking tray", "40 × 30", "16 × 12"), mm(400, 16), mm(300, 12)],
    [w("Round tin, my size"), 0, 0], [w("Square or rectangle, my size"), -1, -1]];
  // svelte-ignore state_referenced_locally
  if (who.home) { s.ta ??= 1; s.tb ??= 2; s.tda ??= IN ? 8 : 20; s.tdb ??= IN ? 9 : 24; s.twa ??= IN ? 8 : 20; s.tla ??= IN ? 12 : 30; s.twb ??= IN ? 9 : 22; s.tlb ??= IN ? 9 : 22; s.tha ??= IN ? 1.5 : 4; s.thb ??= IN ? 1.5 : 4; s.tq ??= IN ? 8 : 500; }
  const size = (k: "a" | "b") => { const p = HOME[s["t" + k]] || HOME[1]; return p[1] === -2 ? Math.PI * (p[2] / 2) ** 2 : p[1] === 0 ? Math.PI * ((+s["td" + k] || 0) * U / 2) ** 2 : p[1] < 0 ? (+s["tw" + k] || 0) * (+s["tl" + k] || 0) * U * U : p[1] * p[2]; };
  s.a ??= 1; s.b ??= 3; s.da ??= 240; s.db ??= 260; s.wa ??= 300; s.la ??= 200; s.wb ??= 250; s.lb ??= 250; s.ha ??= 40; s.hb ??= 40; s.dep ??= 0; s.q ??= 2400;
  function area(i: number, d: number, w: number, l: number) { const p = PANS[i]; if (p[1] === 0) return Math.PI * (d / 2) ** 2; if (p[1] < 0) return w * l; return p[1] * p[2]; }
  const A = $derived(who.home ? size("a") : area(s.a, +s.da || 0, +s.wa || 0, +s.la || 0)), Bv = $derived(who.home ? size("b") : area(s.b, +s.db || 0, +s.wb || 0, +s.lb || 0));
  const k = $derived(A > 0 ? (Bv * (s.dep ? +(who.home ? s.thb : s.hb) || 0 : 1)) / (A * (s.dep ? +(who.home ? s.tha : s.ha) || 0 : 1)) : 0);
</script>
{#snippet pan(lbl: string, key: string, dk: string, wk: string, lk: string, hk: string)}
  <Select label={lbl} options={PANS.map((p) => p[0])} bind:value={s[key]} />
  {#if PANS[s[key]][1] === 0}<Field label={tx("Diameter")} unit="mm" bind:value={s[dk]} />{:else if PANS[s[key]][1] < 0}<div class="g2"><Field label={tx("Width")} unit="mm" bind:value={s[wk]} /><Field label={tx("Length")} unit="mm" bind:value={s[lk]} /></div>{/if}
  {#if s.dep}<Field label={tx("Filling depth")} unit="mm" bind:value={s[hk]} />{/if}
{/snippet}
{#snippet mine(lbl: string, k: string)}{@const p = HOME[s["t" + k]] || HOME[1]}{@const u = IN ? "in" : "cm"}
  <Select label={lbl} options={HOME.map((x) => x[0])} bind:value={s["t" + k]} />
  {#if p[1] === 0}<Field label={tx("Diameter")} unit={u} bind:value={s["td" + k]} />{:else if p[1] === -1}<div class="g2"><Field label={tx("Width")} unit={u} bind:value={s["tw" + k]} /><Field label={tx("Length")} unit={u} bind:value={s["tl" + k]} /></div>{/if}
  {#if s.dep}<Field label={tx("Filling depth")} unit={u} bind:value={s["th" + k]} />{/if}
{/snippet}
<Seg options={["Same depth", "Different depth"]} bind:value={s.dep} />
{#if who.home}
<div class="col">{@render mine("Recipe is for", "a")}{@render mine("I bake in", "b")}</div>
<Field label={tx("Weight of one product in the recipe")} unit={IN ? "oz" : "g"} bind:value={s.tq} />
<Outs items={[["Multiply by", k2(k), "×"], ["You need", k ? (IN ? Math.round((+s.tq || 0) * k * 10) / 10 : Math.round((+s.tq || 0) * k)).toLocaleString("en") : "–", IN ? "oz" : "g"]]} />
<p class="note">{IN ? w("Multiply every product in the recipe by this number. A deeper layer bakes longer: about a quarter more time for each extra half inch. Test the middle.") : tx("Multiply every product in the recipe by this number. A deeper layer bakes longer: about a quarter more time for each extra 1 cm. Test the middle.")}</p>
{:else}
<div class="g2"><div class="col">{@render pan("Recipe is for", "a", "da", "wa", "la", "ha")}</div><div class="col">{@render pan("I bake in", "b", "db", "wb", "lb", "hb")}</div></div>
<Field label={tx("Quantity in the recipe (any unit)")} bind:value={s.q} />
<Outs items={[["Multiply by", k2(k), "×"], ["New quantity", k ? Math.round((+s.q || 0) * k).toLocaleString("en") : "–", ""], ["Pans of the recipe for one of mine", k ? k2(k) : "–", ""]]} />
<p class="note">{tx("GN sizes use the inside of the pan. A thicker layer bakes longer: about +25 % time for each extra 1 cm of depth; check the core.")}</p>
{/if}
<style> .col { display: grid; gap: 10px; align-content: start; } </style>
