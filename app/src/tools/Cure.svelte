<script lang="ts">
  // Curing salt and nitrite (analysis 10.12, item 12): how many grams of curing salt give the nitrite dose you want,
  // and how much plain salt tops it up to the salt %. Dry/equilibrium cure on the meat; a brine on meat + water.
  import { t as tx } from "../core/i18n.svelte";
  import { f1 } from "../core/util";
  import Select from "../ui/Select.svelte"; import Seg from "../ui/Seg.svelte"; import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte";
  let { s }: { s: any } = $props();
  // sodium nitrite in the curing salt, %
  const SALTS: [string, number][] = [["Curing salt No. 1 · 6.25 % nitrite (Prague powder, pink salt)", 6.25], ["Nitrite curing salt (EU Pökelsalz) · 0.6 %", 0.6], ["Nitrite curing salt · 0.5 %", 0.5], ["Nitrite curing salt · 0.9 %", 0.9]];
  // target ingoing sodium nitrite, mg per kg
  const DOSE: [string, number][] = [["EU meat products · 80 mg/kg (Reg. 2023/2108)", 80], ["EU traditional dry-cured · 100 mg/kg", 100], ["US bacon (immersion/pumped) · 120 ppm", 120], ["US comminuted (sausages) · 156 ppm", 156], ["Low dose, colour only · 50 mg/kg", 50]];
  s.m ??= 0; s.w ??= 5000; s.wa ??= 0; s.sp ??= 2.5; s.c ??= 0; s.d ??= 0;
  // dry cure: the meat; brine/equilibrium: meat + water, the salt spreads through both
  const basis = $derived((+s.w || 0) + (s.m === 1 ? +s.wa || 0 : 0));
  const pct = $derived(SALTS[s.c][1]);
  const mg = $derived(DOSE[s.d][1]);
  const cure = $derived((basis * mg) / 1e6 / (pct / 100)); // g of curing salt
  const saltNeed = $derived((basis * (+s.sp || 0)) / 100); // g of salt in total
  const plain = $derived(saltNeed - cure * (1 - pct / 100));
  const allNitrite = $derived(pct < 1 ? (saltNeed * (pct / 100) * 1e6) / Math.max(basis, 1) : 0); // if all the salt were nitrite salt
</script>
<Seg options={["Dry / equilibrium cure", "Brine"]} bind:value={s.m} />
<div class="g2">
  <Field label={tx("Meat")} unit="g" bind:value={s.w} />
  {#if s.m === 1}<Field label={tx("Water")} unit="g" bind:value={s.wa} />{:else}<Field label={tx("Salt %")} bind:value={s.sp} />{/if}
</div>
{#if s.m === 1}<div class="g2"><Field label={tx("Salt % of meat + water")} bind:value={s.sp} /></div>{/if}
<Select label="Curing salt" options={SALTS.map((x) => x[0])} bind:value={s.c} />
<Select label="Nitrite dose" options={DOSE.map((x) => x[0])} bind:value={s.d} />
<Outs items={[["Curing salt", f1(cure), " g"], ["Plain salt", plain > 0 ? f1(plain) : "0", " g"], ["Nitrite", f1(mg), " mg/kg"]]} />
{#if plain < 0}<p class="note warn">{tx("This dose of a weak nitrite salt already gives more salt than the salt % you set. Raise the salt % or use curing salt No. 1.")}</p>{/if}
{#if allNitrite}<p class="note">{tx("If you used this nitrite salt as all the salt")} ({f1(saltNeed)} g), {tx("the meat would get")} <b>{f1(allNitrite)} mg/kg</b>{allNitrite > mg ? " · " + tx("over the dose you chose") : ""}.</p>{/if}
<p class="note">{tx("Weigh curing salt to 0.1 g on a calibrated scale and mix it into the plain salt first. Keep it locked and labelled, away from table salt. Record batch, weights and dose (HACCP). Limits are ingoing amounts; check your local rules.")}</p>
<style>.warn { color: var(--warn); }</style>
