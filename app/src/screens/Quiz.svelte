<script lang="ts" module>
  // One question on the screen, the right answer at once, all of them in a list at the end. An unfinished test waits on the
  // device (cs-quiz), so a call or a closed app does not lose it.
  // Each attempt draws its questions from the module bank (test questions + lesson checks).
  type Run = { qs: Q[]; a: Record<number, number>; sub: boolean; o: number[][]; at: number };
  const QA: Record<string, Run> = {}, KEEP = "cs-quiz";
  function keep(id: string, s: Run) { try { if (s.sub) localStorage.removeItem(KEEP); else localStorage.setItem(KEEP, JSON.stringify({ id, q: s.qs.map((x) => x.k), a: s.a, o: s.o, at: s.at })); } catch {} }
  function kept(id: string, B: Q[]): Run | null {
    try { const v = JSON.parse(localStorage.getItem(KEEP) || "null"); if (v?.id !== id || !Object.keys(v.a).length) return null; const qs = v.q.map((k: string) => B.find((x) => x.k === k)); return qs.every((x: Q | undefined, i: number) => x && x.x[1].length === v.o[i].length) ? { qs, a: v.a, o: v.o, at: v.at, sub: false } : null; } catch { return null; }
  }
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
  import { haptic, toast } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  let { id }: { id: string } = $props();
  let rev = $state(0);
  $effect(() => {
    const q = router.route.q; if (!q.get("by")) return;
    untrack(() => { const by = takeTask("quiz", id, q); router.swap("#quiz-" + id); if (by) toast.show(tf("{0} sent you this test", by)); });
  });
  function st(m: Module) {
    if (!QA[m.id]) { const B = modQs(m), was = kept(m.id, B); if (was) return (QA[m.id] = was); const qs = mix(B.length).slice(0, TEST_N).map((i) => B[i]); QA[m.id] = { qs, a: {}, sub: false, o: qs.map((q) => mix(q.x[1].length)), at: 0 }; }
    return QA[m.id];
  }
  function pick(m: Module, i: number, j: number) { const s = st(m); if (s.sub || s.a[i] != null) return; s.a[i] = j; haptic(j === s.qs[i].x[2] ? 8 : 20); keep(m.id, s); rev++; }
  function next(m: Module) { const s = st(m); if (s.at + 1 >= s.qs.length) { check(m); return; } s.at++; keep(m.id, s); rev++; }
  function check(m: Module) { const s = st(m); s.sub = true; keep(m.id, s); submitQuiz(m, s.qs, s.a); rev++; window.scrollTo({ top: 0, behavior: "smooth" }); }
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
    {#if !m}<a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a><Empty art="search" title={tx("Test not found")}><a href="#learn">{tx("Back to Learn")}</a></Empty>
    {:else}
      {@const s = { ...st(m), rev }}{@const n = s.qs.length}{@const bank = modQs(m).length}{@const ok = s.qs.filter((x, i) => s.a[i] === x.x[2]).length}{@const sc = Math.round((ok / n) * 100)}{@const pass = sc >= 80}{@const q = LP.v.quiz[m.id]}
      <a class="back" href="#m-{m.id}"><Icon name="back" size={16} />{m.t}</a>
      {#if s.sub || !s.at}<LearnHead crumb="{tx("Module")} {m.n} · {tx("Test")}" title={m.t} stats={[[tx("Questions"), bank > n ? n + " " + tx("of") + " " + bank : n], [tx("Pass mark"), "80%"], [tx("Best score"), q ? q.best + "%" : "–"]]} />{/if}
      <div class="qb">
        <Assign k={"q:" + m.id} mode="banner" />
        {#if s.sub}<div class="res" class:pass class:fz={fuegoSet.v.on}>{#if fuegoSet.v.on}<Fuego size={48} mood={pass ? 0 : 1} cue={pass ? "celebrate" : undefined} />{/if}<div><b>{sc}% · {tf("{0} of {1} correct", ok, n)}</b><p>{tx(pass ? "Passed. Yes, chef! Add your name for the certificate." : "Below 80%. Review the lessons and try again. Wrong answers go to Repeat mistakes.")}</p></div></div>{/if}
        {#if s.sub ? pass : q?.pass}
          <div class="cf card pad"><label class="tf"><span>{tx("Name on the certificate")}</span><input id="cert-name" bind:value={LP.v.name} onchange={() => LP.save()} placeholder={tx("Your full name")} autocomplete="name" /></label><Button kind="pri" icon="pdf" onclick={() => cert(m)}>{tx("Certificate PDF")}</Button></div>
        {/if}
        {#if !s.sub}{@const x = s.qs[s.at].x}{@const a = s.a[s.at]}{@const les = s.qs[s.at].l}
        {#key s.at}<section class="card one" aria-live="polite">
          <p class="cnt num">{tx("Question")} {s.at + 1} {tx("of")} {n}</p>
          <div class="dots" aria-hidden="true">{#each s.qs as y, i (i)}<i class:ok={s.a[i] === y.x[2]} class:no={s.a[i] != null && s.a[i] !== y.x[2]} class:now={i === s.at}></i>{/each}</div>
          <h2>{x[0]}</h2>
          <div class="opts">{#each s.o[s.at] as j (j)}<button class:right={a != null && j === x[2]} class:wrong={a === j && j !== x[2]} disabled={a != null} onclick={() => pick(m, s.at, j)}><span>{x[1][j]}</span>{#if a != null && j === x[2]}<Icon name="check" size={20} />{:else if a === j}<Icon name="close" size={20} />{/if}</button>{/each}</div>
          {#if a != null}<div class="nx"><p>{#if a === x[2]}<b>{tx("Right.")}</b>{:else}<b>{tx("Not this one.")}</b>{#if les}{" "}{tx("It is in the lesson")} <a href="#l-{les.id}">{les.t}</a>.{/if}{/if}</p>
            <Button kind="pri" onclick={() => next(m)}>{tx(s.at + 1 < n ? "Next question" : "See the result")}</Button></div>{/if}
        </section>{/key}
        {:else}<ol class="qz">
          {#each s.qs as { x }, i}
            <li class="card"><p>{x[0]}</p><div class="opts">
              {#each s.o[i] as j}<button class:sel={s.a[i] === j} class:right={s.sub && j === x[2]} class:wrong={s.sub && s.a[i] === j && j !== x[2]} aria-pressed={s.a[i] === j} disabled={s.sub} onclick={() => pick(m, i, j)}>{x[1][j]}</button>{/each}
            </div></li>
          {/each}
        </ol>
        <div class="foot"><Button icon="today" onclick={() => reset(m)}>{tx("Try again")}</Button><Button kind="pri" href="#learn">{tx("Back to Learn")}</Button>
        </div>{/if}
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
  .one, .qz { max-width: 760px; } .one { padding: 18px 18px 20px; display: grid; gap: 14px; animation: in .22s var(--ease-out); } @keyframes in { from { opacity: 0; transform: translateX(14px); } } @media (prefers-reduced-motion: reduce) { .one { animation: none; } }
  .cnt { font-size: 14px; color: var(--muted); } .dots { display: flex; gap: 4px; } .dots i { flex: 1; height: 6px; border-radius: 3px; background: var(--sunk); } .dots .now { background: var(--ink-2); } .dots .ok { background: var(--ok); } .dots .no { background: var(--warn); }
  .one h2 { font-size: 22px; line-height: 1.25; margin: 2px 0 4px; } .one .opts button { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 54px; font-size: 16px; }
  .nx { display: grid; gap: 14px; } .nx p { font-size: 15.5px; line-height: 1.45; } .nx a { color: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; } .nx :global(.btn) { min-height: 52px; font-size: 16px; }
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
