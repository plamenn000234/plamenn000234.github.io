<script lang="ts">
  // The favourite star: it pops, fills and throws five sparks; unstar drains the fill. The plain star stays without Rive.
  import Icon from "./Icon.svelte";
  import Rv from "./Rv.svelte";
  import { argb, onTheme, REST_ICON } from "../core/rive";
  let { on, size = 20 }: { on: boolean; size?: number } = $props();
  let vm: any = $state(null), wake = () => {};
  $effect(() => {
    if (!vm) return;
    wake();
    const o = vm.boolean("on"); if (o) o.value = on;
    const ink = vm.color("ink"); if (ink) ink.value = argb(on ? "--accent" : "--ink");
  });
  function setup(v: any, _r: any, n: () => void) { wake = n; vm = v; const off = onTheme(() => { wake(); const ink = v?.color("ink"); if (ink) ink.value = argb(on ? "--accent" : "--ink"); }); return () => { off(); vm = null; }; }
</script>
<Rv artboard="FavStar" sm="Mark" w={size * 40 / 24} h={size * 40 / 24} {setup} rest={REST_ICON}><Icon name="star" {size} /></Rv>
