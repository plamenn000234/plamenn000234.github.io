<script lang="ts">
  // The paper of an exam (level exam and class exam): one question on the screen, all the numbers above it, so a question can be
  // left open and found again. No marks before the end. After it: what was wrong first, each with the reason.
  import { t as tx, tf } from "../core/i18n.svelte";
  import { withF } from "../core/region";
  import type { Q } from "../core/learn";
  import { holdFocus } from "../core/arrive";
  import Button from "./Button.svelte";
  import Seg from "./Seg.svelte";
  let { qs, order, a, sub, onpick, onfinish }: { qs: Q[]; order: (i: number) => number[]; a: Record<number, number>; sub: boolean; onpick: (i: number, j: number) => void; onfinish: () => void } = $props();
  const first = () => { const i = qs.findIndex((_, k) => a[k] == null); return i < 0 ? 0 : i; };
  let at = $state(first()), show = $state(0), box = $state<HTMLElement>();
  const n = $derived(qs.length), na = $derived(Object.keys(a).length), cur = $derived(qs[at]);
  const wrong = $derived(qs.map((_, i) => i).filter((i) => a[i] !== qs[i].x[2]));
  const list = $derived(show === 0 && wrong.length ? wrong : qs.map((_, i) => i));
  function go(i: number) { holdFocus("main .one h2"); at = Math.max(0, Math.min(n - 1, i)); const t = (box?.getBoundingClientRect().top ?? 0) - 150; if (t < 0) scrollBy({ top: t, behavior: "instant" }); }
</script>
{#if !sub}
  <nav class="nums" bind:this={box} aria-label={tx("Questions")}>{#each qs as q, i (q.k)}<button class:an={a[i] != null} aria-current={i === at ? "true" : undefined} aria-label="{tx('Question')} {i + 1}{a[i] != null ? ', ' + tx('answered') : ''}" onclick={() => go(i)}>{i + 1}</button>{/each}</nav>
  {#key at}<section class="card pad one" aria-live="polite">
    <p class="from">{tx("Question")} {at + 1} {tx("of")} {n} · {cur.m.t}</p>
    <h2>{withF(cur.x[0])}</h2>
    <div class="opts">{#each order(at) as j (j)}<button class:sel={a[at] === j} aria-pressed={a[at] === j} onclick={() => onpick(at, j)}>{withF(cur.x[1][j])}</button>{/each}</div>
    <div class="nx"><Button icon="back" disabled={at === 0} onclick={() => go(at - 1)}>{tx("Back")}</Button>{#if at + 1 < n}<Button kind="pri" onclick={() => go(at + 1)}>{tx("Next question")}</Button>{/if}</div>
  </section>{/key}
  <div class="foot"><span class="note">{na < n ? tf("{0} unanswered count as wrong", n - na) : tx("All answered")}</span><Button kind={na === n || at + 1 === n ? "pri" : "line"} onclick={onfinish}>{tx("Finish the exam")}</Button></div>
{:else}
  {#if wrong.length}<Seg options={[tf("Wrong: {0}", wrong.length), tf("All: {0}", n)]} bind:value={show} />{/if}
  <ol class="qz">{#each list as i (i)}{@const { x, m } = qs[i]}
    <li class="card"><small>{i + 1}. {m.t}</small><p>{withF(x[0])}</p>
      <ul>{#each order(i) as j (j)}{#if j === x[2] || a[i] === j}<li class:right={j === x[2]} class:wrong={j !== x[2]}>{withF(x[1][j])}</li>{/if}{/each}{#if a[i] == null}<li class="wrong">{tx("No answer")}</li>{/if}</ul>
      {#if x[3]}<p class="why">{withF(x[3])}</p>{/if}</li>{/each}</ol>
{/if}
<style>
  .nums { display: grid; grid-template-columns: repeat(auto-fill, minmax(40px, 1fr)); gap: 6px; max-width: 760px; }
  .nums button { height: 40px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: var(--muted); font: 600 14px var(--f-num); }
  .nums .an { background: var(--ink); color: var(--bg); } .nums [aria-current] { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--accent); }
  .one { max-width: 760px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; animation: in .2s var(--ease-out); } @keyframes in { from { opacity: 0; transform: translateX(12px); } } @media (prefers-reduced-motion: reduce) { .one { animation: none; } }
  .from { font-size: 13.5px; color: var(--muted); } h2 { font-size: 21px; line-height: 1.28; }
  .opts { display: grid; gap: 8px; }
  .opts button { min-height: 54px; text-align: left; padding: 11px 14px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: var(--ink); font-size: 16px; line-height: 1.4; }
  .opts .sel { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); font-weight: 600; }
  .nx { display: flex; justify-content: space-between; gap: 8px; } .nx :global(.btn) { min-height: 50px; } .nx :global(.btn:last-child:not(:first-child)) { flex: 0 1 240px; }
  .foot { max-width: 760px; display: flex; justify-content: space-between; align-items: center; gap: 8px 16px; flex-wrap: wrap; }
  .qz { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; } .qz > li { padding: 16px; display: grid; gap: 8px; max-width: 760px; }
  .qz small { font-size: 13px; color: var(--muted); } .qz p { font-weight: 600; font-size: 16px; line-height: 1.35; } .qz .why { font-weight: 400; font-size: 14.5px; line-height: 1.45; color: var(--ink-2); }
  .qz ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; } .qz ul li { padding: 9px 14px; border-radius: var(--r-s); font-size: 14.5px; line-height: 1.4; }
  .right { background: var(--ok-soft); box-shadow: inset 0 0 0 2px var(--ok); } .wrong { background: var(--accent-soft); box-shadow: inset 0 0 0 2px var(--warn); }
</style>
