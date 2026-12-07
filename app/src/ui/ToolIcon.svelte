<script lang="ts">
  // The tool's header icon plays once when the tool opens (the knife trims, the dough rises, the probe reads...)
  // and ends exactly on the plain icon, which stays without Rive and for tools without an animation.
  import Icon from "./Icon.svelte";
  import Rv from "./Rv.svelte";
  import { argb, onTheme } from "../core/rive";
  let { id, icon, size = 34 }: { id: string; icon: string; size?: number } = $props();
  const ART = new Set(["yield", "bakers", "doneness", "sousvide", "salt", "gel", "cost", "convert", "pans", "ratios", "oven", "thaw", "pastry", "shelf"]);
  let el: HTMLElement;
  function setup(vm: any) {
    if (!vm) return;
    const off = onTheme(() => { const i = vm.color("ink"), a = vm.color("accent"); if (i) i.value = argb(getComputedStyle(el).color); if (a) a.value = argb("--accent"); });
    const t = setTimeout(() => vm.trigger("play")?.trigger(), 150);
    return () => { off(); clearTimeout(t); };
  }
</script>
<span class="ti" bind:this={el}>
  {#if ART.has(id)}<Rv artboard={"Tool" + id[0].toUpperCase() + id.slice(1)} sm="Icon" w={size * 32 / 24} h={size * 32 / 24} {setup}><Icon name={icon} {size} /></Rv>
  {:else}<Icon name={icon} {size} />{/if}
</span>
<style>.ti { display: inline-grid; color: var(--ink); }</style>
