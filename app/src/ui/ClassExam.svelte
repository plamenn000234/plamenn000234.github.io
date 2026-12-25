<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // A class exam for a student: the teacher's modules, number of questions and minutes. One attempt: the answers are saved
  // as they are picked and the timer keeps running when the page is closed; at the end the score goes to the teacher.
  import Icon from "./Icon.svelte";
  import Button from "./Button.svelte";
  import { LD } from "../core/learn";
  import { classExamQs, cexOf, cexStart, cexPick, cexSubmit, shuf, EXAM_PASS } from "../core/learnProgress.svelte";
  import { pushProgress, loadClasses, type Assign } from "../core/classes";
  import { withF } from "../core/region";
  import { iso } from "../core/week";
  let { cid, a }: { cid: string; a: Assign } = $props();
  const xid = $derived(a.m.slice(2)), k = $derived(cid + ":" + xid);
  const qs = $derived(classExamQs(a.mods || [], a.n || 20, cid + ":" + xid));
  const mods = $derived((a.mods || []).map((id) => LD.mods.find((m) => m.id === id)).filter((m) => !!m));
  let rev = $state(0), now = $state(Date.now());
  const send = () => loadClasses().then(pushProgress).catch(() => {});
  function finish() { cexSubmit(k, qs); rev++; send(); window.scrollTo({ top: 0, behavior: "smooth" }); }
  $effect(() => { const t = setInterval(() => { now = Date.now(); const e = cexOf(k); if (e && !e.at && now >= e.end) finish(); }, 1000); return () => clearInterval(t); });
  // an attempt whose time ran out while the page was closed is marked at once
  $effect(() => { const e = cexOf(k); if (e && !e.at && Date.now() >= e.end && qs.length) finish(); });
  function start() { cexStart(k, a.min || 20); now = Date.now(); rev++; window.scrollTo(0, 0); }
  function pick(i: number, j: number) { cexPick(k, i, j); rev++; }
  const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const late = $derived(!!a.due && a.due < iso(new Date()));
</script>
{#key rev}{@const e = cexOf(k)}
<div class="xb">
  <div class="hd card pad"><p class="eyebrow">{tx("Class exam")}</p><h2>{a.t || tx("Class exam")}</h2>
    <p class="meta">{qs.length} {tx("questions")} · {a.min} min{a.due ? " · " + tx("due") + " " + a.due : ""}</p></div>
  {#if !e}
    <section class="card pad intro">
      <p>{tx("One attempt. The timer starts when you press Start and keeps running if you leave the page. Unanswered questions count as wrong. Your teacher sees the score.")}</p>
      <ul class="mods">{#each mods as m}<li><i class="d"></i>{m!.n}. {m!.t}</li>{/each}</ul>
      {#if late}<p class="lt">{tx("Past the due date. You can still take it.")}</p>{/if}
      <div><Button kind="pri" icon="timer" onclick={start}>{tx("Start the exam")}</Button></div>
    </section>
  {:else}
    {@const n = qs.length}{@const sub = !!e.at}{@const left = e.end - now}{@const na = Object.keys(e.a).length}
    {#if sub}
      {@const ok = n - (e.w?.length || 0)}
      <div class="res" class:pass={(e.s || 0) >= EXAM_PASS}><b>{e.s}% · {ok} {tx("of")} {n} {tx("correct")}</b><p>{tx("Sent to your teacher. Wrong answers are in Repeat mistakes.")}</p></div>
    {:else}
      <div class="tm" class:low={left < 3 * 6e4} role="timer" aria-label={tx("Time left")}><b class="num">{mmss(left)}</b><span>{na} {tx("of")} {n} {tx("answered")}</span><i style="width:{Math.max(0, left / ((a.min || 20) * 6e4)) * 100}%"></i></div>
    {/if}
    <ol class="qz">
      {#each qs as { x, m }, i}
        <li class="card"><small>{tx("Module")} {m.n} · {m.t}</small><p>{withF(x[0])}</p><div class="opts">
          {#each shuf(x[1].length, k + i) as j}<button class:sel={e.a[i] === j} class:right={sub && j === x[2]} class:wrong={sub && e.a[i] === j && j !== x[2]} aria-pressed={e.a[i] === j} disabled={sub} onclick={() => pick(i, j)}>{withF(x[1][j])}</button>{/each}
        </div></li>
      {/each}
    </ol>
    {#if !sub}<div class="foot"><span class="note">{na < n ? n - na + " " + tx("unanswered count as wrong") : tx("All answered")}</span><Button kind="pri" onclick={finish}>{tx("Finish the exam")}</Button></div>{/if}
  {/if}
  <a class="bk" href="#class-{cid}"><Icon name="back" size={16} />{tx("Back to the class")}</a>
</div>
{/key}
<style>
  .xb { display: grid; gap: 14px; margin-top: 14px; max-width: 900px; }
  .hd { display: grid; gap: 4px; } .hd h2 { font-size: 22px; } .meta { font-size: 14px; color: var(--muted); }
  .intro { display: grid; gap: 12px; } .intro > p:first-child { font-size: 15px; line-height: 1.5; }
  .mods { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; font-size: 13.5px; color: var(--ink-2); }
  .mods li { display: flex; align-items: center; gap: 8px; } .d { width: 14px; height: 14px; flex: none; display: grid; place-items: center; } .d::after { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--muted); }
  .lt { font-size: 13.5px; font-weight: 600; color: var(--warn); }
  .tm { position: sticky; top: 8px; z-index: 5; display: flex; align-items: baseline; gap: 12px; padding: 12px 16px 16px; border-radius: var(--r-m); background: var(--hero); color: var(--hero-ink); box-shadow: var(--sh-2); overflow: hidden; }
  .tm b { font: 700 24px var(--f-num); letter-spacing: -.02em; } .tm span { font-size: 13px; color: var(--hero-muted); }
  .tm i { position: absolute; left: 0; bottom: 0; height: 4px; background: var(--accent); transition: width 1s linear; }
  .tm.low b { color: #FF9A5C; }
  @media (prefers-reduced-motion: reduce) { .tm i { transition: none; } }
  .res { padding: 16px 18px; border-radius: var(--r); background: var(--accent-soft); } .res.pass { background: var(--ok-soft); }
  .res b { font-size: 18px; } .res p { margin-top: 4px; font-size: 14px; color: var(--ink-2); }
  .qz { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; counter-reset: q; }
  .qz li { padding: 16px; counter-increment: q; } .qz small { display: block; font-size: 12px; color: var(--muted); margin-bottom: 4px; }
  .qz p { font-weight: 600; font-size: 15.5px; margin-bottom: 10px; } .qz p::before { content: counter(q) ". "; color: var(--muted); }
  .opts { display: grid; gap: 8px; }
  .opts button { text-align: left; padding: 11px 14px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: var(--ink); font-size: 14.5px; line-height: 1.4; }
  .opts button.sel { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .opts button.right { background: var(--ok-soft); box-shadow: inset 0 0 0 2px var(--ok); }
  .opts button.wrong { background: var(--accent-soft); box-shadow: inset 0 0 0 2px var(--warn); }
  .opts button:disabled { cursor: default; opacity: 1; }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 8px 0; flex-wrap: wrap; }
  .bk { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; color: var(--ink-2); }
</style>
