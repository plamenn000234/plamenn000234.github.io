<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  import Icon from "../ui/Icon.svelte";
  import ToolIcon from "../ui/ToolIcon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import { toolById, toolName, TS } from "../tools/registry.svelte";
  import { loadLearn } from "../core/learn";
  import { byId } from "../core/catalog";
  import { toolFavs, toggleTool } from "../core/kitchen.svelte";
  import { toast } from "../core/ui.svelte";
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
  let comp: any = $state(null), err = $state(false);
  $effect(() => {
    const tt = t; comp = null; err = false; if (!tt) return;
    Promise.all([tt.load(), tt.learn ? loadLearn() : null]).then(([m]) => { if (t === tt) comp = m.default; }).catch(() => (err = true));
  });
</script>
<div class="page">
  {#if !t}<Empty art="search" title={tx("This tool is not on the line")}><a href="#tools">{tx("All tools")}</a></Empty>
  {:else}
    <a class="back" href={fr ? "#r-" + fr.id : "#tools"}><Icon name="back" size={16} />{fr ? fr.t : tx("Tools")}</a>
    <header class="hd">
      <span class="ic"><ToolIcon {id} icon={t.icon} /></span>
      <div><p class="eyebrow">{tx(t.group)}</p><h1>{usWords(tx(toolName(t)))}</h1><p class="note">{tx(t.desc)}</p></div>
    </header>
    <div class="acts">
      <Button small icon="star" pressed={pinned} onclick={() => { const on = toggleTool(id); toast.show(on ? (who.home ? "Pinned" : "Heard. Pinned to Today") : "Unpinned", on ? "heard" : undefined); }}>{tx(pinned ? "Pinned" : who.home ? "Pin to the top" : "Pin to Today")}</Button>
      {#if fr}<span class="for"><Icon name="cook" size={16} />{tx("For")} {s.fromLabel || fr.t}</span>{/if}
    </div>
    {#if PAIR.includes(id)}<div class="pair"><Seg options={[tx("Raw → cooked"), tx("Gross & net")]} value={PAIR.indexOf(id)} onchange={(i) => router.go("#tool-" + PAIR[i])} /></div>{/if}
    <section class="card pad tool-body">
      {#if err}<p class="note">{tx("Could not load this tool. Check your connection and open it again.")}</p>
      {:else if comp}{@const C = comp}<C {s} />
      {:else}<p class="note">{tx("Loading…")}</p>{/if}
    </section>
  {/if}
</div>
<style>
  .hd { display: flex; gap: 16px; align-items: center; margin-bottom: 16px; }
  .hd div { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; min-width: 0; flex: 1; }
  .hd h1 { overflow-wrap: break-word; hyphens: auto; }
  @media (max-width: 380px) { .hd { gap: 12px; } .hd .ic { width: 52px; height: 52px; } .hd .ic :global(img) { max-width: 52px; max-height: 52px; } .hd h1 { font-size: 24px; } }
  .ic { width: 72px; height: 72px; display: grid; place-items: center; flex: none; }
  .ic :global(img) { filter: var(--dish-f); }
  .acts { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; margin-bottom: 18px; }
  .pair { margin: -4px 0 14px; max-width: 420px; }
  .tool-body { border-radius: var(--r); padding: 22px; }
  .for { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--accent); }
</style>
