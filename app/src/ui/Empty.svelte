<script lang="ts">
  // Empty states. At home: the engraved drawing of that place (img/empty). At work: Fuego with the props of that empty page
  // (painted Rive scenes). The scene takes its place while it loads; the drawing comes only when it is late or does not come.
  import type { Snippet } from "svelte";
  import Rv from "./Rv.svelte";
  import { ROOT } from "../core/catalog";
  import { who } from "../core/who.svelte";
  import { fuegoSet } from "../core/fuego.svelte";
  import { REST_FUEGO } from "../core/rive";
  type Art = "" | "diary" | "box" | "bag" | "fridge" | "ticket" | "search" | "offline" | "prep" | "stock";
  let { art = "", title, page = false, children }: { art?: Art; title: string; /** the whole screen is this answer: its title is the heading of the page */ page?: boolean; children?: Snippet } = $props();
  const SCENE: Record<string, string> = { box: "EmptyFav", ticket: "EmptyOrders", search: "EmptySearch", offline: "EmptyOffline" };
  let broken = $state(false);
</script>
{#snippet drawing()}{#if !broken}<img class="art" src="{ROOT}img/empty/{art}.webp" alt="" width="176" height="148" decoding="async" onerror={() => (broken = true)} />{/if}{/snippet}
<div class="empty">
  {#if art && !who.home && fuegoSet.v.on && SCENE[art]}<Rv file="fuego" artboard={SCENE[art]} sm="Scene" w={260} h={177} vm={false} box keep={false} rest={REST_FUEGO} cls="scn"><span class="late">{@render drawing()}</span></Rv>
  {:else if art}{@render drawing()}{/if}
  <svelte:element this={page ? "h1" : "b"} class="t">{title}</svelte:element>
  <div class="tx">{@render children?.()}</div>
</div>
<style>
  .empty { text-align: center; padding: 28px 18px 20px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; justify-items: center; color: var(--muted); font-size: 15px; line-height: 1.45; }
  .empty :global(.scn) { max-width: 100%; margin: -12px 0 -6px; }
  .late { display: grid; place-items: center; width: 260px; height: 177px; max-width: 100%; animation: late .3s 1.2s var(--ease-out) backwards; } @keyframes late { from { opacity: 0; } }
  .art { width: 176px; height: 148px; object-fit: contain; margin-bottom: 10px; filter: var(--dish-f); animation: rise .28s var(--ease-out); } .late .art { animation: none; }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } }
  @media (prefers-reduced-motion: reduce) { .art { animation: none; } }
  .t { font: 800 24px/1.1 var(--f-mark); letter-spacing: -.01em; color: var(--ink); text-wrap: balance; }
  .tx { max-width: 420px; min-width: 0; }
</style>
