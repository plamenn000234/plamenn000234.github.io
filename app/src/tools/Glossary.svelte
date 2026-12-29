<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  import { LD } from "../core/learn";
  import { fold } from "../core/util";
  import Seg from "../ui/Seg.svelte";
  let { s }: { s: any } = $props();
  s.q ??= ""; s.sec ??= 0; s.lang ??= 2; // Spanish: the second language of most kitchens that read this in English, and the reader's own in the Spanish interface
  // rows: [EN, BG, RU, ES, DE]; English always shows, the second column follows the language picked
  const LANGS = [["Български", 1], ["Русский", 2], ["Español", 3], ["Deutsch", 4]] as const;
  const secs = ["All", ...LD.gloss.map((g) => g[0])];
  const col = $derived(LANGS[s.lang] ?? LANGS[0]);
  const hits = $derived.by(() => { const q = fold(s.q); return LD.gloss.flatMap(([, rows], si) => (s.sec === 0 || s.sec - 1 === si ? rows.filter((r) => !q || r.some((c) => fold(c).includes(q))) : [])); });
</script>
<label class="sfld"><span>{tx("Search in any language")}</span><input type="search" bind:value={s.q} placeholder={tx("e.g. blanch, бланширане, blanquear, blanchieren")} autocomplete="off" /></label>
<Seg options={LANGS.map((l) => l[0])} bind:value={s.lang} />
<Seg options={secs} bind:value={s.sec} />
<div class="tw"><table><thead><tr><th>{tx("English")}</th><th>{col[0]}</th></tr></thead>
  <tbody>{#each hits.slice(0, 400) as r}<tr><td>{r[0]}</td><td>{r[col[1]] ?? ""}</td></tr>{:else}<tr><td colspan="2">{tx("No terms match.")}</td></tr>{/each}</tbody></table></div>
<p class="note">{LD.gloss.reduce((n, g) => n + g[1].length, 0)} {tx("terms in English, Bulgarian, Russian, Spanish and German.")}</p>
<style>
  .sfld { display: grid; gap: 5px; } .sfld span { font-size: 12px; color: var(--muted); }
  input { border: 0; border-bottom: 1px solid var(--muted); background: transparent; padding: 8px 0; font-size: 16px; outline: none; } input:focus { border-color: var(--accent); }
  .tw { overflow-x: auto; border: 1px solid var(--line-2); border-radius: var(--r); }
  table { border-collapse: collapse; width: 100%; font-size: 13.5px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line-2); vertical-align: top; width: 50%; }
  th { font-weight: 600; background: var(--sunk); font-size: 12px; letter-spacing: .04em; }
  .note { margin-top: 8px; }
</style>
