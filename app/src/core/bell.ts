// The bell on the pass: two bright partials that ring out, a little detuned, and a short buzz.
// Made with WebAudio (no sound file). Used by "Service!" at the end of cook mode and by the rank-up ceremony.
import { haptic } from "./ui.svelte";
import { fuegoSet } from "./fuego.svelte";
let actx: AudioContext | null = null;
export function ding() {
  haptic(40);
  if (fuegoSet.v.bell === false) return; // Settings → Look → Bell sound off: the buzz only
  try {
    actx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    const now = actx.currentTime;
    for (const [f, g, d] of [[2093, 0.22, 1.6], [2637, 0.1, 1.1], [5200, 0.04, 0.4]] as const) {
      const o = actx.createOscillator(), v = actx.createGain(); o.type = "sine"; o.frequency.value = f;
      v.gain.setValueAtTime(0.0001, now); v.gain.exponentialRampToValueAtTime(g, now + 0.005); v.gain.exponentialRampToValueAtTime(0.0001, now + d);
      o.connect(v).connect(actx.destination); o.start(now); o.stop(now + d + 0.05);
    }
  } catch {}
}
