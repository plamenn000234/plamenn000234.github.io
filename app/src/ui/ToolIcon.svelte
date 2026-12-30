<script lang="ts">
  // The tool's header picture: a hand-engraved illustration (Rive file "toquebook-icons", exported as WebP),
  // the same in light and dark themes. Nine tools borrow an engraving of the dish set (same style), so every tool header matches.
  import Icon from "./Icon.svelte";
  import { ROOT } from "../core/catalog";
  let { id, icon, size = 34 }: { id: string; icon: string; size?: number } = $props();
  const ART = new Set(["yield", "bakers", "doneness", "sousvide", "salt", "gel", "cost", "convert", "pans", "ratios", "oven", "thaw", "pastry", "shelf"]);
  const DISH: Record<string, string> = { trim: "knife", buffet: "cloche", par: "fridge", menu: "flatware", glossary: "chef", bar: "shaker", gelato: "ice", cure: "ham", subs: "jar" };
  const px = $derived(Math.round(size * 1.75));
</script>
<span class="ti">
  {#if ART.has(id)}<img src={ROOT + "img/tool/" + id + ".webp"} alt="" width={px} height={px} decoding="async" />
  {:else if DISH[id]}<img src={ROOT + "img/dish/" + DISH[id] + ".webp"} alt="" width={px} height={px} decoding="async" />
  {:else}<Icon name={icon} {size} />{/if}
</span>
<style>.ti { display: inline-grid; color: var(--ink); } img { display: block; }</style>
