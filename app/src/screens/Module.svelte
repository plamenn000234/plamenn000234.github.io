<script lang="ts">
  import { t as tx, tp } from "../core/i18n.svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import LearnHead from "../ui/LearnHead.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import Assign from "../ui/Assign.svelte";
  import Empty from "../ui/Empty.svelte";
  import Dish from "../ui/Dish.svelte";
  import { lessonArt } from "../core/cardArt";
  import { LD, levelOf, modQs, TEST_N } from "../core/learn";
  import { LP, modDone, certPdf } from "../core/learnProgress.svelte";
  import { makePdf, fileBase } from "../core/files";
  import { toast } from "../core/ui.svelte";
  let { id }: { id: string } = $props();
  function cert(m: { id: string; n: number }) {
    if (!LP.v.name) { toast.show(tx("Add your name on the test page first")); location.hash = "#quiz-" + m.id; return; }
    makePdf("Certificate_" + fileBase(LP.v.name) + "_Module_" + m.n + ".pdf", () => certPdf(m.id));
  }
</script>
<div class="page">
  <a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a>
  <LearnLoad>
    {@const m = LD.mods.find((x) => x.id === id)}
    {#if !m}<Empty page art="search" title={tx("Module not found")}><a href="#learn">{tx("Back to Learn")}</a></Empty>
    {:else}
      {@const d = modDone(m)}{@const q = LP.v.quiz[m.id]}{@const nx = m.L.find((l) => !LP.v.done[l.id]) || m.L[0]}
      <LearnHead ic={m.id} crumb="{levelOf(m.id)?.t ? tp(levelOf(m.id)?.t || '').split(' · ')[0] + ' · ' : ''}{tx("Module")} {m.n} · {m.L.length} {tx("lessons")}" title={m.t} stats={[[tx("Lessons done"), d + " " + tx("of") + " " + m.L.length], [tx("Questions"), Math.min(TEST_N, modQs(m).length)], [tx("Best score"), q ? q.best + "%" : "–"]]}>
        <Button kind="pri" href="#l-{nx.id}" icon="cap">{tx(d ? (d === m.L.length ? "Review lessons" : "Continue") : "Start module")}</Button>
        <Button href="#quiz-{m.id}" icon="learn-quiz">{tx("Take the test")}</Button>
        {#if q?.pass}<Button icon="pdf" onclick={() => cert(m)}>{tx("Certificate")}</Button>{/if}
        <Button icon="pdf" onclick={() => makePdf("Paper_test_Module_" + m.n + ".pdf", async () => (await import("../core/printables")).moduleTestPdf(m))}>{tx("Paper test")}</Button>
      </LearnHead>
      <div class="asg"><Assign k={"q:" + m.id} /></div>
      <ol class="ls group">
        {#each m.L as l, i}{@const ok = !!LP.v.done[l.id]}
          <li><a href="#l-{l.id}" class:ok><span class="pic"><Dish kind="" art={lessonArt(l.id)} size={56} />{#if ok}<span class="n"><Icon name="check" size={13} /></span>{/if}</span><span class="t"><small class="no">{tx("Lesson")} {i + 1}{#if ok}{" · " + tx("Done")}{/if}</small><b>{l.t}</b><small>{l.k}</small>{#if l.d || l.pr && LP.v.prac?.[l.id]?.by}<span class="tg">{#if l.d}<i>{tx("In depth")}</i>{/if}{#if LP.v.prac?.[l.id]?.by}<i class="sg">{tx("Signed off")}</i>{/if}</span>{/if}</span>{#if l.tool}<Icon name="calc" size={18} />{/if}<Icon name="fwd" size={16} /></a></li>
        {/each}
      </ol>
    {/if}
  </LearnLoad>
</div>
<style>
  .asg { margin: 14px 0; }
  .ls { list-style: none; margin: 0; padding: 0; }
  .ls a { display: flex; align-items: center; gap: 14px; padding: 12px 6px 12px 2px; color: var(--ink); }
  .pic { position: relative; flex: none; } .n { position: absolute; right: -4px; bottom: -2px; width: 20px; height: 20px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 0 2px var(--bg); display: grid; place-items: center; } .ls .n :global(svg) { color: #fff; }
  .t .no { font-size: 12px; font-weight: 600; } .ok .no { color: var(--ok); }
  .t { flex: 1; min-width: 0; display: grid; gap: 2px; } .t b { font-size: 15.5px; font-weight: 600; } .t small { font-size: 12.5px; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .tg { display: flex; gap: 6px; margin-top: 4px; } .tg i { font-style: normal; font-size: 11px; font-weight: 700; color: var(--accent); background: var(--accent-soft); padding: 2px 7px; border-radius: var(--r-c); } .tg i.sg { color: var(--ok); background: var(--ok-soft); }
  .ls a :global(svg) { color: var(--muted); flex: none; }
</style>
