<script lang="ts">
  import { t as tx, tf } from "../core/i18n.svelte";
  // Repeat mistakes: wrong answers come back after a day. A right answer clears one.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import LearnHead from "../ui/LearnHead.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import Empty from "../ui/Empty.svelte";
  import { qOf } from "../core/learn";
  import { LP, missDue, shuf, addMiss } from "../core/learnProgress.svelte";
  import Question from "../ui/Question.svelte";
  import { G } from "../core/game.svelte";
  let round = $state<{ keys: string[]; a: Record<string, number>; at: number; early: boolean } | null>(null);
  function start() {
    const due = missDue(), v = LP.v;
    const keys = (due.length ? due : Object.keys(v.miss)).sort((a, b) => v.miss[a].due - v.miss[b].due).slice(0, 10);
    round = { keys, a: {}, at: 0, early: !due.length };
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
      {#if items.length && round.at < items.length}{@const it = items[round.at]}
        <Question at={round.at} marks={items.map((x) => (round!.a[x.k] == null ? null : round!.a[x.k] === x.x[2]))} q={it.x[0]} opts={it.x[1]} order={shuf(it.x[1].length, it.k)} right={it.x[2]} picked={round.a[it.k]} why={it.x[3]}
          note="{tx("Module")} {it.m.n} · {it.m.t}" onpick={(j) => answer(it.k, j, it.x[2])} onnext={() => round!.at++}>{#snippet less()}{#if it.l}{tx("It is in the lesson")} <a href="#l-{it.l.id}">{it.l.t}</a>.{/if}{/snippet}</Question>
      {:else if items.length}
        <section class="card pad end"><h2>{tf("{0} of {1} right", ok, items.length)}</h2><p>{tx(ok === items.length ? "All cleared. They will not come back." : "The right ones are cleared. The others come back tomorrow.")}</p>
          <div class="foot">{#if Object.keys(LP.v.miss).length}<Button icon="today" onclick={start}>{tx("New round")}</Button>{/if}<Button kind="pri" href="#learn">{tx("Done")}</Button></div></section>
      {:else}
        <Empty art="diary" title={tx("Nothing to repeat")}>{tx("Wrong answers from tests and the card of the day appear here.")}</Empty>
      {/if}
    {/if}
  </LearnLoad>
</div>
<style>
  .sub { margin: 14px 0; }
  .end { display: grid; gap: 10px; max-width: 760px; } .end h2 { font-size: 24px; } .end p { color: var(--ink-2); }
  .foot { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
</style>
