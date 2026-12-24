<script lang="ts">
  // Kitchen words with their meaning, for people who cook at home (core/plain.ts).
  import { plainText } from "../core/plain";
  let { words }: { words: { w: string; t: string }[] } = $props();
</script>
<dl>{#each words as x (x.w)}<div><dt>{x.w}</dt><dd>{plainText(x.t)}</dd></div>{/each}</dl>
<style>
  dl { margin: 0; display: grid; gap: 10px; font-size: 15px; line-height: 1.45; }
  dt { font-weight: 600; color: var(--ink); } dd { margin: 0; color: var(--ink-2); }
</style>
