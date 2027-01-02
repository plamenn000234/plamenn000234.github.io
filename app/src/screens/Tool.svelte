<script lang="ts">
  import { t as tx, rt } from "../core/i18n.svelte";
  import Icon from "../ui/Icon.svelte";
  import ToolIcon from "../ui/ToolIcon.svelte";
  import FavStar from "../ui/FavStar.svelte";
  import Empty from "../ui/Empty.svelte";
  import { toolById, toolName, TS } from "../tools/registry.svelte";
  import { loadLearn } from "../core/learn";
  import { byId } from "../core/catalog";
  import { toolFavs, toggleTool } from "../core/kitchen.svelte";
  import { toast } from "../core/ui.svelte";
  import { toolGap } from "../core/stand";
  import { usWords } from "../core/usWords";
  import { who } from "../core/who.svelte";
  import { router } from "../core/router.svelte";
  import Seg from "../ui/Seg.svelte";
  // Yield (raw to cooked) and Gross & net (trim) are one tool on the screen: two views of the same question.
  const PAIR = ["yield", "trim"];
  let { id }: { id: string } = $props();
  // svelte-ignore state_referenced_locally
  if (!TS[id]) TS[id] = {};
  const t = $derived(toolById(id));
  const s = $derived(TS[id]);
  const fr = $derived(s.from ? byId.get(s.from) : null);
  const pinned = $derived(toolFavs.v.includes(id));
  const pin = $derived(tx(who.home ? "Pin to the top" : "Pin to Today"));
  let comp: any = $state(null), err = $state(false);
  $effect(() => {
    const tt = t; comp = null; err = false; if (!tt) return;
    Promise.all([tt.load(), tt.learn ? loadLearn() : null]).then(([m]) => { if (t === tt) comp = m.default; }).catch(() => (err = true));
  });
</script>
<div class="page">
  {#if !t}<Empty page art="search" title={tx("This tool is not on the line")}><a href="#tools">{tx("All tools")}</a></Empty>
  {:else}
    <a class="back" href={fr ? "#r-" + fr.id : "#tools"}><Icon name="back" size={16} />{fr ? rt(fr) : tx("Tools")}</a>
    <header class="hd">
      <div><p class="eyebrow">{tx(t.group)}</p><h1>{usWords(tx(toolName(t)))}</h1><p class="note">{tx(t.desc)}</p></div>
      <span class="ic" data-hero aria-hidden="true" style:--g={toolGap(id)}><ToolIcon {id} icon={t.icon} size={72} /></span>
      <button class="pin" aria-pressed={pinned} aria-label={pin} title={pin} onclick={() => { const on = toggleTool(id); toast.show(on ? (who.home ? "Pinned" : "Heard. Pinned to Today") : "Unpinned", on ? "heard" : undefined); }}><FavStar on={pinned} /></button>
    </header>
    {#if fr}<p class="for"><Icon name="cook" size={16} />{tx("For")} {rt(fr)}{#if s.fromN}{" · "}{s.fromN} {tx(s.fromN === 1 ? "portion" : "portions")}{/if}</p>{/if}
    {#if PAIR.includes(id)}<div class="pair"><Seg options={[tx("Raw → cooked"), tx("Gross & net")]} value={PAIR.indexOf(id)} onchange={(i) => router.go("#tool-" + PAIR[i])} /></div>{/if}
    <section class="card pad tool-body">
      {#if err}<p class="note">{tx("Could not load this tool. Check your connection and open it again.")}</p>
      {:else if comp}{@const C = comp}<C {s} />
      {:else}<p class="note">{tx("Loading…")}</p>{/if}
    </section>
  {/if}
</div>
<style>
  /* the tool stands on the steel rail, like the dish of a recipe */
  .hd { display: flex; gap: 12px; align-items: flex-end; margin-bottom: 16px; }
  .hd div { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; min-width: 0; flex: 1; }
  .hd h1 { overflow-wrap: break-word; hyphens: auto; }
  .ic { position: relative; z-index: 1; flex: none; display: grid; place-items: end; margin: -40px -6px calc(-28px - var(--g) * 104px) 0; }
  .ic :global(img) { width: 104px; height: 104px; filter: var(--dish-f); } .ic :global(svg) { width: 72px; height: 72px; margin-bottom: 14px; color: var(--fr-mute); }
  @media (min-width: 700px) { .ic :global(img) { width: 136px; height: 136px; } .ic { margin-bottom: calc(-28px - var(--g) * 136px); } }
  /* the star is on the line of "Tools", like on a dish */
  .pin { position: absolute; z-index: 2; top: -43px; right: 0; width: 44px; height: 44px; display: grid; place-items: center; border: 0; border-radius: var(--r-c); background: var(--fr-2); color: var(--fr-ink); --ink: var(--fr-ink); --accent: var(--fr-acc); } .pin[aria-pressed="true"] :global(path) { fill: currentColor; color: var(--fr-acc); }
  .pair { margin: -4px 0 14px; max-width: 420px; }
  .tool-body { border-radius: var(--r); padding: 22px; }
  .for { display: flex; align-items: center; gap: 6px; font-size: 14px; color: var(--accent); margin: 0 0 14px; }
</style>
