<script lang="ts">
  // One test question on the screen: the marks so far, the answers, the right one as soon as you pick, then the next question.
  // Used by the module test and the weekly challenge.
  import type { Snippet } from "svelte";
  import { t as tx } from "../core/i18n.svelte";
  import { withF } from "../core/region";
  import { holdFocus } from "../core/arrive";
  import Icon from "./Icon.svelte";
  import Button from "./Button.svelte";
  let { at, marks, q, opts, order, right, picked, onpick, onnext, note = "", why = "", less }: {
    at: number; /** per question: right, wrong, or not answered yet */ marks: (boolean | null)[]; q: string; opts: string[]; order: number[]; right: number;
    picked: number | undefined; onpick: (j: number) => void; onnext: () => void; note?: string; /** one sentence: why this answer is the right one */ why?: string; /** where to read about it, after a wrong answer */ less?: Snippet;
  } = $props();
</script>
{#key at}<section class="card one" aria-live="polite">
  <p class="cnt num">{tx("Question")} {at + 1} {tx("of")} {marks.length}</p>
  <div class="dots" aria-hidden="true">{#each marks as y, i (i)}<i class:ok={y === true} class:no={y === false} class:now={i === at && y === null}></i>{/each}</div>
  <h2>{withF(q)}</h2>{#if note}<p class="from">{note}</p>{/if}
  <div class="opts">{#each order as j (j)}<button class:right={picked != null && j === right} class:wrong={picked === j && j !== right} disabled={picked != null} onclick={() => onpick(j)}><span>{withF(opts[j])}</span>{#if picked != null && j === right}<Icon name="check" size={20} />{:else if picked === j}<Icon name="close" size={20} />{/if}</button>{/each}</div>
  {#if picked != null}<div class="nx"><p>{#if picked === right}<b>{tx("Right.")}</b>{:else}<b>{tx("Not this one.")}</b>{/if}{#if why}{" "}{withF(why)}{/if}{#if picked !== right}{" "}{@render less?.()}{/if}</p>
    <Button kind="pri" onclick={() => { onnext(); holdFocus("main .one h2, main h1"); }}>{tx(at + 1 < marks.length ? "Next question" : "See the result")}</Button></div>{/if}
</section>{/key}
<style>
  .one { max-width: 760px; padding: 18px 18px 20px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; animation: in .22s var(--ease-out); } @keyframes in { from { opacity: 0; transform: translateX(14px); } } @media (prefers-reduced-motion: reduce) { .one { animation: none; } }
  .cnt { font-size: 14px; color: var(--muted); } .dots { display: flex; gap: 4px; } .dots i { flex: 1; height: 6px; border-radius: 3px; background: var(--sunk); } .dots .now { background: var(--ink-2); } .dots .ok { background: var(--ok); } .dots .no { background: var(--warn); }
  h2 { font-size: 22px; line-height: 1.25; margin: 2px 0 4px; } .from { margin-top: -12px; font-size: 13px; color: var(--muted); }
  .opts { display: grid; gap: 8px; }
  .opts button { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 54px; text-align: left; padding: 11px 14px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: var(--ink); font-size: 16px; line-height: 1.4; }
  .opts button.right { background: var(--ok-soft); box-shadow: inset 0 0 0 2px var(--ok); } .opts button.wrong { background: var(--accent-soft); box-shadow: inset 0 0 0 2px var(--warn); } .opts button:disabled { cursor: default; opacity: 1; }
  .nx { display: grid; gap: 14px; } .nx p { font-size: 15.5px; line-height: 1.45; } .nx :global(a) { color: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; } .nx :global(.btn) { min-height: 52px; font-size: 16px; }
</style>
