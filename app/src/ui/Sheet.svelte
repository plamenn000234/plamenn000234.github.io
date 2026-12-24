<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // A sheet over the screen: from the bottom on a phone, in the middle on a wide screen. The native dialog keeps the focus inside; Back and a tap beside it close it.
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import { backClose } from "../core/backstack";
  let { title, note = "", onclose, children, foot }: { title: string; note?: string; onclose: () => void; children: Snippet; foot?: Snippet } = $props();
  let el: HTMLDialogElement | undefined = $state();
  $effect(() => { el?.showModal(); return backClose(onclose); });
</script>
<dialog bind:this={el} aria-label={title} oncancel={(e) => { e.preventDefault(); onclose(); }} onclick={(e) => { if (e.target === el) onclose(); }}>
  <div class="in">
    <div class="hd"><div><h2>{title}</h2>{#if note}<p>{note}</p>{/if}</div><button class="x" onclick={onclose} aria-label={tx("Close")}><Icon name="close" size={18} /></button></div>
    <div class="bd">{@render children()}</div>
    {#if foot}<div class="ft">{@render foot()}</div>{/if}
  </div>
</dialog>
<style>
  dialog { position: fixed; inset: auto 0 0; width: 100%; max-width: 100%; max-height: min(86vh, 86dvh); margin: 0; padding: 0; border: 0; border-radius: 10px 10px 0 0; background: var(--surface); color: var(--ink); box-shadow: var(--sh-3); overflow: hidden; }
  dialog::backdrop { background: rgba(18, 19, 21, .55); }
  dialog[open] { animation: up .26s var(--ease-out); } dialog[open]::backdrop { animation: f .2s; }
  .in { display: flex; flex-direction: column; max-height: min(86vh, 86dvh); }
  .hd { flex: none; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 8px 12px 20px; box-shadow: inset 0 -1px 0 var(--line); } .hd h2 { font: 800 28px/1.05 var(--f-mark); } .hd p { margin-top: 4px; font-size: 14.5px; color: var(--muted); max-width: 52ch; }
  .x { flex: none; width: 48px; height: 48px; margin-top: -8px; border: 0; background: none; color: var(--ink); display: grid; place-items: center; border-radius: var(--r-c); }
  .bd { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 4px 20px calc(var(--sab) + 20px); }
  .ft { flex: none; padding: 12px 20px calc(var(--sab) + 14px); box-shadow: inset 0 1px 0 var(--line); display: flex; flex-wrap: wrap; gap: 10px; } .in:has(.ft) .bd { padding-bottom: 16px; }
  @media (min-width: 700px) { dialog { inset: 0; width: min(620px, 92vw); height: fit-content; margin: auto; border-radius: var(--r); } }
  @keyframes up { from { transform: translateY(40px); opacity: 0; } } @keyframes f { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { dialog[open], dialog[open]::backdrop { animation: none; } }
</style>
