<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // A class (teacher mode). Teacher: join code, modules to do with due dates, a progress table of every student, CSV.
  // Student: what the teacher assigned, with their own progress, and leave the class.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import { cloud, api, tryApi } from "../core/cloud.svelte";
  import { LD } from "../core/learn";
  import { modDone } from "../core/learnProgress.svelte";
  import { LP } from "../core/learnProgress.svelte";
  import { pushProgress, loadClasses, type Assign, type Prog } from "../core/classes";
  import { saveFile, fileBase } from "../core/files";
  import { toast, copyText, shareText } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  let { id }: { id: string } = $props();
  type St = { uid: string; name: string; prog: Partial<Prog>; at: number };
  let c = $state<{ id: string; name: string; role: string; code?: string; assign: Assign[] } | null>(null), sts = $state<St[]>([]), err = $state("");
  let pick = $state<Record<string, string | null>>({}), editing = $state(false);
  async function load() {
    try {
      const j = await api("GET", "/classes/" + id); c = j.class; sts = j.students || []; err = "";
      pick = Object.fromEntries(c!.assign.map((a) => [a.m, a.due]));
      if (c!.role === "student") pushProgress(await loadClasses().catch(() => undefined));
    } catch (e: any) { err = e?.code || "server"; }
  }
  $effect(() => { if (cloud.signed) load(); });
  const teacher = $derived(c?.role === "teacher");
  const invite = $derived(c?.code ? `Join my class “${c.name}” in Toquebook: Learn → Classes → Join with a code: ${c.code}` : "");
  const mod = (mid: string) => LD.mods.find((m) => m.id === mid);
  function toggle(mid: string) { const n = { ...pick }; if (mid in n) delete n[mid]; else n[mid] = ""; pick = n; }
  async function saveAssign() {
    const assign = LD.mods.filter((m) => m.id in pick).map((m) => ({ m: m.id, due: pick[m.id] || "" }));
    if (await tryApi(() => api("PATCH", "/classes/" + id, { assign }))) { editing = false; toast.show(tx("Saved. Students see it in Learn")); load(); }
  }
  const cell = (p: Partial<Prog>, mid: string) => p.mods?.[mid];
  const late = (due: string) => !!due && due < new Date().toISOString().slice(0, 10);
  function csv() {
    const A = c!.assign, head = ["Student", "Lessons done", ...A.flatMap((a) => [(mod(a.m)?.t || a.m) + " lessons", (mod(a.m)?.t || a.m) + " test %", (mod(a.m)?.t || a.m) + " passed"])];
    const rows = sts.map((s) => [s.name, (s.prog.done || 0) + "/" + (s.prog.all || 0), ...A.flatMap((a) => { const x = cell(s.prog, a.m); return x ? [x[0] + "/" + x[1], String(x[2]), x[3] ? "yes" : "no"] : ["0", "", "no"]; })]);
    const q = (v: string) => (/[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
    saveFile(fileBase(c!.name) + "_progress.csv", "﻿" + [head, ...rows].map((r) => r.map(q).join(",")).join("\n"));
  }
  let arm = $state("");
  function confirm(k: string, f: () => void) { if (arm !== k) { arm = k; setTimeout(() => { if (arm === k) arm = ""; }, 3500); return; } arm = ""; f(); }
  async function removeSt(uid: string) { if (await tryApi(() => api("DELETE", `/classes/${id}/members/${uid}`))) load(); }
  async function leave() { if (await tryApi(() => api("DELETE", `/classes/${id}/members/${cloud.a.user?.id}`))) { await loadClasses().catch(() => {}); toast.show(tx("You left the class")); router.go("#learn"); } }
  async function del() { if (await tryApi(() => api("DELETE", "/classes/" + id))) { await loadClasses().catch(() => {}); toast.show(tx("Class deleted")); router.go("#learn"); } }
  async function newCode() { if (await tryApi(() => api("PATCH", "/classes/" + id, { newCode: true }))) { toast.show(tx("New code made. The old one no longer works")); load(); } }
</script>
<div class="page">
  <a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a>
  {#if !cloud.signed}<Empty title={tx("Sign in first")}>{tx("Classes are part of the optional account.")}<div class="ea"><Button href="#account">{tx("Account")}</Button></div></Empty>
  {:else if err}<Empty title={err === "not_member" ? tx("You are not in this class") : tx("Could not open the class")}><div class="ea"><Button onclick={load}>{tx("Try again")}</Button></div></Empty>
  {:else if !c}<p class="note">{tx("Loading…")}</p>
  {:else}
    <div class="head"><p class="eyebrow">{teacher ? tx("Class · you teach") : tx("Class")}</p><h1>{c.name}</h1></div>
    <LearnLoad>
    {#if teacher}
      {#if c.code}<section class="card pad st">
        <h2>{tx("Invite students")}</h2>
        <div class="code"><b class="num">{c.code}</b><span class="acts"><Button small icon="copy" onclick={() => copyText(c!.code!, "Code copied")}>{tx("Copy")}</Button><Button small icon="share" onclick={() => shareText("Join my class", invite)}>{tx("Share")}</Button></span></div>
        <p class="note">{tx("Students sign in with a free account and join in Learn. You see their lessons and test scores, nothing else from their app.")}</p>
      </section>{/if}
      <section class="card pad st">
        <div class="sh"><h2>{tx("Modules to do")} · {c.assign.length}</h2><Button small icon={editing ? "close" : "tools"} onclick={() => (editing = !editing)}>{editing ? tx("Cancel") : tx("Change")}</Button></div>
        {#if editing}
          <ul class="ml">{#each LD.mods as m (m.id)}<li><label><input type="checkbox" checked={m.id in pick} onchange={() => toggle(m.id)} /><span><b>{m.n}. {m.t}</b><small>{m.L.length} {tx("lessons")}</small></span></label>
            {#if m.id in pick}<input type="date" aria-label="Due date for {m.t}" value={pick[m.id] || ""} onchange={(e) => (pick = { ...pick, [m.id]: (e.target as HTMLInputElement).value })} />{/if}</li>{/each}</ul>
          <div class="acts"><Button kind="pri" icon="check" onclick={saveAssign}>{tx("Save")}</Button></div>
        {:else if c.assign.length}<ul class="ml">{#each c.assign as a (a.m)}<li><span><b>{mod(a.m)?.t || a.m}</b><small>{a.due ? tx("Due") + " " + a.due : tx("No due date")}</small></span></li>{/each}</ul>
        {:else}<p class="note">{tx("Pick the modules your students should do, with a due date if you like.")}</p>{/if}
      </section>
      <section class="card pad st">
        <div class="sh"><h2>{tx("Students")} · {sts.length}</h2>{#if sts.length}<Button small icon="share" onclick={csv}>CSV</Button>{/if}</div>
        {#if !sts.length}<p class="note">{tx("No students yet. Share the code.")}</p>
        {:else}<div class="tw"><table class="pt">
          <thead><tr><th>{tx("Student")}</th><th>{tx("Lessons")}</th>{#each c.assign as a (a.m)}<th title={mod(a.m)?.t}>{mod(a.m)?.n ?? "?"}{a.due ? " · " + a.due.slice(5) : ""}</th>{/each}<th></th></tr></thead>
          <tbody>{#each sts as s (s.uid)}<tr><td><b>{s.name}</b>{#if s.at}<small>{tx("seen")} {new Date(s.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</small>{/if}</td><td class="num">{s.prog.done || 0}/{s.prog.all || "–"}</td>
            {#each c.assign as a (a.m)}{@const x = cell(s.prog, a.m)}<td class="num" class:ok={x && x[3]} class:late={(!x || !x[3]) && late(a.due)}>{#if x}{x[0]}/{x[1]}{x[2] ? " · " + x[2] + "%" : ""}{x[3] ? " ✓" : ""}{:else}–{/if}</td>{/each}
            <td><button class="x" class:arm={arm === "s:" + s.uid} aria-label="Remove {s.name}" onclick={() => confirm("s:" + s.uid, () => removeSt(s.uid))}>{#if arm === "s:" + s.uid}{tx("Remove?")}{:else}<Icon name="close" size={14} />{/if}</button></td></tr>{/each}</tbody>
        </table></div>
        <p class="note">{tx("Each cell: lessons done / lessons · best test score · ✓ test passed. Red: not passed and past the due date.")}</p>{/if}
      </section>
      <section class="card pad st"><div class="acts"><Button icon="tools" onclick={newCode}>{tx("New invite code")}</Button><Button icon="trash" onclick={() => confirm("del", del)}>{arm === "del" ? tx("Tap again: delete the class") : tx("Delete class")}</Button></div></section>
    {:else}
      <section class="card pad st">
        <h2>{tx("From your teacher")}</h2>
        {#if c.assign.length}<ul class="ml">{#each c.assign as a (a.m)}{@const m = mod(a.m)}{#if m}{@const k = modDone(m)}{@const q = LP.v.quiz[m.id]}
          <li><a href="#m-{m.id}"><span><b>{m.n}. {m.t}</b><small>{k} {tx("of")} {m.L.length} {tx("lessons")}{q?.pass ? " · " + tx("test") + " " + q.best + "% ✓" : ""}{a.due ? " · " + tx("due") + " " + a.due : ""}</small></span>{#if !q?.pass && late(a.due)}<em class="lt">{tx("Overdue")}</em>{/if}<Icon name="fwd" size={16} /></a></li>{/if}{/each}</ul>
        {:else}<p class="note">{tx("Your teacher has not assigned modules yet.")}</p>{/if}
        <p class="note">{tx("Your teacher sees your lessons done and test scores. Nothing else from your app.")}</p>
      </section>
      <section class="card pad st"><div class="acts"><Button icon="back" onclick={() => confirm("leave", leave)}>{arm === "leave" ? tx("Tap again to leave") : tx("Leave this class")}</Button></div></section>
    {/if}
    </LearnLoad>
  {/if}
</div>
<style>
  .back { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; color: var(--ink-2); margin: 16px 0 4px; padding: 6px 12px 6px 8px; border-radius: 999px; background: var(--surface); box-shadow: var(--sh-1); }
  .head { margin: 14px 0 10px; display: grid; gap: 6px; }
  .ea { display: flex; justify-content: center; margin-top: 12px; }
  .st { display: grid; gap: 12px; margin-top: 14px; max-width: 900px; } .st h2 { font-size: 18px; }
  .sh { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .code { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; border-radius: var(--r-s); background: var(--sunk); }
  .code b { font: 700 28px var(--f-display); letter-spacing: .14em; }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; }
  .ml { list-style: none; margin: 0; padding: 0; }
  .ml li { display: flex; align-items: center; gap: 10px; padding: 10px 0; box-shadow: inset 0 -1px 0 var(--hair); } .ml li:last-child { box-shadow: none; }
  .ml label, .ml a { flex: 1; display: flex; align-items: center; gap: 12px; cursor: pointer; color: var(--ink); min-width: 0; }
  .ml label input { width: 20px; height: 20px; accent-color: var(--accent); flex: none; }
  .ml span { flex: 1; display: grid; min-width: 0; } .ml b { font-weight: 600; font-size: 15px; } .ml small { font-size: 12.5px; color: var(--muted); }
  .ml input[type="date"] { border: 0; border-radius: 8px; background: var(--sunk); padding: 6px 8px; font: inherit; font-size: 13px; }
  .lt { font-style: normal; font-size: 12px; font-weight: 700; color: var(--warn); }
  .tw { overflow-x: auto; margin: 0 -4px; }
  .pt { border-collapse: collapse; width: 100%; font-size: 13.5px; }
  .pt th { text-align: left; font-size: 12px; color: var(--muted); font-weight: 600; padding: 6px 8px; white-space: nowrap; box-shadow: inset 0 -1px 0 var(--hair); }
  .pt td { padding: 8px; box-shadow: inset 0 -1px 0 var(--hair); white-space: nowrap; } .pt td b { display: block; font-weight: 600; } .pt td small { font-size: 11.5px; color: var(--muted); }
  .pt td.ok { color: var(--ok); font-weight: 600; } .pt td.late { color: var(--warn); }
  .x { width: 32px; height: 32px; border: 0; border-radius: 999px; background: transparent; color: var(--muted); display: grid; place-items: center; font-size: 12px; flex: none; }
  .x.arm { width: auto; padding: 0 10px; background: var(--warn); color: #fff; }
</style>
