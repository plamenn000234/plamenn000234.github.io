<script lang="ts">
  import { withF } from "../core/region";
  // Station practice under a lesson: do the task on the section, tick the criteria,
  // then the chef or teacher checks the work and signs it off on this phone (name and date).
  import { t as tx, dloc } from "../core/i18n.svelte";
  import Icon from "./Icon.svelte";
  import Button from "./Button.svelte";
  import RecipeRow from "./RecipeRow.svelte";
  import type { Lesson } from "../core/learn";
  import { byId } from "../core/catalog";
  import { LP, prac, pracOf, tickCrit, signOff, unsign } from "../core/learnProgress.svelte";
  import { photoGet, photoPut, photoDel, shrink } from "../core/photos";
  import { toast } from "../core/ui.svelte";
  let { l }: { l: Lesson } = $props();
  const pr = $derived(l.pr!);
  let rev = $state(0), open = $state(false), who = $state(LP.v.chef || ""), photo = $state<string | undefined>(undefined);
  $effect(() => { if (pracOf(l.id).ph) photoGet("pr:" + l.id).then((u) => (photo = u)); });
  const find = () => pr.r.map((id) => byId.get(id)).filter((r) => !!r);
  let recs = $state(find());
  // opened from a link on a cold start: the recipe library may still be loading
  $effect(() => { if (recs.length || !pr.r.length) return; const t = setInterval(() => { const r = find(); if (r.length) { recs = r; clearInterval(t); } }, 500), s = setTimeout(() => clearInterval(t), 20000); return () => { clearInterval(t); clearTimeout(s); }; });
  function tick(i: number) { tickCrit(l.id, i); rev++; }
  function sign() {
    const n = who.trim(); if (!n) { toast.show(tx("Write the name of the chef or teacher")); return; }
    LP.v.chef = n; signOff(l.id, n); open = false; rev++; toast.show(tx("Accepted. Yes, chef!"));
  }
  function undo() { unsign(l.id); rev++; }
  async function pick(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    try { const u = await shrink(f); await photoPut("pr:" + l.id, u); photo = u; prac(l.id).ph = true; LP.save(); rev++; }
    catch { toast.show(tx("This file is not an image")); }
  }
  async function rmPhoto() { await photoDel("pr:" + l.id).catch(() => {}); photo = undefined; prac(l.id).ph = false; LP.save(); rev++; }
</script>
{#key rev}{@const p = pracOf(l.id)}{@const all = p.c.length === pr.c.length}
<section class="sp" class:ok={!!p.by}>
  <div class="hd"><span class="ic"><Icon name="kitchen" size={20} /></span><div><p class="eyebrow">{tx("Station practice")}</p><b>{withF(pr.t)}</b></div></div>
  <ul class="cr">
    {#each pr.c as c, i}<li><button class:on={p.c.includes(i)} disabled={!!p.by} aria-pressed={p.c.includes(i)} onclick={() => tick(i)}><span class="bx">{#if p.c.includes(i)}<Icon name="check" size={14} />{/if}</span><span>{withF(c)}</span></button></li>{/each}
  </ul>
  {#if recs.length}<p class="sub">{tx("Practise on these tech cards")}</p><div class="group">{#each recs as r (r.id)}<RecipeRow {r} />{/each}</div>{/if}
  <div class="ph">
    {#if photo}<img src={photo} alt={tx("Your work")} /><button class="lnk" onclick={rmPhoto}>{tx("Remove photo")}</button>
    {:else}<label class="lnk add"><input type="file" accept="image/*" capture="environment" onchange={pick} /><Icon name="plus" size={16} />{tx("Add a photo of your work")}</label>{/if}
  </div>
  {#if p.by}
    <div class="sg"><Icon name="check" size={18} /><span><b>{tx("Accepted by")} {p.by}</b><small>{new Date(p.at || Date.now()).toLocaleDateString(dloc(), { day: "numeric", month: "long", year: "numeric" })} · {tx("in your skills passport")}</small></span><button class="lnk" onclick={undo}>{tx("Undo")}</button></div>
  {:else if open}
    <div class="so card pad">
      <p class="note">{tx("Chef or teacher: check the work against every point above, then sign with your name.")}</p>
      <label class="tf"><span>{tx("Chef or teacher")}</span><input bind:value={who} maxlength="60" placeholder={tx("Name and role, e.g. Chef Ana Ruiz")} autocomplete="off" /></label>
      <div class="ac"><Button kind="pri" icon="check" onclick={sign}>{tx("Accept the work")}</Button><Button onclick={() => (open = false)}>{tx("Cancel")}</Button></div>
    </div>
  {:else}
    <div class="ac"><Button kind={all ? "pri" : "line"} disabled={!all} onclick={() => (open = true)}>{tx("Chef sign-off")}</Button>{#if !all}<small class="muted">{p.c.length} {tx("of")} {pr.c.length} · {tx("tick every point first")}</small>{/if}</div>
  {/if}
</section>
{/key}
<style>
  .sp { display: grid; gap: 12px; padding: 16px 18px; border-radius: var(--r); background: var(--surface); box-shadow: var(--sh-1), inset 3px 0 0 var(--ink); }
  .sp.ok { box-shadow: var(--sh-1), inset 3px 0 0 var(--ok); }
  .hd { display: flex; gap: 12px; align-items: flex-start; } .hd b { display: block; font-size: 15.5px; line-height: 1.45; margin-top: 2px; }
  .ic { width: 40px; height: 40px; border-radius: var(--r); background: var(--sunk); display: grid; place-items: center; flex: none; }
  .cr { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .cr button { display: flex; gap: 10px; align-items: flex-start; width: 100%; text-align: left; padding: 10px 12px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: var(--ink); font-size: 14.5px; line-height: 1.4; }
  .cr button:disabled { cursor: default; opacity: 1; }
  .bx { width: 22px; height: 22px; border-radius: var(--r-c); flex: none; display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px var(--muted); background: var(--surface); }
  .cr button.on .bx { background: var(--ok); color: #fff; box-shadow: none; }
  .sub { font-size: 13px; font-weight: 600; color: var(--muted); margin-top: 2px; }
  .ph { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; } .ph img { width: 96px; height: 96px; object-fit: cover; border-radius: var(--r); }
  .lnk { border: 0; background: none; padding: 6px 0; color: var(--accent); font-weight: 600; font-size: 14px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .add input { position: absolute; width: 1px; height: 1px; opacity: 0; }
  .sg { display: flex; gap: 10px; align-items: center; padding: 12px 14px; border-radius: var(--r-s); background: var(--ok-soft); }
  .sg :global(svg) { color: var(--ok); flex: none; } .sg span { flex: 1; display: grid; } .sg small { font-size: 12.5px; color: var(--ink-2); }
  .so { display: grid; gap: 10px; }
  .ac { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
</style>
