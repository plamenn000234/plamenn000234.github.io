// Reading a step aloud, so nobody touches the phone with dough on the hands. The phone's own voice speaks: Android's text to
// speech through the bridge (a WebView has none of its own), the browser's voice elsewhere. Nothing leaves the device.
import { sentences, spoken } from "./speak";
import { withF } from "./region";
import { toast } from "./ui.svelte";
const K = "cs-voice"; // a device setting, outside bb-*: not in backups or sync
export type Said = [text: string, lang: "en" | "es"];

class Voice {
  on = $state((() => { try { return localStorage.getItem(K) === "1"; } catch { return false; } })());
  /** The app can speak here: an older Android version of the app has no voice, and then there is no button either. */
  get can() { return !!window.ChefsheetApp?.speak || (!window.ChefsheetApp && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window); }
  toggle() { this.on = !this.on; try { if (this.on) localStorage.setItem(K, "1"); else localStorage.removeItem(K); } catch {} if (!this.on) this.stop(); }
  say(parts: Said[]) {
    this.stop();
    const A = window.ChefsheetApp, all = parts.flatMap(([s, l]) => sentences(spoken(withF(s), l)).map((x) => [x, l] as const));
    try {
      if (A?.speak) { window.chefsheetVoice = () => { this.on = false; toast.show("This phone has no voice for reading. Add one in the phone settings, Text-to-speech"); }; for (const [x, l] of all) A.speak(x, l); return; }
      for (const [x, l] of all) { const u = new SpeechSynthesisUtterance(x); u.lang = l === "es" ? "es-ES" : "en-GB"; u.rate = .95; speechSynthesis.speak(u); }
    } catch {}
  }
  stop() { try { if (window.ChefsheetApp?.hush) window.ChefsheetApp.hush(); else if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch {} }
}
export const voice = new Voice();
