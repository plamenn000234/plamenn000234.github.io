<script lang="ts" module>
  // Answers stay while the app is open, like in 2.x, so leaving the test does not lose them.
  // Each attempt draws its questions from the module bank (test questions + lesson checks).
  const QA: Record<string, { qs: Q[]; a: Record<number, number>; sub: boolean; o: number[][] }> = {};
  const mix = (n: number) => { const a = [...Array(n).keys()]; for (let k = n - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [a[k], a[r]] = [a[r], a[k]]; } return a; };
</script>
<script lang="ts">
  import { t as tx, tf } from "../core/i18n.svelte";
  import { untrack } from "svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import LearnHead from "../ui/LearnHead.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import Assign from "../ui/Assign.svelte";
  import Empty from "../ui/Empty.svelte";
  import Fuego from "../ui/Fuego.svelte";
  import { fuegoSet } from "../core/fuego.svelte";
  import { LD, modQs, TEST_N, type Module, type Q } from "../core/learn";
  import { LP, submitQuiz, takeTask, certPdf } from "../core/learnProgress.svelte";
  import { makePdf, fileBase } from "../core/files";
  import { toast } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  let { id }: { id: string } = $props();
  let rev = $state(0);
  $effect(() => {
    const q = router.route.q; if (!q.get("by")) return;
    untrack(() => { const by = takeTask("quiz", id, q); router.swap("#quiz-" + id); if (by) toast.show(tf("{0} sent you this test", by)); });
  });
  function st(m: Module) {
    if (!QA[m.id]) { const B = modQs(m); const qs = mix(B.length).slice(0, TEST_N).map((i) => B[i]); QA[m.id] = { qs, a: {}, sub: false, o: qs.map((q) => mix(q.x[1].length)) }; }
    return QA[m.id];
  }
  function pick(m: Module, i: number, j: number) { const s = st(m); if (s.sub) return; s.a[i] = j; rev++; }
  function check(m: Module) { const s = st(m); s.sub = true; submitQuiz(m, s.qs, s.a); rev++; window.scrollTo({ top: 0, behavior: "smooth" }); }
  function reset(m: Module) { delete QA[m.id]; rev++; window.scrollTo(0, 0); }
  function cert(m: Module) {
    LP.v.name = LP.v.name.trim(); LP.save();
    if (!LP.v.name) { toast.show(tx("Add your name first")); (document.getElementById("cert-name") as HTMLInputElement)?.focus(); return; }
    makePdf("Certificate_" + fileBase(LP.v.name) + "_Module_" + m.n + ".pdf", () => certPdf(m.id));
  }
</script>
<LearnLoad>
  {@const m = LD.mods.find((x) => x.id === id)}
  <div class="page">
    {#if !m}<a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a><Empty title={tx("Test not found")}><a href="#learn">{tx("Back to Learn")}</a></Empty>
    {:else}
      {@const s = { ...st(m), rev }}{@const n = s.qs.length}{@const bank = modQs(m).length}{@const ok = s.qs.filter((x, i) => s.a[i] === x.x[2]).length}{@const sc = Math.round((ok / n) * 100)}{@const pass = sc >= 80}{@const q = LP.v.quiz[m.id]}
      <a class="back" href="#m-{m.id}"><Icon name="back" size={16} />{m.t}</a>
      <LearnHead crumb="{tx("Module")} {m.n} · {tx("Test")}" title={m.t} stats={[[tx("Questions"), bank > n ? n + " " + tx("of") + " " + bank : n], [tx("Pass mark"), "80%"], [tx("Best score"), q ? q.best + "%" : "–"]]} />
      <div class="qb">
        <Assign k={"q:" + m.id} mode="banner" />
        {#if s.sub}<div class="res" class:pass class:fz={fuegoSet.v.on}>{#if fuegoSet.v.on}<Fuego size={48} mood={pass ? 0 : 1} cue={pass ? "celebrate" : undefined} />{/if}<div><b>{sc}% · {tf("{0} of {1} correct", ok, n)}</b><p>{tx(pass ? "Passed. Yes, chef! Add your name for the certificate." : "Below 80%. Review the lessons and try again. Wrong answers go to Repeat mistakes.")}</p></div></div>{/if}
        {#if s.sub ? pass : q?.pass}
          <div class="cf card pad"><label class="tf"><span>{tx("Name on the certificate")}</span><input id="cert-name" bind:value={LP.v.name} onchange={() => LP.save()} placeholder={tx("Your full name")} autocomplete="name" /></label><Button kind="pri" icon="pdf" onclick={() => cert(m)}>{tx("Certificate PDF")}</Button></div>
        {/if}
        <ol class="qz">
          {#each s.qs as { x }, i}
            <li class="card"><p>{x[0]}</p><div class="opts">
              {#each s.o[i] as j}<button class:sel={s.a[i] === j} class:right={s.sub && j === x[2]} class:wrong={s.sub && s.a[i] === j && j !== x[2]} aria-pressed={s.a[i] === j} disabled={s.sub} onclick={() => pick(m, i, j)}>{x[1][j]}</button>{/each}
            </div></li>
          {/each}
        </ol>
        <div class="foot">
          {#if s.sub}<Button icon="today" onclick={() => reset(m)}>{tx("Try again")}</Button><Button kind="pri" href="#learn">{tx("Back to Learn")}</Button>
          {:else}<span class="note">{tf("{0} of {1} answered", Object.keys(s.a).length, n)}</span><Button kind="pri" disabled={Object.keys(s.a).length < n} onclick={() => check(m)}>{tx("Check answers")}</Button>{/if}
        </div>
      </div>
    {/if}
  </div>
</LearnLoad>
<style>
  .qb { display: grid; gap: 14px; margin-top: 18px; }
  .res { padding: 16px 18px; border-radius: var(--r); background: var(--accent-soft); } .res.pass { background: var(--ok-soft); }
  .res b { font-size: 18px; } .res p { margin-top: 4px; font-size: 14px; color: var(--ink-2); }
  .res.fz { display: flex; align-items: center; gap: 12px; padding-left: 8px; }
  .cf { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; } .cf .tf { flex: 1 1 220px; }
  .qz { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; counter-reset: q; }
  .qz li { padding: 16px; counter-increment: q; }
  .qz p { font-weight: 600; font-size: 15.5px; margin-bottom: 10px; } .qz p::before { content: counter(q) ". "; color: var(--muted); }
  .opts { display: grid; gap: 8px; }
  .opts button { text-align: left; padding: 11px 14px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: var(--ink); font-size: 14.5px; line-height: 1.4; }
  .opts button.sel { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .opts button.right { background: var(--ok-soft); box-shadow: inset 0 0 0 2px var(--ok); }
  .opts button.wrong { background: var(--accent-soft); box-shadow: inset 0 0 0 2px var(--warn); }
  .opts button:disabled { cursor: default; opacity: 1; }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 8px 0; flex-wrap: wrap; }
</style>
