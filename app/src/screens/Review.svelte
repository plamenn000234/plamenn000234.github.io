<script lang="ts">
  import { t as tx,  } from "../core/i18n.svelte";
  // Repeat mistakes: wrong answers come back after a day. A right answer clears one.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import LearnHead from "../ui/LearnHead.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import Empty from "../ui/Empty.svelte";
  import { qOf } from "../core/learn";
  import { LP, missDue, shuf, addMiss } from "../core/learnProgress.svelte";
  import { withF } from "../core/region";
  import { G } from "../core/game.svelte";
  let round = $state<{ keys: string[]; a: Record<string, number>; early: boolean } | null>(null);
  function start() {
    const due = missDue(), v = LP.v;
    const keys = (due.length ? due : Object.keys(v.miss)).sort((a, b) => v.miss[a].due - v.miss[b].due).slice(0, 10);
    round = { keys, a: {}, early: !due.length };
  }
  function answer(k: string, j: number, right: number) {
    if (!round || round.a[k] != null) return; round.a[k] = j;
    if (j === right) { delete LP.v.miss[k]; G().fixed++; } else addMiss(k); LP.save();
  }
  start();
</script>
<div class="page">
  <a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a>
  <LearnLoad>
    {#if round}
      {@const items = round.keys.map(qOf).filter((x) => !!x)}
      {@const done = Object.keys(round.a).length}{@const ok = items.filter((it) => round!.a[it.k] === it.x[2]).length}
      <LearnHead crumb={tx("Learn") + " · " + tx("Practice")} title={tx("Repeat mistakes")} stats={[[tx("In this round"), items.length], [tx("Answered"), done], [tx("Right"), ok]]} />
      <p class="note sub">{tx(round.early && items.length ? "Nothing is due yet. Practise early if you like." : "Questions you got wrong come back after a day. Answer right to clear them.")}</p>
      {#if items.length}
        <ol class="qz">{#each items as it (it.k)}{@const a = round.a[it.k]}
          <li class="card"><p>{withF(it.x[0])}<small>{tx("Module")} {it.m.n} · {it.m.t}</small></p><div class="opts">
            {#each shuf(it.x[1].length, it.k) as j}<button disabled={a != null} class:right={a != null && j === it.x[2]} class:wrong={a === j && j !== it.x[2]} onclick={() => answer(it.k, j, it.x[2])}>{withF(it.x[1][j])}</button>{/each}
          </div>{#if a != null && it.x[3]}<p class="why" role="status">{withF(it.x[3])}</p>{/if}</li>{/each}</ol>
        <div class="foot"><Button icon="today" onclick={start}>{tx("New round")}</Button><Button kind="pri" href="#learn">{tx("Done")}</Button></div>
      {:else}
        <Empty art="diary" title={tx("Nothing to repeat")}>{tx("Wrong answers from tests and the card of the day appear here.")}</Empty>
      {/if}
    {/if}
  </LearnLoad>
</div>
<style>
  .sub { margin: 14px 0; }
  .qz { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
  .qz li { padding: 16px; } .qz p { font-weight: 600; font-size: 15.5px; margin-bottom: 10px; } .qz small { display: block; font-size: 12px; color: var(--muted); font-weight: 500; margin-top: 2px; }
  .qz .why { margin: 12px 0 0; font-weight: 400; font-size: 14.5px; line-height: 1.45; color: var(--ink-2); }
  .opts { display: grid; gap: 8px; }
  .opts button { text-align: left; padding: 11px 14px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: var(--ink); font-size: 14.5px; }
  .opts button.right { background: var(--ok-soft); box-shadow: inset 0 0 0 2px var(--ok); }
  .opts button.wrong { background: var(--accent-soft); box-shadow: inset 0 0 0 2px var(--warn); }
  .opts button:disabled { cursor: default; }
  .foot { display: flex; justify-content: space-between; gap: 8px; margin: 16px 0 8px; }
</style>
