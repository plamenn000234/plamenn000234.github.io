<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // "Something missing?" on a home dish: the products of this dish that have an answer, with how much to use.
  import Sheet from "./Sheet.svelte";
  import { withUS } from "../core/region";
  import type { Swap } from "../core/subs";
  let { rows, onclose }: { rows: Swap[]; onclose: () => void } = $props();
</script>
<Sheet title={tx("What to use instead")} note={tx("It changes the taste, sometimes the allergens too. Check the label of what you use.")} {onclose}>
  <dl>{#each rows as r (r.name)}<div><dt>{r.name}</dt>{#each r.o as o (o)}<dd>{withUS(o)}</dd>{/each}</div>{/each}</dl>
  <p><a href="#tool-subs">{tx("All replacements")}</a></p>
</Sheet>
<style>
  dl { margin: 0; } dl div { padding: 14px 0; box-shadow: inset 0 -1px 0 var(--line); display: grid; gap: 6px; } dt { font: 600 17px/1.25 var(--f-display); } dd { margin: 0; font-size: 16px; line-height: 1.45; color: var(--ink-2); }
  p { margin-top: 10px; } a { min-height: 44px; display: inline-flex; align-items: center; color: var(--ink); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
</style>
