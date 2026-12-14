<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // A class (teacher mode). Teacher: join code, what the class should do (modules, single lessons, station practice,
  // class exams) with due dates, a progress table of every student, where the class goes wrong, a second teacher, CSV.
  // Student: what the teacher gave, with their own progress, class exams, and leave the class.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import ClassExam from "../ui/ClassExam.svelte";
  import { cloud, api, tryApi, deleteAccount } from "../core/cloud.svelte";
  import { LD, qOf } from "../core/learn";
  import { LP, modDone, cexOf, EXAM_PASS } from "../core/learnProgress.svelte";
  import { pushProgress, loadClasses, kind, classMods, isGuest, type Assign, type Prog } from "../core/classes";
  import { saveFile, fileBase } from "../core/files";
  import { toast, copyText, shareText } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  import { makePdf } from "../core/files";
  import { classExamQs } from "../core/learnProgress.svelte";
  // the paper version of a class exam: the same questions as on the phones, with an answer key
  const paper = (a: Assign) => makePdf(fileBase(a.t || "Class exam") + "_paper.pdf", async () => (await import("../core/printables")).paperTestPdf(a.t || "Class exam", "Toquebook · Class exam · " + (c?.name || ""), classExamQs(a.mods || [], a.n || 20, id + ":" + a.m.slice(2)), a.m, a.min));
  let { id: arg }: { id: string } = $props();
  // "#class-<id>" is the class, "#class-<id>.<exam id>" one of its class exams
  const id = $derived(arg.split(".")[0]), xid = $derived(arg.split(".")[1] || "");
  type St = { uid: string; name: string; prog: Partial<Prog>; at: number; guest?: boolean };
  type Tc = { uid: string; name: string; owner: boolean };
  let c = $state<{ id: string; name: string; role: string; code?: string; owner?: boolean; tcode?: string; assign: Assign[] } | null>(null), sts = $state<St[]>([]), tcs = $state<Tc[]>([]), err = $state("");
  let pick = $state<Record<string, string>>({}), editing = $state(false), openM = $state<Record<string, boolean>>({});
  async function load() {
    try {
      const j = await api("GET", "/classes/" + id); c = j.class; sts = j.students || []; tcs = j.teachers || []; err = "";
      pick = Object.fromEntries(c!.assign.filter((a) => kind(a) !== "x").map((a) => [a.m, a.due]));
      if (c!.role === "student") pushProgress(await loadClasses().catch(() => undefined));
    } catch (e: any) { err = e?.code || "server"; }
  }
  $effect(() => { if (cloud.signed && id) load(); });
  const teacher = $derived(c?.role === "teacher");
  const invite = $derived(c?.code ? `Join my class “${c.name}” in Toquebook: Learn → Classes → Join with the code ${c.code} and your name. No Google account needed.` : "");
  const mod = (mid: string) => LD.mods.find((m) => m.id === mid);
  const les = (a: Assign) => LD.byL.get(a.m.slice(2));
  const exams = $derived((c?.assign || []).filter((a) => kind(a) === "x"));
  /** A short column title for the progress table. */
  function head(a: Assign) {
    const k = kind(a), cut = (s: string) => (s.length > 16 ? s.slice(0, 15) + "…" : s);
    return k === "m" ? "M" + (mod(a.m)?.n ?? "?") : k === "x" ? cut(a.t || "Exam") : (k === "l" ? "L " : "P ") + cut(les(a)?.l.t || a.m.slice(2));
  }
  function full(a: Assign) {
    const k = kind(a), l = les(a);
    return k === "m" ? (mod(a.m)?.n ?? "?") + ". " + (mod(a.m)?.t || a.m) : k === "x" ? tx("Class exam") + ": " + (a.t || "") : (k === "l" ? tx("Lesson") + ": " : tx("Station practice") + ": ") + (l ? l.l.t : a.m.slice(2));
  }
  function toggle(k: string) { const n = { ...pick }; if (k in n) delete n[k]; else n[k] = ""; pick = n; }
  async function saveAll(assign: Assign[]) {
    if (await tryApi(() => api("PATCH", "/classes/" + id, { assign }))) { toast.show(tx("Saved. Students see it in Learn")); load(); return true; } return false;
  }
  async function saveAssign() {
    // keep the course order: each module, then its single lessons and practice
    const out: Assign[] = [];
    for (const m of LD.mods) {
      if (m.id in pick) out.push({ m: m.id, due: pick[m.id] || "" });
      for (const l of m.L) for (const p of ["l:", "p:"]) if (p + l.id in pick) out.push({ m: p + l.id, due: pick[p + l.id] || "" });
    }
    if (await saveAll([...out, ...exams])) editing = false;
  }
  // a new class exam
  let xOpen = $state(false), xT = $state(""), xM = $state<string[]>([]), xN = $state(20), xMin = $state(20), xDue = $state("");
  function newExam() { xOpen = true; xT = ""; xM = [...classMods(c!.assign)].filter((m) => mod(m)); xN = 20; xMin = 20; xDue = ""; }
  async function addExam() {
    if (!xM.length) { toast.show(tx("Pick at least one module")); return; }
    const x: Assign = { m: "x:" + Math.random().toString(36).slice(2, 8), due: xDue, t: xT.trim() || "Class exam", mods: LD.mods.filter((m) => xM.includes(m.id)).map((m) => m.id), n: xN, min: xMin };
    if (await saveAll([...c!.assign, x])) xOpen = false;
  }
  const delExam = (m: string) => saveAll(c!.assign.filter((a) => a.m !== m));
  const cell = (p: Partial<Prog>, mid: string) => p.mods?.[mid];
  const late = (due: string) => !!due && due < new Date().toISOString().slice(0, 10);
  /** What one student did with one thing given: [text, done, late]. */
  function res(s: St, a: Assign): [string, boolean, boolean] {
    const k = kind(a), p = s.prog;
    if (k === "m") { const x = cell(p, a.m); return x ? [x[0] + "/" + x[1] + (x[2] ? " · " + x[2] + "%" : "") + (x[3] ? " ✓" : ""), !!x[3], !x[3] && late(a.due)] : ["–", false, late(a.due)]; }
    if (k === "x") { const r = p.x?.[a.m.slice(2)]; return r ? [r.s + "%", r.s >= EXAM_PASS, false] : ["–", false, late(a.due)]; }
    const v = p.a?.[a.m]; return v ? ["✓", true, false] : ["–", false, late(a.due)];
  }
  function csv() {
    const A = c!.assign, head2 = ["Student", "Lessons done", ...A.flatMap((a) => (kind(a) === "m" ? [full(a) + " lessons", full(a) + " test %", full(a) + " passed"] : [full(a)]))];
    const rows = sts.map((s) => [s.name, (s.prog.done || 0) + "/" + (s.prog.all || 0), ...A.flatMap((a) => {
      const k = kind(a);
      if (k === "m") { const x = cell(s.prog, a.m); return x ? [x[0] + "/" + x[1], String(x[2]), x[3] ? "yes" : "no"] : ["0", "", "no"]; }
      if (k === "x") { const r = s.prog.x?.[a.m.slice(2)]; return [r ? r.s + "%" : ""]; }
      const v = s.prog.a?.[a.m]; return [k === "p" ? (v ? "signed by " + v : "no") : v ? "read" : "no"];
    })]);
    const q = (v: string) => (/[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
    saveFile(fileBase(c!.name) + "_progress.csv", "﻿" + [head2, ...rows].map((r) => r.map(q).join(",")).join("\n"));
  }
  /** Where the class goes wrong: questions most students missed in class exams or still have in Repeat mistakes. */
  const weak = $derived.by(() => {
    const n = new Map<string, number>();
    for (const s of sts) { const set = new Set<string>([...(s.prog.w || []), ...Object.values(s.prog.x || {}).flatMap((r) => r.w || [])]); for (const k of set) n.set(k, (n.get(k) || 0) + 1); }
    return [...n].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => ({ q: qOf(k), n: v })).filter((x) => x.q);
  });
  let arm = $state("");
  function confirm(k: string, f: () => void) { if (arm !== k) { arm = k; setTimeout(() => { if (arm === k) arm = ""; }, 3500); return; } arm = ""; f(); }
  async function removeSt(uid: string) { if (await tryApi(() => api("DELETE", `/classes/${id}/members/${uid}`))) load(); }
  async function removeTc(uid: string) { if (await tryApi(() => api("DELETE", `/classes/${id}/teachers/${uid}`))) { if (uid === cloud.a.user?.id) { await loadClasses().catch(() => {}); router.go("#learn"); } else load(); } }
  async function leave() {
    // a student account made with the class code is only for this class: leaving deletes it
    if (isGuest()) { if (await tryApi(() => deleteAccount().then(() => true))) { toast.show(tx("You left the class")); router.go("#learn"); } return; }
    if (await tryApi(() => api("DELETE", `/classes/${id}/members/${cloud.a.user?.id}`))) { await loadClasses().catch(() => {}); toast.show(tx("You left the class")); router.go("#learn"); }
  }
  async function del() { if (await tryApi(() => api("DELETE", "/classes/" + id))) { await loadClasses().catch(() => {}); toast.show(tx("Class deleted")); router.go("#learn"); } }
  async function newCode() { if (await tryApi(() => api("PATCH", "/classes/" + id, { newCode: true }))) { toast.show(tx("New code made. The old one no longer works")); load(); } }
  async function teacherCode() { if (await tryApi(() => api("PATCH", "/classes/" + id, { teacherCode: true }))) load(); }
</script>
<div class="page">
  <a class="back" href={xid ? "#class-" + id : "#learn"}><Icon name="back" size={16} />{xid ? c?.name || tx("Class") : tx("Learn")}</a>
  {#if !cloud.signed}<Empty title={tx("Join the class first")}>{tx("Open Learn → Classes and join with the code from your teacher.")}<div class="ea"><Button href="#learn">{tx("Learn")}</Button></div></Empty>
  {:else if err}<Empty title={err === "not_member" ? tx("You are not in this class") : tx("Could not open the class")}><div class="ea"><Button onclick={load}>{tx("Try again")}</Button></div></Empty>
  {:else if !c}<p class="note">{tx("Loading…")}</p>
  {:else if xid}
    {@const x = exams.find((a) => a.m === "x:" + xid)}
    <LearnLoad>{#if x && !teacher}<ClassExam cid={c.id} a={x} />{:else}<Empty title={tx("Exam not found")}><a href="#class-{c.id}">{tx("Back to the class")}</a></Empty>{/if}</LearnLoad>
  {:else}
    <div class="head"><p class="eyebrow">{teacher ? tx("Class · you teach") : tx("Class")}</p><h1>{c.name}</h1></div>
    <LearnLoad>
    {#if teacher}
      {#if c.code}<section class="card pad st">
        <h2>{tx("Invite students")}</h2>
        <div class="code"><b class="num">{c.code}</b><span class="acts"><Button small icon="copy" onclick={() => copyText(c!.code!, "Code copied")}>{tx("Copy")}</Button><Button small icon="share" onclick={() => shareText("Join my class", invite)}>{tx("Share")}</Button></span></div>
        <p class="note">{tx("Students join in Learn → Classes with this code and their name. No Google account needed. You see their lessons, practice, test and exam scores, nothing else from their app.")}</p>
      </section>{/if}
      <section class="card pad st">
        <div class="sh"><h2>{tx("Given to the class")} · {c.assign.length - exams.length}</h2><Button small icon={editing ? "close" : "tools"} onclick={() => (editing = !editing)}>{editing ? tx("Cancel") : tx("Change")}</Button></div>
        {#if editing}
          <p class="note">{tx("Give whole modules, or open a module to give single lessons and station practice. A due date is optional.")}</p>
          <ul class="ml">{#each LD.mods as m (m.id)}
            <li><label><input type="checkbox" checked={m.id in pick} onchange={() => toggle(m.id)} /><span><b>{m.n}. {m.t}</b><small>{m.L.length} {tx("lessons")}</small></span></label>
              {#if m.id in pick}<input type="date" aria-label="Due date for {m.t}" value={pick[m.id] || ""} onchange={(e) => (pick = { ...pick, [m.id]: (e.target as HTMLInputElement).value })} />{/if}
              <button class="ex" aria-expanded={!!openM[m.id]} aria-label="Single lessons of {m.t}" onclick={() => (openM = { ...openM, [m.id]: !openM[m.id] })}><Icon name={openM[m.id] ? "close" : "plus"} size={14} /></button></li>
            {#if openM[m.id]}{#each m.L as l (l.id)}
              <li class="sub"><span class="lt2">{l.t}</span>
                <label class="ck"><input type="checkbox" checked={"l:" + l.id in pick} onchange={() => toggle("l:" + l.id)} aria-label="Lesson {l.t}" />{tx("Lesson")}</label>
                {#if l.pr}<label class="ck"><input type="checkbox" checked={"p:" + l.id in pick} onchange={() => toggle("p:" + l.id)} aria-label="Practice {l.t}" />{tx("Practice")}</label>{/if}
                {#each ["l:", "p:"] as p}{#if p + l.id in pick}<input type="date" aria-label="Due date for {p === 'l:' ? 'lesson' : 'practice'} {l.t}" value={pick[p + l.id] || ""} onchange={(e) => (pick = { ...pick, [p + l.id]: (e.target as HTMLInputElement).value })} />{/if}{/each}
              </li>
            {/each}{/if}
          {/each}</ul>
          <div class="acts"><Button kind="pri" icon="check" onclick={saveAssign}>{tx("Save")}</Button></div>
        {:else if c.assign.length > exams.length}<ul class="ml">{#each c.assign.filter((a) => kind(a) !== "x") as a (a.m)}<li><span><b>{full(a)}</b><small>{a.due ? tx("Due") + " " + a.due : tx("No due date")}</small></span></li>{/each}</ul>
        {:else}<p class="note">{tx("Pick the modules, lessons or station practice your students should do, with a due date if you like.")}</p>{/if}
      </section>
      <section class="card pad st">
        <div class="sh"><h2>{tx("Class exams")} · {exams.length}</h2>{#if !xOpen}<Button small icon="plus" onclick={newExam}>{tx("New exam")}</Button>{/if}</div>
        {#if exams.length}<ul class="ml">{#each exams as a (a.m)}{@const done = sts.filter((s) => s.prog.x?.[a.m.slice(2)]).length}
          <li><span><b>{a.t}</b><small>{a.n} {tx("questions")} · {a.min} min · {(a.mods || []).length} {(a.mods || []).length === 1 ? tx("module") : tx("modules")}{a.due ? " · " + tx("due") + " " + a.due : ""} · {done} {tx("of")} {sts.length} {tx("done")}</small></span>
            <Button small icon="pdf" onclick={() => paper(a)}>{tx("Paper")}</Button>
            <button class="x" class:arm={arm === "x:" + a.m} aria-label="Remove {a.t}" onclick={() => confirm("x:" + a.m, () => delExam(a.m))}>{#if arm === "x:" + a.m}{tx("Remove?")}{:else}<Icon name="close" size={14} />{/if}</button></li>{/each}</ul>
        {:else if !xOpen}<p class="note">{tx("A timed test for the whole class: the same questions for everyone, one attempt. You see each score and which questions the class gets wrong.")}</p>{/if}
        {#if xOpen}<div class="xf">
          <label class="tf"><span>{tx("Title")}</span><input bind:value={xT} placeholder={tx("e.g. Sauces · week 3")} maxlength="60" /></label>
          <div class="g3">
            <label class="tf"><span>{tx("Questions")}</span><select bind:value={xN}>{#each [10, 15, 20, 30, 40] as v}<option value={v}>{v}</option>{/each}</select></label>
            <label class="tf"><span>{tx("Minutes")}</span><select bind:value={xMin}>{#each [10, 15, 20, 30, 45, 60] as v}<option value={v}>{v}</option>{/each}</select></label>
            <label class="tf"><span>{tx("Due")}</span><input type="date" bind:value={xDue} /></label>
          </div>
          <p class="sub2">{tx("Modules")}</p>
          <div class="chips">{#each LD.mods as m (m.id)}<label class="chip" class:on={xM.includes(m.id)}><input type="checkbox" checked={xM.includes(m.id)} onchange={() => (xM = xM.includes(m.id) ? xM.filter((v) => v !== m.id) : [...xM, m.id])} />{m.n}. {m.t}</label>{/each}</div>
          <div class="acts"><Button kind="pri" icon="check" onclick={addExam}>{tx("Give the exam")}</Button><Button onclick={() => (xOpen = false)}>{tx("Cancel")}</Button></div>
        </div>{/if}
      </section>
      <section class="card pad st">
        <div class="sh"><h2>{tx("Students")} · {sts.length}</h2>{#if sts.length}<Button small icon="share" onclick={csv}>CSV</Button>{/if}</div>
        {#if !sts.length}<p class="note">{tx("No students yet. Share the code.")}</p>
        {:else}<div class="tw"><table class="pt">
          <thead><tr><th>{tx("Student")}</th><th>{tx("Lessons")}</th>{#each c.assign as a (a.m)}<th title={full(a)}>{head(a)}{a.due ? " · " + a.due.slice(5) : ""}</th>{/each}<th></th></tr></thead>
          <tbody>{#each sts as s (s.uid)}<tr><td><b>{s.name}</b>{#if s.at}<small>{tx("seen")} {new Date(s.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</small>{/if}</td><td class="num">{s.prog.done || 0}/{s.prog.all || "–"}</td>
            {#each c.assign as a (a.m)}{@const r = res(s, a)}<td class="num" class:ok={r[1]} class:late={r[2]} title={kind(a) === "p" && s.prog.a?.[a.m] ? tx("Accepted by") + " " + s.prog.a[a.m] : undefined}>{r[0]}</td>{/each}
            <td><button class="x" class:arm={arm === "s:" + s.uid} aria-label="Remove {s.name}" onclick={() => confirm("s:" + s.uid, () => removeSt(s.uid))}>{#if arm === "s:" + s.uid}{tx("Remove?")}{:else}<Icon name="close" size={14} />{/if}</button></td></tr>{/each}</tbody>
        </table></div>
        <p class="note">{tx("Modules: lessons done / lessons · best test score · ✓ test passed. Lessons and practice: ✓ read or signed off. Exams: score. Red: not done and past the due date.")}</p>{/if}
      </section>
      {#if weak.length}<section class="card pad st">
        <h2>{tx("Where the class goes wrong")}</h2>
        <p class="note">{tx("Questions most of your students missed in class exams or still have in Repeat mistakes. Go over these in class.")}</p>
        <ol class="wk">{#each weak as w}{@const q = w.q!}
          <li><span class="n num">{w.n}/{sts.length}</span><div><p>{q.x[0]}</p><small>{tx("Right answer")}: <b>{q.x[1][q.x[2]]}</b> · {q.l ? q.l.t : tx("Module") + " " + q.m.n + ". " + q.m.t}</small>{#if q.l}<a href="#l-{q.l.id}">{tx("Open the lesson")}</a>{/if}</div></li>
        {/each}</ol>
      </section>{/if}
      <section class="card pad st">
        <h2>{tx("Teachers")} · {tcs.length}</h2>
        <ul class="ml">{#each tcs as t (t.uid)}<li><span><b>{t.name}</b><small>{t.owner ? tx("Made the class") : tx("Second teacher")}</small></span>
          {#if c.owner && !t.owner}<button class="x" class:arm={arm === "t:" + t.uid} aria-label="Remove {t.name}" onclick={() => confirm("t:" + t.uid, () => removeTc(t.uid))}>{#if arm === "t:" + t.uid}{tx("Remove?")}{:else}<Icon name="close" size={14} />{/if}</button>{/if}</li>{/each}</ul>
        {#if c.owner}
          {#if c.tcode}<div class="code"><b class="num">{c.tcode}</b><span class="acts"><Button small icon="copy" onclick={() => copyText(c!.tcode!, "Code copied")}>{tx("Copy")}</Button><Button small icon="share" onclick={() => shareText("Teach my class", `Help me teach “${c!.name}” in Toquebook: sign in, then Learn → Classes → Join with the teacher code ${c!.tcode}`)}>{tx("Share")}</Button></span></div>
            <p class="note">{tx("Teacher code: a colleague who signs in and joins with it sees the class and can give work. Only you can delete the class.")}</p>
          {:else}<div><Button small icon="plus" onclick={teacherCode}>{tx("Invite a second teacher")}</Button></div>{/if}
        {:else}<div><Button small icon="back" onclick={() => confirm("tleave", () => removeTc(cloud.a.user!.id))}>{arm === "tleave" ? tx("Tap again to stop") : tx("Stop teaching this class")}</Button></div>{/if}
      </section>
      {#if c.owner}<section class="card pad st"><div class="acts"><Button icon="tools" onclick={newCode}>{tx("New invite code")}</Button><Button icon="trash" onclick={() => confirm("del", del)}>{arm === "del" ? tx("Tap again: delete the class") : tx("Delete class")}</Button></div></section>{/if}
    {:else}
      <section class="card pad st">
        <h2>{tx("From your teacher")}</h2>
        {#if c.assign.length}<ul class="ml">{#each c.assign as a (a.m)}{@const k = kind(a)}
          {#if k === "m"}{@const m = mod(a.m)}{#if m}{@const d = modDone(m)}{@const q = LP.v.quiz[m.id]}
            <li><a href="#m-{m.id}"><span><b>{m.n}. {m.t}</b><small>{d} {tx("of")} {m.L.length} {tx("lessons")}{q?.pass ? " · " + tx("test") + " " + q.best + "% ✓" : ""}{a.due ? " · " + tx("due") + " " + a.due : ""}</small></span>{#if !q?.pass && late(a.due)}<em class="lt">{tx("Overdue")}</em>{/if}<Icon name="fwd" size={16} /></a></li>{/if}
          {:else if k === "x"}{@const r = cexOf(c.id + ":" + a.m.slice(2))}
            <li><a href="#class-{c.id}.{a.m.slice(2)}"><span><b>{tx("Class exam")}: {a.t}</b><small>{a.n} {tx("questions")} · {a.min} min{r?.at ? " · " + tx("score") + " " + r.s + "%" : r ? " · " + tx("started") : ""}{a.due ? " · " + tx("due") + " " + a.due : ""}</small></span>{#if r?.at}<Icon name="check" size={16} />{:else if late(a.due)}<em class="lt">{tx("Overdue")}</em>{/if}<Icon name="fwd" size={16} /></a></li>
          {:else}{@const e = les(a)}{#if e}{@const ok = k === "l" ? !!LP.v.done[e.l.id] : !!LP.v.prac?.[e.l.id]?.by}
            <li><a href="#l-{e.l.id}"><span><b>{k === "l" ? tx("Lesson") : tx("Station practice")}: {e.l.t}</b><small>{tx("Module")} {e.m.n}{ok ? " · " + (k === "l" ? tx("read") : tx("signed off")) + " ✓" : ""}{a.due ? " · " + tx("due") + " " + a.due : ""}</small></span>{#if !ok && late(a.due)}<em class="lt">{tx("Overdue")}</em>{/if}<Icon name="fwd" size={16} /></a></li>{/if}
          {/if}{/each}</ul>
        {:else}<p class="note">{tx("Your teacher has not given you anything yet.")}</p>{/if}
        <p class="note">{tx("Your teacher sees your lessons, practice, test and exam scores. Nothing else from your app.")}</p>
      </section>
      <section class="card pad st"><div class="acts"><Button icon="back" onclick={() => confirm("leave", leave)}>{arm === "leave" ? tx("Tap again to leave") : tx("Leave this class")}</Button></div>
        {#if isGuest()}<p class="note">{tx("You joined with the class code, without Google. Leaving deletes your name and scores from the server; your progress stays on this phone.")}</p>{/if}</section>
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
  .ml li.sub { padding: 8px 0 8px 32px; flex-wrap: wrap; font-size: 14px; } .lt2 { flex: 1 1 180px; min-width: 0; color: var(--ink-2); }
  .ck { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--ink-2); cursor: pointer; } .ck input { width: 18px; height: 18px; accent-color: var(--accent); }
  .ex { width: 32px; height: 32px; border: 0; border-radius: 999px; background: var(--sunk); color: var(--ink-2); display: grid; place-items: center; flex: none; }
  .ml label, .ml a { flex: 1; display: flex; align-items: center; gap: 12px; cursor: pointer; color: var(--ink); min-width: 0; }
  .ml li.sub label { flex: none; }
  .ml label input { width: 20px; height: 20px; accent-color: var(--accent); flex: none; }
  .ml span { flex: 1; display: grid; min-width: 0; } .ml b { font-weight: 600; font-size: 15px; } .ml small { font-size: 12.5px; color: var(--muted); }
  .ml input[type="date"] { border: 0; border-radius: 8px; background: var(--sunk); padding: 6px 8px; font: inherit; font-size: 13px; }
  .lt { font-style: normal; font-size: 12px; font-weight: 700; color: var(--warn); }
  .xf { display: grid; gap: 12px; padding: 14px; border-radius: var(--r-s); background: var(--sunk); }
  .g3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; }
  .sub2 { font-size: 13px; font-weight: 600; color: var(--ink-2); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 7px 12px; border-radius: 999px; background: var(--surface); font-size: 13px; cursor: pointer; box-shadow: inset 0 0 0 1px var(--hair); }
  .chip.on { background: var(--accent-soft); box-shadow: inset 0 0 0 1.5px var(--accent); } .chip input { position: absolute; opacity: 0; pointer-events: none; }
  .tw { overflow-x: auto; margin: 0 -4px; }
  .pt { border-collapse: collapse; width: 100%; font-size: 13.5px; }
  .pt th { text-align: left; font-size: 12px; color: var(--muted); font-weight: 600; padding: 6px 8px; white-space: nowrap; box-shadow: inset 0 -1px 0 var(--hair); }
  .pt td { padding: 8px; box-shadow: inset 0 -1px 0 var(--hair); white-space: nowrap; } .pt td b { display: block; font-weight: 600; } .pt td small { font-size: 12px; color: var(--muted); }
  .pt td.ok { color: var(--ok); font-weight: 600; } .pt td.late { color: var(--warn); }
  .wk { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .wk li { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border-radius: var(--r-s); background: var(--sunk); }
  .wk .n { flex: none; min-width: 44px; font-weight: 700; color: var(--warn); font-size: 15px; } .wk div { display: grid; gap: 4px; min-width: 0; }
  .wk p { font-weight: 600; font-size: 14.5px; line-height: 1.4; } .wk small { font-size: 12.5px; color: var(--ink-2); } .wk a { font-size: 13px; font-weight: 600; }
  .x { width: 32px; height: 32px; border: 0; border-radius: 999px; background: transparent; color: var(--muted); display: grid; place-items: center; font-size: 12px; flex: none; }
  .x.arm { width: auto; padding: 0 10px; background: var(--warn); color: #fff; }
</style>
