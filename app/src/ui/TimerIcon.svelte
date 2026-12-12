<script lang="ts">
  // The timer pill's icon: a gas burner seen from above. The ring is the time left, the flames flicker faster
  // in the last 10 seconds, go down to a pilot light when paused and flare while it rings. The plain icon stays without Rive.
  import Icon from "./Icon.svelte";
  import Rv from "./Rv.svelte";
  import { argb } from "../core/rive";
  import type { Timer } from "../core/ui.svelte";
  let { t }: { t: Timer } = $props();
  let vm: any = $state(null);
  $effect(() => {
    if (!vm) return;
    const left = vm.number("left"); if (left) left.value = t.dur > 0 ? Math.max(0, Math.min(100, (t.left / t.dur) * 100)) : 0;
    const u = vm.boolean("urgent"); if (u) u.value = t.run && t.left <= 10;
    const s = vm.enum("status"); if (s) s.value = t.fired ? "done" : t.run ? "running" : "paused";
    // the ringing pill is orange itself: the ring turns to the text colour on it
    const a = vm.color("accent"); if (a) a.value = argb(t.fired ? "--accent-ink" : "--accent");
  });
</script>
<Rv artboard="Timer" sm="Timer" w={30} h={30} setup={(v) => { vm = v; return () => (vm = null); }}><Icon name="timer" size={18} /></Rv>
