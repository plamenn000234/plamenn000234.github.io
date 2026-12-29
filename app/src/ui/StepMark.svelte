<script lang="ts">
  // The tick on a method step: a green disc stamps down over the step number and a pen stroke draws the check;
  // untick lifts it. Without Rive the list keeps its own CSS tick. onshown tells the list to stop drawing that tick.
  import Rv from "./Rv.svelte";
  import { argb, onTheme, REST_ICON } from "../core/rive";
  let { done, onshown }: { done: boolean; onshown?: () => void } = $props();
  let vm: any = $state(null), wake = () => {};
  $effect(() => { wake(); const d = vm?.boolean("done"); if (d) d.value = done; });
  function setup(v: any, _r: any, n: () => void) {
    if (!v) return;
    wake = n;
    const off = onTheme(() => { wake(); const ok = v.color("ok"), mk = v.color("mark"); if (ok) ok.value = argb("--ok"); if (mk) mk.value = argb("--bg"); });
    vm = v; onshown?.();
    return () => { off(); vm = null; };
  }
</script>
<Rv artboard="StepMark" sm="Mark" w={40} h={40} {setup} rest={REST_ICON} cls="smk" />
