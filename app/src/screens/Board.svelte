<script lang="ts">
  import { fmtDay } from "../core/files";
  import { t as tx, tf, tp, rt } from "../core/i18n.svelte";
  // Live prep board of a shared kitchen. Chefs add tasks, everyone ticks them; the screen asks the server
  // for changes every few seconds while it is open, so the whole team sees the same board.
  import Icon from "../ui/Icon.svelte";
  import { por, wholeP } from "../core/util";
  import Button from "../ui/Button.svelte";
  import Seg from "../ui/Seg.svelte";
  import Empty from "../ui/Empty.svelte";
  import { cloud, api, tryApi } from "../core/cloud.svelte";
  import { ord, portions } from "../core/kitchen.svelte";
  import { byId } from "../core/catalog";
  import { toast } from "../core/ui.svelte";
  import { day } from "../core/day.svelte";
  import { plusDays } from "../core/year";
  import { undoable } from "../core/undo";
  import { router } from "../core/router.svelte";
  type Shared = { name: string; date: string; pax: number; reserve: number; lines: any[]; list: { id: string; t: string; p: number }[] };
  let shared = $state<{ order: Shared | null; by?: string; at?: number }>({ order: null }), orev = -1;
  async function loadOrder() { try { shared = await api("GET", `/kitchens/${id}/order`); } catch {} }
  let { id, embed = false }: { id: string; embed?: boolean } = $props();
  type Task = { id: string; text: string; qty: string; who: string; done: number; by: string; at: number };
  let di = $state(0), tasks = $state<Task[]>([]), rev = $state(0), role = $state(""), name = $state(""), err = $state(""), loaded = $state(false), live = $state(true);
  const d = $derived(plusDays(day.v, di)); // a board on a kitchen tablet stays open overnight
  async function meta() { try { const j = await api("GET", "/kitchens/" + id); role = j.role; name = j.kitchen.name; } catch (e: any) { err = e?.code || "server"; } }
  async function poll(force = false) {
    const at = d;
    try {
      const j = await api("GET", `/kitchens/${id}/board?day=${at}${force ? "" : "&rev=" + rev}`); live = true;
      if (at !== d) return; // the answer for a day that is no longer on the screen
      if (!j.same) { tasks = j.tasks; rev = j.rev; if (orev !== j.rev) { orev = j.rev; loadOrder(); } } loaded = true;
    } catch (e: any) { live = false; if (e?.code !== "offline") err = e?.code || "server"; }
  }
  $effect(() => { if (cloud.signed) meta(); });
  $effect(() => {
    void d; if (!cloud.signed) return; loaded = false; poll(true);
    const iv = setInterval(() => { if (document.visibilityState === "visible") poll(); }, 5000);
    return () => clearInterval(iv);
  });
  const canEdit = $derived(role === "owner" || role === "chef");
  const left = $derived(tasks.filter((t) => !t.done).length);
  async function tick(t: Task) {
    const done = !t.done; t.done = done ? 1 : 0; t.by = done ? cloud.a.user?.name || "" : "";
    if (!(await tryApi(() => api("PATCH", `/kitchens/${id}/board/${t.id}`, { done })))) { t.done = done ? 0 : 1; return; } poll(true);
  }
  let nt = $state({ text: "", qty: "", who: "" });
  async function add() {
    if (!nt.text.trim()) { toast.show(tx("Type the task")); return; }
    if (await tryApi(() => api("POST", `/kitchens/${id}/board`, { day: d, ...nt }))) { nt = { text: "", qty: "", who: nt.who }; poll(true); }
  }
  async function fromOrder() {
    const list = ord.v.lines.map((l) => { const r = byId.get(l.id); return r ? { text: rt(r), qty: tp(por(wholeP(portions(l)))) } : null; }).filter(Boolean);
    if (!list.length) { toast.show(tx("No tickets yet: the order is empty")); return; }
    const j = await tryApi(() => api("POST", `/kitchens/${id}/board`, { day: d, tasks: list }));
    if (j) { toast.show(tf("{0} dishes added to the board", j.added.length)); poll(true); }
  }
  async function shareOrder() {
    const o = ord.v, list = o.lines.map((l) => { const r = byId.get(l.id); return r ? { id: l.id, t: rt(r), p: wholeP(portions(l)) } : null; }).filter(Boolean);
    if (!list.length) { toast.show(tx("No tickets yet: the order is empty")); return; }
    const data = { name: o.name, date: o.date, pax: o.pax, reserve: o.reserve, lines: JSON.parse(JSON.stringify(o.lines)), list };
    if (await tryApi(() => api("PUT", `/kitchens/${id}/order`, { data }))) { toast.show(tx("The brigade sees this order now")); poll(true); }
  }
  function useOrder() {
    const s = shared.order; if (!s) return;
    const go = () => ord.set({ name: s.name, date: s.date, pax: s.pax, reserve: s.reserve, lines: s.lines, sid: null }), m = "It is your current order now";
    if (ord.v.lines.length) undoable(m, [ord], go); else { go(); toast.show(m); }
    router.go("#kitchen");
  }
  let arm = $state("");
  async function del(t: Task) {
    if (arm !== t.id) { arm = t.id; setTimeout(() => { if (arm === t.id) arm = ""; }, 3000); return; }
    arm = ""; if (await tryApi(() => api("DELETE", `/kitchens/${id}/board/${t.id}`))) poll(true);
  }
  const hm = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
</script>
<div class:page={!embed}>
  {#if !embed}<a class="back" href="#team-{id}"><Icon name="back" size={16} />{name || "Kitchen"}</a>{/if}
  {#if !cloud.signed}<Empty title={tx("Sign in first")}>{tx("The prep board is part of a shared kitchen.")}<div class="ea"><Button href="#account">{tx("Account")}</Button></div></Empty>
  {:else if err}<Empty title={tx(err === "no_kitchen" ? "You are not in this kitchen" : "Could not open the board")}><div class="ea"><Button onclick={() => { err = ""; meta(); poll(true); }}>{tx("Try again")}</Button></div></Empty>
  {:else}
    {#if !embed}<div class="head"><p class="eyebrow">{name} · <span class:off={!live}>{tx(live ? "live" : "offline, showing the last state")}</span></p><h1>{tx("Prep board")}</h1></div>{:else if !live}<p class="note off">{tx("Offline, showing the last state")}</p>{/if}
    <div class="bar"><Seg options={["Today", "Tomorrow"]} bind:value={di} /><span class="note">{loaded ? (tasks.length ? tf("{0} of {1} left", left, tasks.length) : "") : tx("Loading…")}</span></div>
    {#if loaded && !tasks.length}<p class="note emp">{tx(canEdit ? "No tasks yet. Add them below, or take the dishes from the current order." : "No tasks yet. Your chef adds them here.")}</p>{/if}
    {#if tasks.length}<ul class="tl card">{#each tasks as t (t.id)}
      <li class:done={!!t.done}>
        <button class="ck" role="checkbox" aria-checked={!!t.done} aria-label={t.text} onclick={() => tick(t)}>{#if t.done}<Icon name="check" size={16} />{/if}</button>
        <span class="tx"><b>{t.text}</b><small>{[t.qty, t.who ? "→ " + t.who : "", t.done && t.by ? tf("done by {0} {1}", t.by, hm(t.at)) : ""].filter(Boolean).join(" · ")}</small></span>
        {#if canEdit}<button class="x" class:arm={arm === t.id} aria-label={tf("Delete {0}", t.text)} onclick={() => del(t)}>{#if arm === t.id}{tx("Delete?")}{:else}<Icon name="close" size={14} />{/if}</button>{/if}
      </li>{/each}</ul>{/if}
    <section class="card pad so">
      <div class="soh"><b>{tx("Order for the brigade")}</b>{#if shared.order}<small>{shared.order.name || tx("Order")}{shared.order.date ? " · " + fmtDay(shared.order.date) : ""} {tx("· from")} {shared.by}</small>{/if}</div>
      {#if shared.order}<ul class="ol">{#each shared.order.list as x (x.id)}<li><a href="#r-{x.id}">{x.t}</a><b class="num">{tp(por(x.p))}</b></li>{/each}</ul>
        <div class="acts"><Button onclick={useOrder}>{tx("Use as my order")}</Button>{#if canEdit && ord.v.lines.length}<Button icon="share" onclick={shareOrder}>{tx("Share my current order instead")}</Button>{/if}</div>
      {:else}<p class="note">{tx(canEdit ? "Share your current order and every cook sees the dishes and portions." : "Your chef has not shared an order yet.")}</p>
        {#if canEdit && ord.v.lines.length}<div class="acts"><Button kind="pri" icon="share" onclick={shareOrder}>{tx("Share my current order")}</Button></div>{/if}{/if}
    </section>
    {#if canEdit}<section class="card pad form">
      <label class="tf"><span>{tx("Task")}</span><input bind:value={nt.text} placeholder={tx("e.g. Beef stock 20 L")} maxlength="160" onkeydown={(e) => e.key === "Enter" && add()} /></label>
      <div class="g2"><label class="tf"><span>{tx("Amount")}</span><input bind:value={nt.qty} placeholder={tx("e.g. 5 kg")} maxlength="40" /></label><label class="tf"><span>{tx("Who")}</span><input bind:value={nt.who} placeholder={tx("Name or station")} maxlength="40" /></label></div>
      <div class="acts"><Button kind="pri" icon="plus" onclick={add}>{tx("Add task")}</Button>{#if ord.v.lines.length}<Button icon="tool-prep" onclick={fromOrder}>{tx("Add dishes from the order")}</Button>{/if}</div>
    </section>{/if}
  {/if}
</div>
<style>
  .head { margin: 14px 0 14px; display: grid; gap: 6px; } .off { color: var(--warn); }
  .ea { display: flex; justify-content: center; margin-top: 12px; }
  .bar { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; max-width: 760px; }
  .emp { margin: 16px 0; }
  .tl { list-style: none; margin: 14px 0 0; padding: 4px 16px; max-width: 760px; }
  .tl li { display: flex; align-items: center; gap: 12px; padding: 12px 0; box-shadow: inset 0 -1px 0 var(--hair); }
  .tl li:last-child { box-shadow: none; }
  .ck { width: 28px; height: 28px; border-radius: var(--r-c); border: 2px solid var(--line); background: var(--surface); display: grid; place-items: center; color: #fff; flex: none; padding: 0; }
  .done .ck { background: var(--accent); border-color: var(--accent); }
  .tx { flex: 1; display: grid; min-width: 0; } .tx b { font-weight: 600; font-size: 15.5px; } .tx small { font-size: 12.5px; color: var(--muted); }
  .done .tx b { text-decoration: line-through; color: var(--muted); }
  .x { width: 32px; height: 32px; border: 0; border-radius: var(--r-c); background: transparent; color: var(--muted); display: grid; place-items: center; font-size: 12px; flex: none; }
  .x.arm { width: auto; padding: 0 10px; background: var(--warn); color: #fff; }
  .so { display: grid; gap: 10px; margin-top: 14px; max-width: 760px; } .soh { display: grid; gap: 2px; } .soh small { font-size: 12.5px; color: var(--muted); }
  .ol { list-style: none; margin: 0; padding: 0; } .ol li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; box-shadow: inset 0 -1px 0 var(--hair); font-size: 14.5px; } .ol a { color: var(--ink); font-weight: 600; } .ol b { white-space: nowrap; }
  .form { display: grid; gap: 12px; margin-top: 14px; max-width: 760px; }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; }
</style>
