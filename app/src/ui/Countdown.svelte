<script lang="ts">
  // Split-flap countdown to a holiday date (days, hours, minutes to its midnight): the cards flip as the numbers change.
  // What is inside the tag (the plain chip) shows without Rive. Labels are in capitals (the label font has A–Z and accents).
  import type { Snippet } from "svelte";
  import Rv from "./Rv.svelte";
  import { argb, REST_ICON } from "../core/rive";
  import { t as tx } from "../core/i18n.svelte";
  let { date, w = 252, children }: { date: string; w?: number; children?: Snippet } = $props();
  const left = () => {
    const ms = Math.max(0, new Date(date + "T00:00:00").getTime() - Date.now()), m = Math.floor(ms / 60000);
    return { d: String(Math.floor(m / 1440)), h: String(Math.floor((m % 1440) / 60)).padStart(2, "0"), m: String(m % 60).padStart(2, "0") };
  };
  function setup(vm: any, _r: any, wake: () => void) {
    if (!vm) return;
    const s = (k: string, v: string) => { const p = vm.string(k); if (p) p.value = v; };
    let cur = left();
    for (const k of ["d", "h", "m"] as const) { s(k, cur[k]); s(k + "Prev", cur[k]); }
    s("lD", tx("days").toUpperCase()); s("lH", tx("hours").toUpperCase()); s("lM", tx("min").toUpperCase());
    const a = vm.color("accent"); if (a) a.value = argb("#FF7A33");
    const l = vm.color("label"); if (l) l.value = argb("#AEB5BE");
    const id = setInterval(() => {
      const nx = left();
      if (nx.d !== cur.d || nx.h !== cur.h || nx.m !== cur.m) wake();
      for (const k of ["d", "h", "m"] as const) if (nx[k] !== cur[k]) {
        s(k + "Prev", cur[k]); s(k, nx[k]);
        try { vm.trigger("flip" + k.toUpperCase())?.trigger(); } catch {}
      }
      cur = nx;
    }, 1000);
    return () => clearInterval(id);
  }
</script>
<Rv artboard="Countdown" sm="Countdown" {w} h={Math.round((w * 138) / 316)} {setup} rest={REST_ICON} box label={left().d + " " + tx("days")}>{@render children?.()}</Rv>
