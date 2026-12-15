<script lang="ts">
  // "Add to order" icon: the plus turns away and a ticket drops onto a rail and swings on its clip; taking the dish
  // out pulls the ticket up and the plus comes back. Drawn in the button's own text colour. The plain icon stays without Rive.
  import Icon from "./Icon.svelte";
  import Rv from "./Rv.svelte";
  import { argb, REST_ICON } from "../core/rive";
  let { on, size = 18 }: { on: boolean; size?: number } = $props();
  let vm: any = $state(null), el: HTMLElement, wake = () => {};
  $effect(() => {
    if (!vm) return;
    wake();
    const o = vm.boolean("inOrder"); if (o) o.value = on;
    // the button changes colour with the state: read it after the DOM has the new class
    requestAnimationFrame(() => { const ink = vm?.color("ink"); if (ink && el) ink.value = argb(getComputedStyle(el).color); });
  });
</script>
<span class="om" bind:this={el}><Rv artboard="OrderMark" sm="Mark" w={size * 32 / 24} h={size * 32 / 24} setup={(v, _r, n) => { wake = n; vm = v; return () => (vm = null); }} rest={REST_ICON}><Icon name={on ? "check" : "plus"} {size} /></Rv></span>
<style>.om { display: inline-grid; }</style>
