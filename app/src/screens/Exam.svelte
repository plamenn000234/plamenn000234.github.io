<script lang="ts" module>
  // A running attempt stays while the app is open; the day of the attempt is saved at the start,
  // so closing the page does not give a second try today.
  const EX: Record<string, { qs: Q[]; a: Record<number, number>; o: number[][]; end: number; sub: boolean }> = {};
</script>
<script lang="ts">
  import { t as tx, tf, tp } from "../core/i18n.svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import LearnHead from "../ui/LearnHead.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import Empty from "../ui/Empty.svelte";
  import Fuego from "../ui/Fuego.svelte";
  import { fuegoSet } from "../core/fuego.svelte";
  import { LD, type Level, type Q } from "../core/learn";
  import { LP, passed, levelMods, examDraw, examRes, examToday, examStart, submitExam, certPdf, EXAM_N, EXAM_MIN, EXAM_PASS } from "../core/learnProgress.svelte";
  import { makePdf, fileBase } from "../core/files";
  import { toast } from "../core/ui.svelte";
  let { id }: { id: string } = $props();
  // what Fuego wears for each level: commis badge, chef de partie neckerchief, sous-chef toque
  const WEAR: Record<string, number> = { l1: 1, l2: 2, l3: 3 };
  let rev = $state(0), now = $state(Date.now());
  $effect(() => { const t = setInterval(() => { now = Date.now(); const s = EX[id]; if (s && !s.sub && now >= s.end) finish(); }, 1000); return () => clearInterval(t); });
  const mix = (n: number) => { const a = [...Array(n).keys()]; for (let k = n - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [a[k], a[r]] = [a[r], a[k]]; } return a; };
  function start(lv: Level) {
    const qs = examDraw(lv); examStart(lv.id);
    EX[lv.id] = { qs, a: {}, o: qs.map((q) => mix(q.x[1].length)), end: Date.now() + EXAM_MIN * 6e4, sub: false };
    now = Date.now(); rev++; window.scrollTo(0, 0);
  }
  function pick(i: number, j: number) { const s = EX[id]; if (!s || s.sub) return; s.a[i] = j; rev++; }
  function finish() { const s = EX[id]; if (!s || s.sub) return; s.sub = true; submitExam(id, s.qs, s.a); rev++; window.scrollTo({ top: 0, behavior: "smooth" }); }
  function cert(lv: Level) {
    LP.v.name = LP.v.name.trim(); LP.save();
    if (!LP.v.name) { toast.show(tx("Add your name first")); (document.getElementById("cert-name") as HTMLInputElement)?.focus(); return; }
    makePdf("Certificate_" + fileBase(LP.v.name) + "_Level_" + lv.id.replace(/\D/g, "") + ".pdf", () => certPdf("lv:" + lv.id));
  }
  const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
</script>
<LearnLoad>
  {@const lv = LD.lv.find((x) => x.id === id && x.t)}
  <div class="page">
    {#if !lv}<a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a><Empty art="search" title={tx("Exam not found")}><a href="#learn">{tx("Back to Learn")}</a></Empty>
    {:else}
      {@const ms = levelMods(lv)}{@const np = ms.filter((m) => passed(m.id)).length}{@const r = examRes(lv.id)}{@const s = rev >= 0 && EX[lv.id] ? { ...EX[lv.id], rev } : undefined}
      <a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a>
      <LearnHead crumb={tx("Level exam")} title={tp(lv.t)} stats={[[tx("Questions"), EXAM_N], [tx("Time"), EXAM_MIN + " min"], [tx("Pass mark"), EXAM_PASS + "%"], [tx("Best score"), r && (r.best || r.pass) ? r.best + "%" : "–"]]} />
      <div class="xb">
        {#if !s}
          <section class="card pad intro">
            <p>{tx("One exam for the whole level:")} {EXAM_N} {tx("questions from all")} {ms.length} {tx("modules, drawn new for every attempt.")} {EXAM_MIN} {tx("minutes, one attempt a day. Wrong answers go to Repeat mistakes.")}</p>
            <ul class="mods">{#each ms as m}<li class:ok={passed(m.id)}>{#if passed(m.id)}<Icon name="check" size={14} />{:else}<i class="d"></i>{/if}{m.n}. {m.t}</li>{/each}</ul>
            {#if np < ms.length}<p class="note">{np} {tx("of")} {ms.length} {tx("module tests passed. Best taken after all of them.")}</p>{/if}
            {#if r?.pass}<p class="okl">{tx("Passed")} · {r.best}%</p>{/if}
            {#if examToday(lv.id)}<p class="note">{tx("You took this exam today. Next attempt tomorrow.")}</p>
            {:else}<div><Button kind="pri" icon="timer" onclick={() => start(lv)}>{tx("Start the exam")}</Button></div>{/if}
          </section>
        {:else}
          {@const n = s.qs.length}{@const ok = s.qs.filter((x, i) => s.a[i] === x.x[2]).length}{@const sc = Math.round((ok / n) * 100)}{@const pass = sc >= EXAM_PASS}{@const left = s.end - now}{@const na = Object.keys(s.a).length}
          {#if s.sub}
            <div class="res" class:pass class:fz={fuegoSet.v.on}>{#if fuegoSet.v.on}<Fuego size={52} mood={pass ? 0 : 1} cue={pass ? "proud" : undefined} rank={pass ? WEAR[lv.id] ?? 1 : 0} />{/if}<div><b>{sc}% · {tf("{0} of {1} correct", ok, n)}</b><p>{pass ? tx("Level passed. Yes, chef! Add your name for the level certificate.") : tf("Below {0}%. Repeat the mistakes and the weak modules, then try again tomorrow.", EXAM_PASS)}</p></div></div>
          {:else}
            <div class="tm" class:low={left < 5 * 6e4} role="timer" aria-label={tx("Time left")}><b class="num">{mmss(left)}</b><span>{tf("{0} of {1} answered", na, n)}</span><i style="width:{Math.max(0, left / (EXAM_MIN * 6e4)) * 100}%"></i></div>
          {/if}
          {#if s.sub && pass}
            <div class="cf card pad"><label class="tf"><span>{tx("Name on the certificate")}</span><input id="cert-name" bind:value={LP.v.name} onchange={() => LP.save()} placeholder={tx("Your full name")} autocomplete="name" /></label><Button kind="pri" icon="pdf" onclick={() => cert(lv)}>{tx("Certificate PDF")}</Button></div>
          {/if}
          <ol class="qz">
            {#each s.qs as { x, m }, i}
              <li class="card"><small>{tx("Module")} {m.n} · {m.t}</small><p>{x[0]}</p><div class="opts">
                {#each s.o[i] as j}<button class:sel={s.a[i] === j} class:right={s.sub && j === x[2]} class:wrong={s.sub && s.a[i] === j && j !== x[2]} aria-pressed={s.a[i] === j} disabled={s.sub} onclick={() => pick(i, j)}>{x[1][j]}</button>{/each}
              </div></li>
            {/each}
          </ol>
          <div class="foot">
            {#if s.sub}<Button kind="pri" href="#learn">{tx("Back to Learn")}</Button>
            {:else}<span class="note">{na < n ? tf("{0} unanswered count as wrong", n - na) : tx("All answered")}</span><Button kind="pri" onclick={finish}>{tx("Finish the exam")}</Button>{/if}
          </div>
        {/if}
        {#if !s && r?.pass}
          <div class="cf card pad"><label class="tf"><span>{tx("Name on the certificate")}</span><input id="cert-name" bind:value={LP.v.name} onchange={() => LP.save()} placeholder={tx("Your full name")} autocomplete="name" /></label><Button kind="pri" icon="pdf" onclick={() => cert(lv)}>{tx("Certificate PDF")}</Button></div>
        {/if}
      </div>
    {/if}
  </div>
</LearnLoad>
<style>
  .xb { display: grid; gap: 14px; margin-top: 18px; }
  .intro { display: grid; gap: 12px; } .intro > p:first-child { font-size: 15px; line-height: 1.5; }
  .mods { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; font-size: 13.5px; color: var(--ink-2); }
  .mods li { display: flex; align-items: center; gap: 8px; } .mods li.ok { color: var(--ok); } .mods :global(svg) { flex: none; } .d { width: 14px; height: 14px; flex: none; display: grid; place-items: center; } .d::after { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--muted); }
  .okl { font-weight: 700; color: var(--ok); }
  .tm { position: sticky; top: 8px; z-index: 5; display: flex; align-items: baseline; gap: 12px; padding: 12px 16px 16px; border-radius: var(--r-m); background: var(--hero); color: var(--hero-ink); box-shadow: var(--sh-2); overflow: hidden; }
  .tm b { font: 700 24px var(--f-num); letter-spacing: -.02em; } .tm span { font-size: 13px; color: var(--hero-muted); }
  .tm i { position: absolute; left: 0; bottom: 0; height: 4px; background: var(--accent); transition: width 1s linear; }
  .tm.low b { color: #FF9A5C; }
  @media (prefers-reduced-motion: reduce) { .tm i { transition: none; } }
  .res { padding: 16px 18px; border-radius: var(--r); background: var(--accent-soft); } .res.pass { background: var(--ok-soft); }
  .res b { font-size: 18px; } .res p { margin-top: 4px; font-size: 14px; color: var(--ink-2); }
  .res.fz { display: flex; align-items: center; gap: 12px; padding-left: 8px; }
  .cf { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; } .cf .tf { flex: 1 1 220px; }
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
</style>
