<script lang="ts">
  // A bottom-tab icon that moves once when its tab opens: the sun rises, the calculator keys press, the pot lid hops,
  // the pages turn, the cap is tossed. At rest it is the same drawing as the plain icon, which stays without Rive.
  import Icon from "./Icon.svelte";
  import Rv from "./Rv.svelte";
  import { argb, onTheme } from "../core/rive";
  let { art, icon, active, live = true, size = 22 }: { art: string; icon: string; active: boolean; live?: boolean; size?: number } = $props();
  let vm: any = $state(null);
  const ink = () => { const c = vm?.color("ink"); if (c) c.value = argb(active ? "--ink" : "--muted"); };
  $effect(() => { const a = vm?.boolean("active"); if (a) a.value = active; ink(); });
  function setup(v: any) { vm = v; const off = onTheme(ink); return () => { off(); vm = null; }; }
</script>
{#if live}<Rv artboard={art} sm="Tab" w={size * 32 / 24} h={size * 32 / 24} {setup}><Icon name={icon} {size} /></Rv>{:else}<Icon name={icon} {size} />{/if}
