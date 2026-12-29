/** The text of a search field and the words searched with. The search follows the typing after a short stop, so that the
    letters never wait for it on a slow phone, and one letter is not a search yet. */
export class Typed {
  text = $state("");
  q = $state("");
  #t: ReturnType<typeof setTimeout> | undefined;
  constructor(s = "") { this.text = s; this.q = ready(s); }
  /** For oninput: the field has changed. */
  type = () => { clearTimeout(this.#t); if (ready(this.text)) this.#t = setTimeout(this.now, 140); else this.q = ""; };
  /** For onchange (Enter): search at once. */
  now = () => { clearTimeout(this.#t); this.q = ready(this.text); };
  clear = () => { clearTimeout(this.#t); this.text = ""; this.q = ""; }; // reads no state: an $effect may call it
}
const ready = (s: string) => (s.trim().length > 1 ? s : "");
