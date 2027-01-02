<script lang="ts" module>
  // Answers stay while the app is open, so going to a table and back keeps them.
  const LA: Record<string, Record<number, number>> = {};
</script>
<script lang="ts">
  import { withF } from "../core/region";
  // "Check yourself": the lesson's short questions with the answer shown at once.
  // A wrong answer goes to Repeat mistakes; the same questions also join the module test.
  import { t as tx } from "../core/i18n.svelte";
  import type { Lesson } from "../core/learn";
  import { LP, addMiss, shuf } from "../core/learnProgress.svelte";
  import { act } from "../core/game.svelte";
  let { l }: { l: Lesson } = $props();
  let rev = $state(0);
  const qs = $derived(l.lq || []);
  function pick(i: number, j: number) {
    const a = (LA[l.id] ||= {}); if (a[i] != null) return; a[i] = j;
    const k = "l:" + l.id + ":" + i;
    if (j === qs[i][2]) delete LP.v.miss[k]; else addMiss(k);
    act(); LP.save(); rev++;
  }
  function again() { delete LA[l.id]; rev++; }
</script>
{#if qs.length}
  {@const a = { ...(LA[l.id] || {}), rev }}{@const n = qs.filter((_, i) => a[i] != null).length}{@const ok = qs.filter((x, i) => a[i] === x[2]).length}
  <section class="chk card pad" aria-label={tx("Check yourself")}>
    <h2>{tx("Check yourself")}</h2>
    <ol>
      {#each qs as x, i}
        <li><p>{withF(x[0])}</p><div class="opts">
          {#each shuf(x[1].length, l.id + i) as j}<button disabled={a[i] != null} class:right={a[i] != null && j === x[2]} class:wrong={a[i] === j && j !== x[2]} onclick={() => pick(i, j)}>{withF(x[1][j])}</button>{/each}
        </div>{#if a[i] != null && x[3]}<p class="why" role="status">{withF(x[3])}</p>{/if}</li>
      {/each}
    </ol>
    {#if n === qs.length}
      <p class="res" class:good={ok === n}>{ok} {tx("of")} {n} {tx("right.")} {ok === n ? tx("Yes, chef. Mark the lesson as done.") : tx("Read the key points again. Wrong answers come back in Repeat mistakes.")}{#if ok < n}<button class="lnk" onclick={again}>{tx("Try again")}</button>{/if}</p>
    {/if}
  </section>
{/if}
<style>
  .chk { display: grid; gap: 12px; }
  .chk h2 { font-size: 19px; }
  ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 16px; counter-reset: c; }
  li { counter-increment: c; }
  li p { font-weight: 600; font-size: 15px; margin-bottom: 8px; } li p::before { content: counter(c) ". "; color: var(--muted); }
  li .why { margin: 10px 0 0; font-weight: 400; font-size: 14.5px; line-height: 1.45; color: var(--ink-2); } li .why::before { content: none; }
  .opts { display: grid; gap: 8px; }
  .opts button { text-align: left; padding: 11px 14px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: var(--ink); font-size: 14.5px; line-height: 1.4; min-height: 44px; }
  .opts button.right { background: var(--ok-soft); box-shadow: inset 0 0 0 2px var(--ok); }
  .opts button.wrong { background: var(--accent-soft); box-shadow: inset 0 0 0 2px var(--warn); }
  .opts button:disabled { cursor: default; }
  .res { font-size: 14px; color: var(--ink-2); padding: 10px 14px; border-radius: var(--r-s); background: var(--accent-soft); }
  .res.good { background: var(--ok-soft); }
  .lnk { border: 0; background: none; padding: 0 0 0 8px; color: var(--accent); font-weight: 600; font-size: 14px; text-decoration: underline; }
</style>
