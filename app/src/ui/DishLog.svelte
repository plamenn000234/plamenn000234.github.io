<script lang="ts">
  import { t as tx, dloc } from "../core/i18n.svelte";
  // What this kitchen knows about a dish: how often it was cooked, whether to cook it again, a note, and a photo of the plate.
  // All of it stays on the device; the photo is not in the backup file, because photos are too big for it (MyPhoto).
  import Button from "./Button.svelte";
  import MyPhoto from "./MyPhoto.svelte";
  import Again from "./Again.svelte";
  import { history } from "../core/diary";
  import { cookedNow, cookedOn, diary, forget } from "../core/diary.svelte";
  import { dayOf } from "../core/week";
  import { noteOf, notes, setNote } from "../core/notes.svelte";
  import { foldersOf } from "../core/folders.svelte";
  import { byId } from "../core/catalog";
  import FolderSheet from "./FolderSheet.svelte";
  import { toast } from "../core/ui.svelte";
  let { id, name, photo = $bindable() }: { id: string; name: string; photo?: string } = $props();
  const H = $derived(history(diary.v, id));
  const note = $derived.by(() => { void notes.v; return noteOf(id); });
  const inF = $derived(foldersOf(id));
  let folder = $state(false), edit = $state(false), draft = $state("");
  const save = () => { setNote(id, draft); edit = false; toast.show(tx("Note saved")); };
  const last = $derived(H.last ? dayOf(H.last, 0).toLocaleDateString(dloc(), { day: "numeric", month: "long" }) : "");
</script>
<section class="log">
  <h2>{tx("In your kitchen")}</h2>
  {#if H.n}<p class="n">{tx("Times cooked")}: <b>{H.n}</b>. {tx("Last time")}: {last}. <a href="#diary">{tx("Cooking diary")}</a></p>{/if}
  <div class="two"><Button small icon={cookedOn(id) ? "check" : "flame"} pressed={cookedOn(id)} onclick={() => (cookedOn(id) ? forget(id) : cookedNow([id]))}>{tx(cookedOn(id) ? "Cooked today" : "I cooked it today")}</Button>{#if byId.has(id)}<Button small icon="book" pressed={inF.length > 0} onclick={() => (folder = true)}>{inF.length === 1 ? inF[0].n : inF.length ? inF.length + " " + tx("folders") : tx("Put in a folder")}</Button>{/if}</div>
  {#if H.n}<p>{tx("Would you cook it again?")}</p>
  <Again {id} {name} />{/if}
  {#if edit}<label class="tf"><span>{tx("My notes")}</span><!-- svelte-ignore a11y_autofocus --><textarea rows="4" bind:value={draft} maxlength="2000" autofocus placeholder={tx("e.g. Less chilli for the children. Ten minutes longer in our oven.")}></textarea></label>
    <div class="two"><Button small kind="pri" icon="check" onclick={save}>{tx("Save note")}</Button><Button small onclick={() => (edit = false)}>{tx("Cancel")}</Button></div>
  {:else if note}<div class="nt"><p>{note}</p><button onclick={() => { draft = note; edit = true; }}>{tx("Edit")}</button></div>{/if}
  <MyPhoto {id} {name} bind:photo>{#if !edit && !note}<Button small icon="edit" onclick={() => { draft = ""; edit = true; }}>{tx("Add a note")}</Button>{/if}</MyPhoto>
  {#if folder}<FolderSheet {id} {name} onclose={() => (folder = false)} />{/if}
</section>
<style>
  .log { display: grid; gap: 12px; margin-top: 36px; max-width: 68ch; } h2 { margin: 0; } p { margin: 0; } .n { color: var(--ink-2); } .n a { color: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; } .n b { color: var(--ink); } .two { display: flex; flex-wrap: wrap; gap: 8px; }
  .tf { display: grid; gap: 5px; font-size: 13px; color: var(--muted); } textarea { width: 100%; padding: 12px 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font: inherit; font-size: 16px; line-height: 1.45; resize: vertical; } textarea:focus { outline: 2px solid var(--ink); }
  .nt { display: flex; align-items: flex-start; gap: 12px; padding: 12px 0; box-shadow: inset 0 1px 0 var(--line), inset 0 -1px 0 var(--line); } .nt p { flex: 1; white-space: pre-line; font-size: 16px; overflow-wrap: anywhere; } .nt button { border: 0; background: none; min-height: 44px; padding: 0 4px; margin: -8px 0; color: var(--ink-2); font-size: 14.5px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
</style>
