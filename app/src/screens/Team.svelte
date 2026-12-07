<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Kitchen mode: one screen for a shared kitchen. Prep board (live), house cards (versions, "read" by each cook), team and invite code.
  import Icon from "../ui/Icon.svelte";
  import { por } from "../core/util";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import Seg from "../ui/Seg.svelte";
  import Board from "./Board.svelte";
  import { cloud, api, tryApi, refresh } from "../core/cloud.svelte";
  import { read, KEYS } from "../core/store.svelte";
  import { mineSave, euAlgs, type Mine } from "../core/catalog";
  import { toast, copyText, shareText } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  let { id }: { id: string } = $props();
  type Member = { uid: string; name: string; role: "owner" | "chef" | "cook" };
  type KR = { id: string; name: string; data: Mine; at: number; ver: number; note: string; by: string; read: boolean; readBy?: string[] };
  let sec = $state(0), picked = false;
  let k = $state<{ id: string; name: string; code: string | null } | null>(null), role = $state(""), me = $state(""), members = $state<Member[]>([]), recs = $state<KR[]>([]), err = $state("");
  const ROLE: Record<string, string> = { owner: "Head chef", chef: "Chef", cook: "Cook" };
  async function load() {
    try {
      const j = await api("GET", "/kitchens/" + id); k = j.kitchen; role = j.role; me = j.me; members = j.members;
      recs = (await api("GET", "/kitchens/" + id + "/recipes")).list; err = "";
      if (!picked) { picked = true; sec = members.length < 2 && role === "owner" ? 2 : recs.some((r) => !r.read) ? 1 : 0; }
    } catch (e: any) { err = e?.code || "server"; }
  }
  $effect(() => { if (cloud.signed) load(); });
  const canEdit = $derived(role === "owner" || role === "chef");
  const invite = $derived(k?.code ? `Join our kitchen “${k.name}” in Toquebook: Settings → Account → Join with a code: ${k.code}` : "");
  let arm = $state("");
  function confirm(x: string, f: () => void) { if (arm !== x) { arm = x; setTimeout(() => { if (arm === x) arm = ""; }, 3500); return; } arm = ""; f(); }
  async function setRole(uid: string, r: string) { if (await tryApi(() => api("PATCH", `/kitchens/${id}/members/${uid}`, { role: r }))) { toast.show(tx("Role changed")); load(); } }
  async function remove(uid: string) {
    if (!(await tryApi(() => api("DELETE", `/kitchens/${id}/members/${uid}`)))) return;
    if (uid === me) { await refresh(); toast.show(tx("You left the kitchen")); router.go("#account"); } else load();
  }
  async function newCode() { if (await tryApi(() => api("PATCH", "/kitchens/" + id, { newCode: true }))) { toast.show(tx("New code made. The old one no longer works")); load(); } }
  async function delKitchen() { if (await tryApi(() => api("DELETE", "/kitchens/" + id))) { await refresh(); toast.show(tx("Kitchen deleted")); router.go("#account"); } }
  let rename = $state("");
  async function doRename() { const n = rename.trim(); if (!n) return; if (await tryApi(() => api("PATCH", "/kitchens/" + id, { name: n }))) { rename = ""; await refresh(); load(); } }

  /* recipes */
  const mine = read<Mine[]>(KEYS.mine, []);
  let pick = $state(""), note = $state("");
  const unread = $derived(recs.filter((r) => !r.read).length);
  async function share() {
    const r = mine.find((x) => x.id === pick); if (!r) { toast.show(tx("Pick one of your recipes")); return; }
    const j = await tryApi(() => api("PUT", `/kitchens/${id}/recipes/${r.id}`, { data: r, note: note.trim() }));
    if (j) { toast.show((j.ver > 1 ? "New version " + j.ver + ": " : "Shared with the kitchen: ") + r.name); pick = ""; note = ""; load(); }
  }
  /** Opens a house card: it is saved to my recipes (works offline on the line) and counted as read in this version. */
  async function open(r: KR) {
    mineSave(euAlgs({ ...r.data, id: r.id }));
    if (!r.read) { await tryApi(() => api("POST", `/kitchens/${id}/recipes/${r.id}/read`, {})); r.read = true; }
    router.go("#r-" + r.id);
  }

  async function unshare(rid: string) { if (await tryApi(() => api("DELETE", `/kitchens/${id}/recipes/${rid}`))) load(); }
</script>
<div class="page">
  <a class="back" href="#account"><Icon name="back" size={16} />{tx("Account")}</a>
  {#if !cloud.signed}<Empty title={tx("Sign in first")}>{tx("Kitchens are part of the optional account.")}<div class="ea"><Button href="#account">{tx("Account")}</Button></div></Empty>
  {:else if err}<Empty art={err === "offline" ? "offline" : ""} title={err === "no_kitchen" ? "You are not in this kitchen" : "Could not open the kitchen"}>{err === "offline" ? "No connection. Try again when you are online." : ""}<div class="ea"><Button onclick={load}>{tx("Try again")}</Button></div></Empty>
  {:else if !k}<p class="note">{tx("Loading…")}</p>
  {:else}
    <div class="head"><p class="eyebrow">{tx("Kitchen ·")} {ROLE[role]}</p><h1>{k.name}</h1></div>
    <div class="secs"><Seg options={[tx("Prep board"), tx("House cards") + (unread ? " · " + unread : ""), tx("Team")]} bind:value={sec} /></div>
    {#if sec === 0}<Board {id} embed />
    {:else if sec === 1}
    <section class="card pad st">
      <h2>{tx("House cards ·")} {recs.length}</h2>
      {#if recs.length}<ul class="ms">{#each recs as r (r.id)}<li><span class="nm"><b>{r.name}{#if !r.read}<em class="new">{tx("New")}</em>{/if}</b><small>v{r.ver}{r.note ? " · " + r.note : ""}{r.by ? " · " + r.by : ""} · {por(r.data.N)}</small>
          {#if r.readBy}<small class="rd">{tx("Read")} {r.readBy.length}/{members.length}{r.readBy.length ? ": " + r.readBy.join(", ") : ""}</small>{/if}</span>
        <Button small kind={r.read ? undefined : "pri"} onclick={() => open(r)}>{r.read ? tx("Open") : tx("Read")}</Button>
        {#if canEdit}<button class="x" class:arm={arm === "r:" + r.id} aria-label="Stop sharing {r.name}" onclick={() => confirm("r:" + r.id, () => unshare(r.id))}>{#if arm === "r:" + r.id}{tx("Remove?")}{:else}<Icon name="close" size={14} />{/if}</button>{/if}</li>{/each}</ul>
      {:else}<p class="note">{canEdit ? tx("Share your own tech cards so the whole team cooks them the same way. Every change makes a new version and each cook confirms reading it.") : tx("Your chef has not shared house cards yet.")}</p>{/if}
      {#if canEdit}{#if mine.length}<div class="add"><label class="tf"><span>{tx("Share or update one of my recipes")}</span><select bind:value={pick}><option value="">{tx("Pick a recipe…")}</option>{#each mine as r}<option value={r.id}>{r.name}</option>{/each}</select></label></div>
        <div class="add"><label class="tf"><span>{tx("What changed (optional)")}</span><input bind:value={note} maxlength="140" placeholder={tx("e.g. less salt, new plating")} /></label><Button icon="share" onclick={share}>{tx("Share")}</Button></div>
      {:else}<p class="note"><a href="#new">{tx("Make your own recipe")}</a> {tx("or use “Make it mine” on any library recipe, then share it here.")}</p>{/if}{/if}
    </section>
    {:else}
    {#if k.code}<section class="card pad st">
      <h2>{tx("Invite your team")}</h2>
      <div class="code"><b class="num">{k.code}</b><span class="acts"><Button small icon="copy" onclick={() => copyText(k!.code!, "Code copied")}>{tx("Copy")}</Button><Button small icon="share" onclick={() => shareText("Join our kitchen", invite)}>{tx("Share")}</Button></span></div>
      <p class="note">{tx("New people join as cooks. Cooks tick tasks and read recipes. Chefs also add tasks and share recipes.")}</p>
    </section>{/if}
    <section class="card pad st">
      <h2>{tx("Team ·")} {members.length}</h2>
      <ul class="ms">{#each members as m (m.uid)}<li><span class="av">{m.name.slice(0, 1).toUpperCase()}</span><span class="nm"><b>{m.name}{m.uid === me ? " (you)" : ""}</b><small>{ROLE[m.role]}</small></span>
        {#if role === "owner" && m.uid !== me}<select aria-label="Role of {m.name}" value={m.role} onchange={(e) => setRole(m.uid, (e.target as HTMLSelectElement).value)}><option value="cook">{tx("Cook")}</option><option value="chef">{tx("Chef")}</option><option value="owner">{tx("Head chef (hand over)")}</option></select>
          <button class="x" class:arm={arm === "m:" + m.uid} aria-label="Remove {m.name}" onclick={() => confirm("m:" + m.uid, () => remove(m.uid))}>{#if arm === "m:" + m.uid}{tx("Remove?")}{:else}<Icon name="close" size={14} />{/if}</button>{/if}
      </li>{/each}</ul>
    </section>
    <section class="card pad st">
      {#if role === "owner"}
        <div class="add"><label class="tf"><span>{tx("Rename the kitchen")}</span><input bind:value={rename} placeholder={k.name} maxlength="60" /></label><Button onclick={doRename}>{tx("Save")}</Button></div>
        <div class="acts"><Button icon="tools" onclick={newCode}>{tx("New invite code")}</Button><Button icon="trash" onclick={() => confirm("del", delKitchen)}>{arm === "del" ? "Tap again: delete for everyone" : "Delete kitchen"}</Button></div>
      {:else}<div class="acts"><Button icon="back" onclick={() => confirm("leave", () => remove(me))}>{arm === "leave" ? "Tap again to leave" : "Leave this kitchen"}</Button></div>{/if}
    </section>
    {/if}
  {/if}
</div>
<style>
  .back { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; color: var(--ink-2); margin: 16px 0 4px; padding: 6px 12px 6px 8px; border-radius: 999px; background: var(--surface); box-shadow: var(--sh-1); }
  .head { margin: 14px 0 14px; display: grid; gap: 6px; }
  .ea { display: flex; justify-content: center; margin-top: 12px; }
  .st { display: grid; gap: 12px; margin-top: 14px; max-width: 760px; } .st h2 { font-size: 18px; }
  .code { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; border-radius: var(--r-s); background: var(--sunk); }
  .code b { font: 700 28px var(--f-display); letter-spacing: .14em; }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; }
  .ms { list-style: none; margin: 0; padding: 0; display: grid; }
  .ms li { display: flex; align-items: center; gap: 10px; padding: 10px 0; box-shadow: inset 0 -1px 0 var(--hair); }
  .ms li:last-child { box-shadow: none; }
  .nm { flex: 1; display: grid; min-width: 0; } .nm b { font-weight: 600; font-size: 15px; } .nm small { font-size: 12.5px; color: var(--muted); }
  .av { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--sunk); font: 700 15px var(--f-display); flex: none; }
  .ms select { border: 0; border-radius: 8px; background: var(--sunk); padding: 7px 8px; font-size: 13px; max-width: 150px; }
  .x { width: 32px; height: 32px; border: 0; border-radius: 999px; background: transparent; color: var(--muted); display: grid; place-items: center; font-size: 12px; flex: none; }
  .x.arm { width: auto; padding: 0 10px; background: var(--warn); color: #fff; }
  .add { display: flex; gap: 8px; align-items: end; } .add .tf { flex: 1; }
  .secs { max-width: 760px; margin-bottom: 4px; }
  .new { font-style: normal; font-size: 11px; font-weight: 700; color: #fff; background: var(--accent); border-radius: 999px; padding: 2px 7px; margin-left: 6px; vertical-align: 2px; }
  .rd { color: var(--ink-2) !important; }
</style>
