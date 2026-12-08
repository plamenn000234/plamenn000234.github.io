<script lang="ts">
  // Waiting for something to load: a burner rail whose ports light up one by one. The real size is unknown,
  // so it runs fast first and slows down near the end; whatever loads simply replaces it. Nothing shows without Rive.
  import Rv from "./Rv.svelte";
  import { argb, onTheme } from "../core/rive";
  let { w = 220 }: { w?: number } = $props();
  function setup(vm: any) {
    const p = vm?.number("progress"), a = vm?.color("accent");
    const t0 = performance.now();
    const id = setInterval(() => { if (p) p.value = Math.min(94, 100 * (1 - Math.exp(-(performance.now() - t0) / 1800))); }, 80);
    const off = onTheme(() => { if (a) a.value = argb("--accent"); });
    return () => { clearInterval(id); off(); };
  }
</script>
<Rv artboard="Loader" sm="Loader" {w} h={Math.round((w * 84) / 320)} {setup} cls="lb"></Rv>
