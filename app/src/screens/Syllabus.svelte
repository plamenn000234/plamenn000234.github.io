<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Syllabus map (Learn item 26): where the topics of each unit of City & Guilds L2/L3, the Commis chef standard and
  // CAP Cuisine are taught in Toquebook. A study aid for teachers and cooks, not an accreditation. Data: learn.json "syl".
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import LearnHead from "../ui/LearnHead.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import Seg from "../ui/Seg.svelte";
  import { LD } from "../core/learn";
  import { makePdf } from "../core/files";
  let pi = $state(0);
  const mod = (id: string) => LD.mods.find((m) => m.id === id);
</script>
<LearnLoad>
  <div class="page">
    <a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a>
    <LearnHead crumb={tx("For teachers and schools")} title={tx("Syllabus map")} />
    {#if LD.syl.length}
      {@const p = LD.syl[pi]}
      <p class="lead">{tx("Where the topics of each unit are taught in Toquebook. Use it to plan a course or to revise for an exam.")}</p>
      <div class="sg"><Seg options={LD.syl.map((x) => x.id === "cg2" ? "C&G L2" : x.id === "cg3" ? "C&G L3" : x.id === "commis" ? "Commis chef" : "CAP")} value={pi} onchange={(v: number) => (pi = v)} /></div>
      <section class="card pad st">
        <h2>{p.t}</h2><p class="note">{p.s}</p>
        <ol class="ul">{#each p.u as u}
          <li class:part={!u[3]}><span class="code num">{u[0]}</span><div><b>{u[1]}</b>
            <div class="ms">{#each u[2] as id}{@const m = mod(id)}{#if m}<a href="#m-{m.id}">{m.n}. {m.t}</a>{/if}{/each}</div>
            {#if !u[3]}<small class="gap">{tx("Partly covered.")} {u[4]}</small>{/if}</div></li>
        {/each}</ol>
      </section>
      <div class="acts"><Button kind="pri" icon="pdf" onclick={() => makePdf("Toquebook_syllabus_map.pdf", async () => (await import("../core/printables")).syllabusPdf())}>{tx("Syllabus map PDF")}</Button></div>
      <p class="note dis">{tx("Toquebook is not accredited by City & Guilds, Skills England or the French Ministry of Education. The map shows where the topics of each unit are taught; it does not replace the official specification or its assessments.")}</p>
    {/if}
  </div>
</LearnLoad>
<style>
  .back { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; color: var(--ink-2); margin: 16px 0 4px; padding: 6px 12px 6px 8px; border-radius: 999px; background: var(--surface); box-shadow: var(--sh-1); }
  .lead { margin: 14px 0 10px; font-size: 15px; line-height: 1.5; color: var(--ink-2); max-width: 760px; }
  .sg { display: flex; overflow-x: auto; }
  .st { display: grid; gap: 8px; margin-top: 14px; max-width: 900px; } .st h2 { font-size: 18px; }
  .ul { list-style: none; margin: 6px 0 0; padding: 0; }
  .ul li { display: flex; gap: 12px; padding: 12px 0; box-shadow: inset 0 -1px 0 var(--hair); } .ul li:last-child { box-shadow: none; }
  .code { flex: none; min-width: 64px; font-weight: 700; font-size: 13px; color: var(--accent); padding-top: 2px; }
  .ul li > div { display: grid; gap: 6px; min-width: 0; } .ul b { font-weight: 600; font-size: 15px; line-height: 1.4; }
  .ms { display: flex; flex-wrap: wrap; gap: 6px; } .ms a { font-size: 12.5px; padding: 4px 10px; border-radius: 999px; background: var(--sunk); color: var(--ink); }
  .gap { font-size: 12.5px; color: var(--warn); }
  .acts { display: flex; gap: 8px; margin-top: 14px; }
  .dis { margin: 12px 0 24px; max-width: 760px; }
</style>
