<script lang="ts">
  // The tick on a method step: a green disc stamps down over the step number and a pen stroke draws the check;
  // untick lifts it. Without Rive the list keeps its own CSS tick. onshown tells the list to stop drawing that tick.
  import Rv from "./Rv.svelte";
  import { argb, onTheme } from "../core/rive";
  let { done, onshown }: { done: boolean; onshown?: () => void } = $props();
  let vm: any = $state(null);
  $effect(() => { const d = vm?.boolean("done"); if (d) d.value = done; });
  function setup(v: any) {
    if (!v) return;
    const off = onTheme(() => { const ok = v.color("ok"), mk = v.color("mark"); if (ok) ok.value = argb("--ok"); if (mk) mk.value = argb("--bg"); });
    vm = v; onshown?.();
    return () => { off(); vm = null; };
  }
</script>
<Rv artboard="StepMark" sm="Mark" w={40} h={40} {setup} cls="smk" />
