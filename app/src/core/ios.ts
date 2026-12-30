// The iPhone app (Capacitor iOS, ios/). Builds the same window.ChefsheetApp bridge the Android app has, on top of the
// native Toquebook plugin (ios/App/App/ToquebookPlugin.swift), so the screens need no iPhone-only code. The Android
// bridge answers at once; here calls go to native code in the background. Also takes what only the iPhone app sends:
// a screen to open from Spotlight, Siri, a Home Screen quick action or a notification tap.
import { registerPlugin } from "@capacitor/core";
import { timers, toast } from "./ui.svelte";

interface TQ {
  setTimer(o: { id: string; endAt: number; label: string }): Promise<void>;
  cancelTimer(o: { id: string }): Promise<void>;
  setReminder(o: { id: string; at: number; title: string; text: string }): Promise<void>;
  cancelReminder(o: { id: string }): Promise<void>;
  saveFile(o: { name: string; mime: string; base64: string }): Promise<{ done: boolean }>;
  shareText(o: { title: string; text: string }): Promise<{ done: boolean }>;
  copyText(o: { text: string }): Promise<void>;
  keepScreenOn(o: { on: boolean }): Promise<void>;
  haptic(o: { kind: "tap" | "alarm" | "success" }): Promise<void>;
  requestReview(): Promise<void>;
  appleSignIn(): Promise<{ identityToken: string; authorizationCode: string; user: string; email: string; name: string }>;
  googleSignIn(o: { clientId: string }): Promise<{ idToken: string }>;
  speak(o: { text: string; lang: string }): Promise<void>;
  hush(): Promise<void>;
  info(): Promise<{ version: string; build: string }>;
  addListener(ev: "open", f: (d: { hash?: string; timer?: number; label?: string }) => void): Promise<unknown>;
}
export const TQ = registerPlugin<TQ>("Toquebook");

const quiet = (p: Promise<unknown>) => { p.catch(() => {}); };

export function installIOS() {
  document.documentElement.classList.add("ios-app");
  (window as any).ChefsheetApp = {
    platform: "ios",
    ready() {},
    setTimer: (id: string, endAt: number, label: string) => quiet(TQ.setTimer({ id, endAt, label })),
    cancelTimer: (id: string) => quiet(TQ.cancelTimer({ id })),
    setReminder: (id: string, at: number, title: string, text: string) => quiet(TQ.setReminder({ id, at, title, text })),
    cancelReminder: (id: string) => quiet(TQ.cancelReminder({ id })),
    // The share sheet opens (Save to Files, Mail, AirDrop, Print...); "ok" = it was handed over.
    saveFile(name: string, mime: string, base64: string) {
      TQ.saveFile({ name, mime, base64 }).catch(() => toast.show("Could not save the file. Use Copy."));
      return "ok";
    },
    shareText: (title: string, text: string) => quiet(TQ.shareText({ title, text })),
    copyText: (text: string) => quiet(TQ.copyText({ text })),
    keepScreenOn: (on: boolean) => quiet(TQ.keepScreenOn({ on })),
    haptic: (kind: "tap" | "alarm" | "success" = "tap") => quiet(TQ.haptic({ kind })),
    // Sentences are read one after another; without a voice for the language the page says so (voice.svelte.ts).
    speak: (text: string, lang: string) => { TQ.speak({ text, lang }).catch(() => (window as any).chefsheetVoice?.()); },
    hush: () => quiet(TQ.hush()),
    requestReview: () => quiet(TQ.requestReview()),
    // Both answer with a promise; it fails with code "canceled" when the cook closes the sheet (cloud.svelte.ts, iosButtons).
    appleSignIn: () => TQ.appleSignIn(),
    googleSignInIOS: (clientId: string) => TQ.googleSignIn({ clientId }),
  };
  // Spotlight, Siri and Shortcuts, quick actions, notification taps. Waits in native code until this listener is on.
  quiet(TQ.addListener("open", (d) => {
    if (d.timer && d.timer > 0) { location.hash = "#tools"; timers.add(Math.round(d.timer), d.label || Math.round(d.timer / 60) + " min"); return; }
    if (d.hash && d.hash.startsWith("#")) location.hash = d.hash;
  }));
}
