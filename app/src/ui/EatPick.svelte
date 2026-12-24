<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // "What don't you eat?": foods and allergens nobody at this table eats. Saved at once; sets and swaps follow it.
  import { ALG } from "../core/constants";
  import { EAT, EAT_AL } from "../core/eat";
  import { eat } from "../core/weekState.svelte";
  const food = (k: string) => { const s = new Set(eat.v.no); if (s.has(k)) s.delete(k); else s.add(k); eat.v.no = [...s].join(""); eat.save(); };
  const al = (a: number) => { eat.v.al = eat.v.al.includes(a) ? eat.v.al.filter((x) => x !== a) : [...eat.v.al, a]; eat.save(); };
  // a wider answer covers the narrower ones
  const covered = (k: string) => (eat.v.no.includes("w") && k !== "w" && k !== "a") || (eat.v.no.includes("v") && "pblcf".includes(k));
  let more = $state(eat.v.al.some((a) => EAT_AL.indexOf(a) > 3));
</script>
<div class="g" role="group" aria-label={tx("Foods")}>{#each EAT as [k, name] (k)}<button aria-pressed={eat.v.no.includes(k) || covered(k)} disabled={covered(k)} onclick={() => food(k)}>{tx(name)}</button>{/each}</div>
<h3>{tx("Allergens")}</h3>
<div class="g" role="group" aria-label={tx("Allergens")}>{#each more ? EAT_AL : EAT_AL.slice(0, 4) as a (a)}<button aria-pressed={eat.v.al.includes(a)} onclick={() => al(a)}>{tx((ALG as Record<number, string>)[a])}</button>{/each}{#if !more}<button class="m" onclick={() => (more = true)}>{tx("All 14")}</button>{/if}</div>
<p>{tx("Allergens come from the ingredients we list. Always check the labels of what you buy.")}</p>
<style>
  .g { display: flex; flex-wrap: wrap; gap: 8px; } h3 { font-size: 15px; margin: 16px 0 8px; } p { margin-top: 12px; font-size: 13.5px; line-height: 1.45; color: var(--muted); }
  button { min-height: 44px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--raised); box-shadow: inset 0 0 0 1.5px var(--line); color: var(--ink); font-size: 15px; font-weight: 500; }
  button[aria-pressed="true"] { background: var(--ink); color: var(--bg); box-shadow: none; text-decoration: line-through; text-decoration-thickness: 1.5px; } button:disabled { opacity: .55; } .m { background: none; color: var(--muted); }
</style>
