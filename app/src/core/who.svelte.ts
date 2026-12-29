// Who the app is for on this device: someone cooking at home, or at work in a kitchen. Reactive, so the tabs and Today follow at once.
import { read, KEYS } from "./store.svelte";
export const who = $state({ home: read<string>(KEYS.role, "") === "home" });
