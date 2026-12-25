<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Pastry: sugar syrup stages, chocolate tempering curves and sugar for a target Brix (sorbets, syrups).
  import { f1 } from "../core/util";
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte"; import Seg from "../ui/Seg.svelte";
  let { s }: { s: any } = $props();
  const STAGES: [string, string, string][] = [["Thread", "106–112", "Syrups, glazes"], ["Soft ball", "112–116", "Fudge, fondant"], ["Firm ball", "118–120", "Caramels"], ["Italian meringue", "118–121", "Pour onto whites"], ["Hard ball", "121–130", "Nougat, marshmallow"], ["Soft crack", "132–143", "Toffee, butterscotch"], ["Hard crack", "146–154", "Pulled and spun sugar, brittle"], ["Light caramel", "160–170", "Caramel, croquembouche"], ["Dark caramel", "170–180", "Bitter: stop at once"]];
  const CH: [string, string, string, string][] = [["Dark", "50–55", "27–28", "31–32"], ["Milk", "45–50", "26–27", "29–30"], ["White", "40–45", "25–26", "28–29"], ["Ruby", "45–50", "26–27", "29–30"]];
  s.m ??= 0; s.w ??= 1000; s.b ??= 10; s.t ??= 28; s.su ??= 500; s.wa ??= 500;
  // sugar to add to a liquid of Brix b to reach Brix t: S = M (t − b) / (100 − t)
  const add = $derived.by(() => { const M = +s.w || 0, b = +s.b || 0, t = +s.t || 0; return t > b && t < 100 ? (M * (t - b)) / (100 - t) : 0; });
  const brix = $derived(((+s.su || 0) / ((+s.su || 0) + (+s.wa || 0) || 1)) * 100);
</script>
<Seg options={["Brix", "Sugar stages", "Chocolate"]} bind:value={s.m} />
{#if s.m === 0}
  <div class="g2"><Field label={tx("Purée or liquid")} unit="g" bind:value={s.w} /><Field label={tx("Its Brix (refractometer)")} unit="°Bx" bind:value={s.b} /></div>
  <Field label={tx("Target Brix")} unit="°Bx" bind:value={s.t} />
  <Outs items={[["Add sugar", Math.round(add).toLocaleString("en"), "g"], ["Total", Math.round((+s.w || 0) + add).toLocaleString("en"), "g"]]} />
  <p class="note">{tx("Sorbet 26–30 °Bx (scoops well at −12 °C), fruit coulis 20–25, sorbet syrup 1:1 = 50, stock syrup for soaking 30–35. Fruit Brix without a refractometer: berries 8–10, strawberry 7–8, mango 14–16, banana 20.")}</p>
  <h2 class="th">{tx("Syrup")}</h2>
  <div class="g2"><Field label={tx("Sugar")} unit="g" bind:value={s.su} /><Field label={tx("Water")} unit="g" bind:value={s.wa} /></div>
  <Outs items={[["Brix of the syrup", f1(brix), "°Bx"]]} />
{:else if s.m === 1}
  <table class="tb"><thead><tr><th>{tx("Stage")}</th><th>°C</th><th>{tx("Use")}</th></tr></thead><tbody>{#each STAGES as [n, t, u]}<tr><td><b>{tx(n)}</b></td><td class="num">{t}</td><td>{tx(u)}</td></tr>{/each}</tbody></table>
  <p class="note">{tx("Wash the sides of the pan with a wet brush to stop crystals; stop stirring once it boils. Use a calibrated probe; at altitude subtract 1 °C per 300 m.")}</p>
{:else}
  <table class="tb"><thead><tr><th>{tx("Chocolate")}</th><th>{tx("Melt °C")}</th><th>{tx("Cool to °C")}</th><th>{tx("Work at °C")}</th></tr></thead><tbody>{#each CH as [n, a, b, c]}<tr><td><b>{tx(n + " chocolate")}</b></td><td class="num">{a}</td><td class="num">{b}</td><td class="num">{c}</td></tr>{/each}</tbody></table>
  <p class="note">{tx("Seeding: melt ⅔, add ⅓ finely chopped tempered chocolate and stir down to working temperature. Test on a knife tip: glossy and set in 3–5 minutes at 20 °C. Follow the curve on the pack when it differs.")}</p>
{/if}
<style> .tb { width: 100%; border-collapse: collapse; } .tb th { text-align: left; font-size: 12px; color: var(--muted); font-weight: 600; padding: 6px 4px; } .tb td { padding: 9px 4px; box-shadow: inset 0 -1px 0 var(--hair); font-size: 14.5px; } .tb .num { white-space: nowrap; font-weight: 600; } </style>
