<script lang="ts">
  import { t as tx, lang, dloc } from "../core/i18n.svelte";
  // Weeks cooked before, newest first: one tap puts the same dishes on the next Sunday.
  import { home, cookAgain, weeks, wk, type PastWeek } from "../core/weekState.svelte";
  import { byId } from "../core/catalog";
  import { loc } from "../core/home";
  import { dayOf, offset, plainName } from "../core/week";
  import { router } from "../core/router.svelte";
  import { toast } from "../core/ui.svelte";
  let all = $state(false), arm = $state("");
  const names = (p: PastWeek) => p.items.map((x) => { const h = x.s && home.d?.r[x.id], r = byId.get(x.id); return h ? loc(h.n, lang.v) : r ? plainName(r)[0] : ""; }).filter(Boolean).join(", ");
  function again(p: PastWeek) {
    if (wk.v.items.length && offset(wk.v.start) <= 6 && arm !== p.start) { arm = p.start; setTimeout(() => (arm = ""), 4000); return; }
    cookAgain(p); toast.show(tx("Your week is set")); router.go("#week");
  }
</script>
{#if weeks.v.length}<section class="pw"><h2>{tx("Cooked before")}</h2>
  <ul>{#each all ? weeks.v : weeks.v.slice(0, 2) as p (p.start)}<li><span><b>{dayOf(p.start, 0).toLocaleDateString(dloc(), { day: "numeric", month: "long" })}</b><small>{names(p)}</small></span><button onclick={() => again(p)}>{tx(arm === p.start ? "Replace the week you have" : "Cook again")}</button></li>{/each}</ul>
  {#if weeks.v.length > 2 && !all}<button class="mo" onclick={() => (all = true)}>{tx("All weeks")} ({weeks.v.length})</button>{/if}</section>{/if}
<style>
  .pw { margin: 4px 0 20px; } h2 { font: 600 18px var(--f-display); margin: 0 0 4px; } ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: center; gap: 12px; padding: 10px 0; box-shadow: inset 0 -1px 0 var(--line); } li span { flex: 1; min-width: 0; } b { font-size: 15.5px; } small { display: block; font-size: 14px; line-height: 1.4; color: var(--muted); }
  button { min-height: 44px; max-width: 45%; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 14.5px; font-weight: 600; } .mo { margin-top: 8px; background: none; padding: 0; text-decoration: underline; text-underline-offset: 3px; }
</style>
