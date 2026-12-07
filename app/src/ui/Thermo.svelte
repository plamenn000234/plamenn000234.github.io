<script lang="ts">
  // A probe thermometer dial for the food safety logs: the needle swings to the reading, the target range is marked
  // on the scale, the danger zone between them glows, and the display turns red when the reading is outside the limit.
  // No reading: the needle rests and the display is blank. Nothing shows without Rive (the number field says it all).
  import Rv from "./Rv.svelte";
  import { argb } from "../core/rive";
  import { rules } from "../core/region";
  let { temp, lo, hi, ok, size = 64 }: { temp: number | null; lo: number; hi: number; ok: boolean; size?: number } = $props();
  let vm: any = $state(null);
  $effect(() => {
    if (!vm) return;
    const n = (k: string, x: number) => { const p = vm.number(k); if (p) p.value = x; };
    n("dangerLow", 5); n("dangerHigh", rules().hot); n("targetMin", lo); n("targetMax", hi);
    if (temp != null) n("temp", temp);
    const s = vm.enum("state"); if (s) s.value = temp == null ? "empty" : ok ? "ok" : "bad";
  });
</script>
<Rv artboard="Thermo" sm="Thermo" w={size} h={size} cls="th" label={temp == null ? "" : temp + " °C"} setup={(v) => { vm = v; return () => (vm = null); }}></Rv>
