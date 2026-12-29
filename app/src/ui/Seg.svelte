<script lang="ts">
  import { untrack } from "svelte";
  import { tp } from "../core/i18n.svelte";
  // Segmented choice: one of a few options.
  let { options, value = $bindable(), wrap = false, disabled = [], onchange }: { options: string[]; value: number; wrap?: boolean; disabled?: boolean[]; onchange?: (i: number) => void } = $props();
  // on a narrow phone a few options can be cut at the edge with no hint that more are there (oven, cost, bar, sous-vide at 360 px):
  // up to 6 options then fall into the even grid; a longer list keeps scrolling and fades at the edge
  let over = $state(false), fit = $state(false);
  function measure(el: HTMLElement) {
    // read the labels here, so other options or the Spanish words arriving measure again
    void options.map(tp).join("|");
    let lastW = -1;
    const f = () => untrack(() => { if (wrap || !el.isConnected) return; const o = el.scrollWidth > el.clientWidth + 1; over = o; fit = o && options.length <= 6; });
    // only a change of the available width re-measures (the grid changes the height, which must not start it again)
    const ro = new ResizeObserver(() => { const w = el.parentElement?.clientWidth ?? 0; if (w === lastW) return; lastW = w; untrack(() => { fit = false; over = false; }); requestAnimationFrame(f); });
    ro.observe(el.parentElement || el);
    return () => ro.disconnect();
  }
</script>
<div class="seg" class:wrap={wrap || fit} class:fade={over && !fit} role="group" {@attach measure}>
  {#each options as o, i}<button type="button" aria-pressed={value === i} disabled={disabled[i]} onclick={() => { value = i; onchange?.(i); }}>{tp(o)}</button>{/each}
</div>
<style>
.seg { display: flex; gap: 2px; padding: 3px; border-radius: var(--r); background: var(--sunk); overflow-x: auto; scrollbar-width: none; width: fit-content; min-width: 0; max-width: 100%; }
  /* many options (the cooking methods of a tool): an even grid instead of a ragged wrap (deep analysis 10.12 item 12) */
  .seg.wrap { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); width: auto; }
  .seg.wrap:has(button:nth-child(3):last-child) { grid-template-columns: repeat(3, minmax(0, auto)); } .seg.wrap:has(button:nth-child(3):last-child) button { padding-inline: 8px; }
  .seg.wrap button { min-height: 40px; min-width: 0; white-space: normal; line-height: 1.2; overflow-wrap: break-word; hyphens: auto; }
  @media (max-width: 380px) { .seg.wrap:has(button:nth-child(3):last-child) button { padding-inline: 4px; font-size: 12.5px; } }
  .seg.fade { -webkit-mask-image: linear-gradient(90deg, #000 85%, transparent); mask-image: linear-gradient(90deg, #000 85%, transparent); }
  .seg::-webkit-scrollbar { display: none; }
  button { flex: none; border: 0; background: transparent; border-radius: var(--r-c); padding: 8px 14px; font-size: 13.5px; font-weight: 500; color: var(--muted); white-space: nowrap; transition: background .2s var(--ease), color .2s, box-shadow .2s; }
  button[aria-pressed="true"] { background: var(--raised); color: var(--ink); box-shadow: 0 1px 2px rgba(0,0,0,.08), 0 2px 8px rgba(0,0,0,.06); }
  button:disabled { opacity: .35; }
</style>
