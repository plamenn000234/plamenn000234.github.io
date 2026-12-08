<script lang="ts">
  // A small Fuego (timer pill, toast): the vector one from the UI file, ~150 KB for the whole file instead of the watercolour one.
  // Same moods as the big one (0 calm ... 6 asleep) and the same app cues; with "reduce motion" or no WebGL2 nothing is drawn.
  import { t as tx } from "../core/i18n.svelte";
  import { fuego, type Cue } from "../core/fuego.svelte";
  import Rv from "./Rv.svelte";
  import STILL from "../assets/fuego-mini.webp";
  let { size = 32, mood = 0, cue = undefined }: { size?: number; mood?: number; cue?: Cue } = $props();
  let api: { mood: (m: number) => void } | null = null;
  $effect(() => { const m = mood; api?.mood(m); });
  function setup(vm: any) {
    if (!vm) return;
    const fire = (n: string) => vm.trigger(n)?.trigger();
    let base = mood, back: any = 0;
    const setMood = (v: number, hold = 0) => { const p = vm.number("mood"); if (p) p.value = v; clearTimeout(back); back = hold ? setTimeout(() => setMood(base), hold) : 0; };
    api = { mood: (m) => { base = m; if (!back) setMood(m); } };
    setMood(base);
    const act = (c: Cue) => {
      if (c === "nod" || c === "heard") fire("nod");
      else if (c === "tap" || c === "behind") fire("tap");
      else if (c === "alarm" || c === "hot") { fire("scare"); setMood(4, 4000); }
      else if (c === "proud" || c === "celebrate") { setMood(5, 4500); setTimeout(() => fire("wink"), 600); }
      else if (c === "angry") setMood(3, 4000);
      else if (c === "eightysix") setMood(1, 3000);
    };
    const off = fuego.listen(act);
    let t: any = 0;
    if (cue) t = setTimeout(() => act(cue), 250);
    return () => { off(); clearTimeout(t); clearTimeout(back); api = null; };
  }
</script>
<Rv artboard="FuegoMini" sm="Mini" w={size * 1.25} h={size * 1.25} {setup} label={tx("Fuego, the kitchen flame")} style="width:{size}px;height:{size}px"><img src={STILL} alt="" width={size} height={size} style="object-fit:contain" /></Rv>
