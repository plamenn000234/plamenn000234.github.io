<script lang="ts">
  import { t as tx, dloc } from "../core/i18n.svelte";
  // Shelf life and FIFO: use-by date from the made / opened date, the day dot colour and the label text.
  import Field from "../ui/Field.svelte"; import Outs from "../ui/Outs.svelte"; import Select from "../ui/Select.svelte";
  import { copyText } from "../core/ui.svelte";
  import { day } from "../core/day.svelte"; import { untrack } from "svelte";
  let { s }: { s: any } = $props();
  // [name, days at 0–4 °C, note]: common kitchen practice; your HACCP plan decides
  const P: [string, number, string][] = [["Cooked meat and poultry", 3, ""], ["Cooked rice, grains, pasta", 1, "Cool fast: rice spores (B. cereus)"], ["Raw minced meat", 1, ""], ["Raw poultry", 2, ""], ["Raw red meat, whole cuts", 3, ""], ["Raw fish and seafood", 1, ""], ["Smoked or cured fish, opened", 3, ""], ["Stocks, soups, sauces", 3, ""], ["Hollandaise, béarnaise (warm)", 0, "Keep at 60 °C or use within 2 hours"], ["Mayonnaise and aioli, house made", 2, "Pasteurised yolks only"], ["Dressings, vinaigrette", 5, ""], ["Cut fruit and vegetables", 2, ""], ["Washed salad leaves", 1, ""], ["Desserts with cream or custard", 2, ""], ["Doughs, raw", 2, ""], ["Sous-vide, cooked and chilled in the bag", 5, "Chill to ≤ 3 °C within 90 min"], ["Defrosted raw meat or fish", 1, "Never refreeze raw"], ["Frozen (−18 °C) prepared food", 90, ""], ["Custom", -1, ""]];
  const DOT = [["Sunday", "#1B1F24"], ["Monday", "#2F6FEB"], ["Tuesday", "#F2C200"], ["Wednesday", "#D92D20"], ["Thursday", "#2F9E44"], ["Friday", "#8B5A2B"], ["Saturday", "#F76707"]];
  const iso = (t: Date) => t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
  s.p ??= 0; s.d ??= day.v; s.d0 ??= day.v; s.cd ??= 3; s.n ??= ""; s.by ??= "";
  // The app stays open overnight: a label made this morning must not carry yesterday's date, unless the cook set the date by hand.
  $effect(() => { const d = day.v; untrack(() => { if (s.d === s.d0) s.d = d; s.d0 = d; }); });
  const days = $derived(P[s.p][1] < 0 ? +s.cd || 0 : P[s.p][1]);
  const made = $derived(new Date((s.d || iso(new Date())) + "T12:00:00"));
  const use = $derived(new Date(made.getTime() + days * 864e5));
  const fmt = (d: Date) => d.toLocaleDateString(dloc(), { weekday: "short", day: "numeric", month: "short" });
  const label = $derived(`${s.n || tx(P[s.p][0])}\n${tx("Made:")} ${fmt(made)}\n${tx("Use by:")} ${P[s.p][1] === 0 ? tx("today, within 2 h") : fmt(use)}${s.by ? "\n" + tx("By:") + " " + s.by : ""}`);
</script>
<Select label={tx("Product")} options={P.map((p) => (p[1] >= 0 ? p[0] + " · " + (p[1] === 0 ? "same day" : p[1] + (p[1] === 1 ? " day" : " days")) : p[0]))} bind:value={s.p} />
{#if P[s.p][1] < 0}<Field label={tx("Shelf life")} unit="days" bind:value={s.cd} />{/if}
<label class="tf"><span>{tx("Made or opened")}</span><input type="date" bind:value={s.d} /></label>
<Outs items={[["Use by", P[s.p][1] === 0 ? "Today" : fmt(use), ""], ["Days", days + "", ""]]} />
{#if P[s.p][2]}<p class="warn">{tx(P[s.p][2])}</p>{/if}
<div class="dot"><i style="background:{DOT[made.getDay()][1]}"></i><span>{tx("Day dot for")} <b>{tx(DOT[made.getDay()][0])}</b> {tx("(made). Use the oldest dot first: first in, first out.")}</span></div>
<div class="g2"><label class="tf"><span>{tx("Name on the label")}</span><input bind:value={s.n} placeholder={tx(P[s.p][0])} /></label><label class="tf"><span>{tx("By")}</span><input bind:value={s.by} placeholder={tx("Initials")} /></label></div>
<pre class="lab">{label}</pre>
<div><button class="cp" onclick={() => copyText(label, "Label copied")}>{tx("Copy label text")}</button></div>
<p class="note">{tx("Chilled 0–4 °C, day of making counts as day 0. These are common kitchen limits, not a law: your HACCP plan and the supplier's date come first, the shorter one wins.")}</p>
<style>
  .tf { display: grid; gap: 6px; } .tf span { font-size: 12.5px; color: var(--muted); font-weight: 500; }
  .tf input { border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 12px 14px; font-size: 16px; color: var(--ink); min-width: 0; }
  .warn { margin: 0; padding: 10px 14px; border-radius: var(--r-s); background: var(--accent-soft); color: var(--ink); font-size: 14px; }
  .dot { display: flex; gap: 12px; align-items: center; font-size: 14px; } .dot i { width: 34px; height: 34px; border-radius: 50%; flex: none; box-shadow: inset 0 0 0 2px rgba(255,255,255,.4); }
  .lab { margin: 0; padding: 14px 16px; border-radius: var(--r-s); background: var(--surface); box-shadow: inset 0 0 0 1px var(--line); font: 600 15px/1.5 var(--f-body); white-space: pre-wrap; }
  .cp { border: 0; border-radius: var(--r-c); padding: 10px 16px; background: var(--sunk); color: var(--ink); font-weight: 600; }
</style>
