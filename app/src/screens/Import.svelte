<script lang="ts">
  import { t as tx, tf } from "../core/i18n.svelte";
  // Bring your own tech cards in from a spreadsheet: an .xlsx or .csv file, or rows pasted from Excel or Google Sheets.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import { parseText, parseXlsx, toDrafts, TEMPLATE, type Draft } from "../core/importer";
  import { mineSave, mineList, MINE_SLUG } from "../core/catalog";
  import { ALG } from "../core/constants";
  import { saveFile } from "../core/files";
  import { toast } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  import { fold } from "../core/util";
  let paste = $state(""), drafts = $state<Draft[] | null>(null), pick = $state<boolean[]>([]), err = $state(""), busy = $state(false);
  const have = new Set(mineList().map((m) => fold(m.name)));
  function show(d: Draft[] | null) {
    if (!d) { err = tx("No header row with a dish name and an ingredient column. Download the template to see the layout."); drafts = null; return; }
    if (!d.length) { err = tx("No recipes found under the header row."); drafts = null; return; }
    err = ""; drafts = d; pick = d.map((x) => !have.has(fold(x.name)));
  }
  async function file(e: Event) {
    const inp = e.target as HTMLInputElement, f = inp.files?.[0]; if (!f) return; busy = true;
    try { show(toDrafts(/\.xlsx$/i.test(f.name) ? await parseXlsx(await f.arrayBuffer()) : parseText(await f.text()))); }
    catch { err = tx("Could not read this file. Save it as .xlsx or .csv and try again."); drafts = null; }
    busy = false; inp.value = "";
  }
  function read() { show(toDrafts(parseText(paste))); }
  const nPick = $derived(pick.filter(Boolean).length);
  function save() {
    if (!drafts) return; let n = 0;
    drafts.forEach((d, i) => { if (!pick[i]) return; const { guessed, warn, ...m } = d; void guessed; void warn; mineSave({ ...m, id: "u" + Date.now().toString(36) + i }); n++; });
    toast.show(tf(n === 1 ? "1 recipe imported" : "{0} recipes imported", n), "nod"); router.go("#c-" + MINE_SLUG);
  }
</script>
<div class="page">
  <a class="back" href="#c-{MINE_SLUG}"><Icon name="back" size={16} />{tx("My recipes")}</a>
  <div class="head"><p class="eyebrow">{tx("Your own tech cards")}</p><h1>{tx("Import from a spreadsheet")}</h1></div>
  <p class="note lead">{tx("One row per ingredient: the dish name, portions, ingredient, quantity and unit. The method, storage and allergens can sit in their own columns. Leave the dish name empty on the rows under it.")}</p>
  <div class="acts">
    <label class="btnf pri"><Icon name="plus" size={16} />{busy ? tx("Reading…") : tx("Choose a file (.xlsx, .csv)")}<input type="file" aria-label={tx("Spreadsheet file")} accept=".xlsx,.csv,.tsv,.txt,text/csv" onchange={file} hidden /></label>
    <Button icon="pdf" onclick={() => saveFile("Toquebook_import_template.csv", "﻿" + TEMPLATE)}>{tx("Template")}</Button>
  </div>
  <section class="card pad ps">
    <label class="tf"><span>{tx("Or paste the rows from Excel or Google Sheets, with the header row")}</span><textarea bind:value={paste} rows="5" aria-label={tx("Pasted rows")} placeholder="Recipe	Portions	Ingredient	Quantity	Unit"></textarea></label>
    <div><Button small disabled={!paste.trim()} onclick={read}>{tx("Read the rows")}</Button></div>
  </section>
  {#if err}<p class="note bad">{err}</p>{/if}
  {#if drafts}
    <section class="sec"><div class="sec-h"><h2>{drafts.length} {tx(drafts.length === 1 ? "recipe found" : "recipes found")}</h2></div>
      <div class="dl">{#each drafts as d, i}
        <label class="card dr" class:off={!pick[i]}><input type="checkbox" bind:checked={pick[i]} aria-label="Import {d.name}" />
          <span class="dt"><b>{d.name}</b><small>{d.N} {tx("portions")} · {d.ing.length} {tx("ingredients")} · {d.steps.length} {tx("steps")}{have.has(fold(d.name)) ? " · " + tx("already in My recipes") : ""}</small>
            <small class="al">{d.guessed ? tx("Allergens guessed from the names, check them:") : tx("Allergens:")} {d.algs.length ? d.algs.map((a) => tx(ALG[a])).join(", ") : tx("none found")}</small>
            {#if d.warn.length}<small class="w">{d.warn.map((w) => tx(w)).join(" · ")}</small>{/if}</span></label>
      {/each}</div>
      <div class="acts"><Button kind="pri" icon="check" disabled={!nPick} onclick={save}>{tx("Import")} {nPick}</Button></div>
      <p class="note">{tx("They go to My recipes. Open each one to check the allergens and the method, as you would for any tech card.")}</p>
    </section>
  {/if}
</div>
<style>
  .head { margin: 14px 0 10px; display: grid; gap: 6px; }
  .lead { max-width: 640px; }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
  .btnf { display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 18px; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-weight: 600; font-size: 14.5px; cursor: pointer; }
  .btnf.pri { background: var(--ink); color: var(--bg, #fff); }
  .ps { display: grid; gap: 10px; max-width: 760px; }
  .tf { display: grid; gap: 6px; } .tf span { font-size: 12.5px; color: var(--muted); }
  textarea { width: 100%; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 12px 14px; font: 14px/1.4 var(--f-num, monospace); color: var(--ink); resize: vertical; }
  .bad { color: var(--warn); margin-top: 10px; }
  .dl { display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 380px), 1fr)); }
  .dr { display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px; cursor: pointer; }
  .dr.off { opacity: .55; }
  .dr input { width: 20px; height: 20px; margin-top: 2px; accent-color: var(--accent); }
  .dt { display: grid; gap: 3px; min-width: 0; } .dt b { font: 600 15.5px var(--f-display); } .dt small { font-size: 12.5px; color: var(--muted); }
  .dt .al { color: var(--ink-2); } .dt .w { color: var(--warn); }
</style>
