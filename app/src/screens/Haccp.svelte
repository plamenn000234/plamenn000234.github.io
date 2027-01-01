<script lang="ts">
  import { t as tx, tf, dloc } from "../core/i18n.svelte";
  // Food safety logs: temperatures, cooling, deliveries, and a monthly PDF for an inspection.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Seg from "../ui/Seg.svelte";
  import Empty from "../ui/Empty.svelte";
  import { replan } from "../core/remind";
  import { H, KINDS, kindLimit, deg, lim, typed, tUnit, tempOk, coolState, recvOk, addTemp, startCool, checkCool, addRecv, removeRec, dueToday, unitOf, haccpPdf, COOL1, COOL2 } from "../core/haccp.svelte";
  import { sup } from "../core/kitchen.svelte";
  import { makePdf, fmtD } from "../core/files";
  import { undoable } from "../core/undo";
  import { toast, timers } from "../core/ui.svelte";
  import Thermo from "../ui/Thermo.svelte";
  import { region, rules } from "../core/region";
  import { dec } from "../core/dec";
  // the dial is drawn in °C; a US kitchen reads its number in °F and the colour of the limit
  const dial = tUnit() === "°C";
  let tab = $state(0);
  const v = $derived(H.v);
  const hm = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const when = (t: number) => (new Date(t).toDateString() === new Date().toDateString() ? tx("Today") + " " : fmtD(t) + " ") + hm(t);
  /** A typed temperature in °C; a kitchen in the US types °F. */
  const num = (s: unknown) => { const n = parseFloat(String(s ?? "").replace(",", ".")); return isFinite(n) ? typed(n) : null; };
  let now = $state(Date.now()); $effect(() => { const iv = setInterval(() => (now = Date.now()), 30000); return () => clearInterval(iv); });

  /* temperatures */
  let tIn = $state<Record<string, string>>({});
  const due = $derived.by(() => { void v.temps.length; void now; return new Set(dueToday().map((u) => u.id)); });
  function saveT(uid: string) {
    const t = num(tIn[uid]); if (t == null) { toast.show(tx("Type the temperature")); return; }
    const u = unitOf(uid)!; addTemp(uid, t); tIn[uid] = "";
    toast.show(tempOk(u.kind, t) ? tx("Saved:") + " " + tx(u.name) + " " + deg(t) : tf("Saved. {0} is outside the limit: act and write what you did", tx(u.name)), tempOk(u.kind, t) ? "nod" : "angry");
  }
  let nu = $state(""), nk = $state(0), editUnits = $state(false);
  function addUnit() { const n = nu.trim(); if (!n) return; H.v.units.push({ id: "u" + Date.now().toString(36), name: n, kind: KINDS[nk][0] }); H.save(); nu = ""; }
  function delUnit(id: string) { undoable("Removed", [H], () => { H.v.units = H.v.units.filter((u) => u.id !== id); H.save(); }); }
  const recentT = $derived(v.temps.slice(0, 12));
  // the thermometer's target range for each kind of unit, and for deliveries
  const RANGE = { fridge: [-1, 5], freezer: [-30, -18], hot: [rules().hot, 110] } as Record<string, [number, number]>;

  /* cooling */
  let cf = $state(""), ct = $state(tUnit() === "°F" ? "158" : "70"), cIn = $state<Record<string, string>>({});
  function start() {
    const f = cf.trim(), t = num(ct); if (!f || t == null) { toast.show(tx("Type the food and its temperature")); return; }
    startCool(f, t); cf = ""; timers.add(COOL1.h * 3600, "Cooling check", f); replan();
  }
  function check(id: string, food: string, first: boolean) {
    const t = num(cIn[id]); if (t == null) { toast.show(tx("Type the core temperature")); return; }
    checkCool(id, t); cIn[id] = ""; replan();
    const c = H.v.cool.find((x) => x.id === id)!;
    if (first && t <= COOL1.t) { timers.add(Math.max(60, Math.round((c.at + COOL2.h * 36e5 - Date.now()) / 1000)), "Cooling final check", food); toast.show(tx("Stage 1 OK. Final check timer started")); }
    else toast.show(coolState(c) === "ok" ? "Cooling done in time" : tf("Outside the limit: reheat to {0} or throw away, and note it", region() === "us" ? "165 °F" : "75 °C"), coolState(c) === "ok" ? "nod" : "angry");
  }
  const active = $derived.by(() => { void now; return v.cool.filter((c) => !c.done); });
  const doneCool = $derived(v.cool.filter((c) => c.done).slice(0, 12));
  const left = (c: { at: number }, h: number) => { const m = Math.round((c.at + h * 36e5 - now) / 60000); return m >= 0 ? tf("{0} h {1} min left", Math.floor(m / 60), m % 60) : tf("{0} h {1} min late", Math.floor(-m / 60), -m % 60); };

  /* deliveries */
  const RK = ["chilled", "frozen", "ambient"] as const;
  let r = $state({ sup: "", prod: "", kind: 0, t: "", useBy: "", pack: true });
  function saveR() {
    if (!r.prod.trim()) { toast.show(tx("Type the product")); return; }
    const t = RK[r.kind] === "ambient" ? null : num(r.t);
    if (RK[r.kind] !== "ambient" && t == null) { toast.show(tx("Probe it and type the temperature")); return; }
    const ok = addRecv({ sup: r.sup.trim(), prod: r.prod.trim(), kind: RK[r.kind], t, useBy: r.useBy, pack: r.pack });
    toast.show(ok ? "Delivery accepted" : !r.pack ? "Reject it: packaging damaged" : "Reject it: too warm", ok ? "nod" : "angry");
    r = { ...r, prod: "", t: "", useBy: "", pack: true };
  }
  const rWarn = $derived(RK[r.kind] !== "ambient" && num(r.t) != null && !recvOk(RK[r.kind], num(r.t)));

  /* PDF */
  const d0 = new Date(); let mi = $state(0);
  const months = [0, 1, 2].map((k) => new Date(d0.getFullYear(), d0.getMonth() - k, 1));
  function pdf() { const m = months[mi]; makePdf("Food_Safety_Log_" + m.getFullYear() + "-" + String(m.getMonth() + 1).padStart(2, "0") + ".pdf", () => haccpPdf(m.getFullYear(), m.getMonth())); }
  let arm = $state("");
  function del(list: "temps" | "cool" | "recv", id: string) { if (arm !== id) { arm = id; setTimeout(() => { if (arm === id) arm = ""; }, 3000); return; } arm = ""; removeRec(list, id); }
</script>
<div class="page">
  <a class="back" href="#kitchen"><Icon name="back" size={16} />{tx("Kitchen")}</a>
  <div class="head"><div><p class="eyebrow">{tx("Food safety")}</p><h1>{tx("Logs")}</h1></div></div>
  {#if !v.on}
    <Empty art="fridge" title={tx("Food safety logs are off")}>{tx("Fridge temperatures, cooling and deliveries, with a PDF for the inspection. You can turn them off again in Settings.")}<div class="ea"><Button kind="pri" onclick={() => { H.v.on = true; H.save(); }}>{tx("Turn on")}</Button></div></Empty>
  {:else}
  <div class="top">
    <label class="tf by"><span>{tx("Checked by")}</span><input bind:value={H.v.by} placeholder={tx("Your name or initials")} maxlength="40" onchange={() => H.save()} /></label>
    <div class="pdf"><select aria-label={tx("Month")} bind:value={mi}>{#each months as m, i}<option value={i}>{m.toLocaleDateString(dloc(), { month: "long", year: "numeric" })}</option>{/each}</select><Button icon="pdf" onclick={pdf}>{tx("PDF")}</Button></div>
  </div>
  <Seg options={["Temperatures", "Cooling", "Deliveries"]} bind:value={tab} />

  {#if tab === 0}
    <section class="card pad list">
      {#if !v.units.length}<p class="note">{tx("Add your fridges and freezers below.")}</p>{/if}
      {#each v.units as u (u.id)}{@const last = v.temps.find((x) => x.u === u.id)}
        <div class="unit">
          <div class="un"><b>{tx(u.name)}</b><small>{kindLimit(u.kind)}{#if last}{" · " + tx("last reading") + " "}{when(last.at).replace(/^(Hoy|Today)/, (m) => m.toLowerCase())}: <span class:bad={!tempOk(u.kind, last.t)}>{deg(last.t)}</span>{/if}</small>
            {#if due.has(u.id)}<em class="due">{tx("Not checked today")}</em>{/if}</div>
          {#if dial}<Thermo temp={num(tIn[u.id]) ?? last?.t ?? null} lo={RANGE[u.kind][0]} hi={RANGE[u.kind][1]} ok={tempOk(u.kind, num(tIn[u.id]) ?? last?.t ?? 0) || (num(tIn[u.id]) ?? last?.t) == null} />{/if}
          <div class="in"><input type="number" inputmode="decimal" step="0.1" bind:value={tIn[u.id]} placeholder={tUnit()} aria-label={tf("Temperature of {0}", u.name)} onkeydown={(e) => e.key === "Enter" && saveT(u.id)} /><Button small kind="pri" onclick={() => saveT(u.id)}>{tx("Save")}</Button></div>
          {#if editUnits}<button class="x" aria-label={tf("Remove {0}", u.name)} onclick={() => delUnit(u.id)}><Icon name="trash" size={16} /></button>{/if}
        </div>
      {/each}
      <button class="lnk" onclick={() => (editUnits = !editUnits)}>{tx(editUnits ? "Done" : "Add or remove units")}</button>
      {#if editUnits}<div class="add"><input bind:value={nu} placeholder={tx("e.g. Pastry fridge")} aria-label={tx("New unit name")} /><Seg options={KINDS.map((k) => k[1])} bind:value={nk} /><Button small icon="plus" onclick={addUnit}>{tx("Add")}</Button></div>{/if}
    </section>
    {#if recentT.length}<h2 class="h2">{tx("Recent")}</h2><ul class="log card">{#each recentT as x (x.id)}{@const u = unitOf(x.u)}<li class:bad={!!u && !tempOk(u.kind, x.t)}><span>{u ? tx(u.name) : tx("Removed unit")}<small>{when(x.at)}{x.by ? " · " + x.by : ""}</small></span><b class="num">{deg(x.t)}</b><button class="x" class:arm={arm === x.id} aria-label={tx("Delete reading")} onclick={() => del("temps", x.id)}>{#if arm === x.id}{tx("Delete?")}{:else}<Icon name="close" size={14} />{/if}</button></li>{/each}</ul>{/if}

  {:else if tab === 1}
    <section class="card pad form">
      <p class="note">{tf("Cooling from {0}: {1} within {2} h, {3} within {4} h from the start.", lim(rules().cool0), lim(COOL1.t), dec(String(COOL1.h)), lim(COOL2.t), COOL2.h)} {tx("Timers remind you to probe.")}</p>
      {#if region() !== "eu"}<p class="note">{tx(rules().note)}</p>{/if}
      <div class="g2"><label class="tf"><span>{tx("Food")}</span><input bind:value={cf} placeholder={tx("e.g. Beef stock 20 L")} /></label><label class="tf"><span>{tx("Start temperature")}, {tUnit()}</span><input type="number" inputmode="decimal" bind:value={ct} /></label></div>
      <div><Button kind="pri" icon="timer" onclick={start}>{tx("Start cooling")}</Button></div>
    </section>
    {#each active as c (c.id)}{@const st = coolState(c)}
      <section class="card pad cool" class:late={st === "late"}>
        <div class="un"><b>{c.food}</b><small>{tx("Started")} {hm(c.at)}, {deg(c.t0)}{c.t1 != null ? ` · ${hm(c.at1!)} ${deg(c.t1)}` : ""}</small>
          <em class:due={st === "late"}>{c.t1 == null ? `${tf("{0} or colder", lim(COOL1.t))}: ${left(c, COOL1.h)}` : `${tf("{0} or colder", lim(COOL2.t))}: ${left(c, COOL2.h)}`}</em></div>
        <div class="in"><input type="number" inputmode="decimal" step="0.1" bind:value={cIn[c.id]} placeholder={tUnit()} aria-label={tf("Core temperature of {0}", c.food)} /><Button small kind="pri" onclick={() => check(c.id, c.food, c.t1 == null)}>{c.t1 == null ? (COOL1.h === 1.5 ? tx("90 min check") : tf("{0} h check", COOL1.h)) : tx("Final check")}</Button></div>
      </section>
    {/each}
    {#if doneCool.length}<h2 class="h2">{tx("Finished")}</h2><ul class="log card">{#each doneCool as c (c.id)}{@const st = coolState(c)}<li class:bad={st !== "ok"}><span>{c.food}<small>{when(c.at)} · {[c.t0, c.t1, c.t2].filter((x) => x != null).map((x) => deg(x!)).join(" → ")}{c.by ? " · " + c.by : ""}</small></span><b>{st === "ok" ? "OK" : tx("Failed")}</b><button class="x" class:arm={arm === c.id} aria-label={tx("Delete record")} onclick={() => del("cool", c.id)}>{#if arm === c.id}{tx("Delete?")}{:else}<Icon name="close" size={14} />{/if}</button></li>{/each}</ul>{/if}

  {:else}
    <section class="card pad form">
      <div class="g2">
        <label class="tf"><span>{tx("Supplier")}</span><input bind:value={r.sup} list="haccp-sup" placeholder={tx("e.g. Metro")} /></label>
        <label class="tf"><span>{tx("Product")}</span><input bind:value={r.prod} placeholder={tx("e.g. Chicken breast 10 kg")} /></label>
      </div>
      <datalist id="haccp-sup">{#each sup.v.list as s}<option value={s.name}></option>{/each}</datalist>
      <Seg options={[tf("Chilled ≤ {0}", lim(rules().chilledIn)), tf("Frozen ≤ {0}", lim(-15)), "Dry store"]} bind:value={r.kind} />
      <div class="g2">
        {#if RK[r.kind] !== "ambient"}<label class="tf"><span>{tx("Probe temperature")}, {tUnit()}</span><input type="number" inputmode="decimal" step="0.1" bind:value={r.t} class:badin={rWarn} /></label>{#if dial}<Thermo size={84} temp={num(r.t)} lo={RK[r.kind] === "frozen" ? -30 : 0} hi={RK[r.kind] === "frozen" ? -15 : rules().chilledIn} ok={!rWarn} />{/if}{/if}
        <label class="tf"><span>{tx("Use by")}</span><input type="date" bind:value={r.useBy} /></label>
      </div>
      <label class="ck"><input type="checkbox" bind:checked={r.pack} /> {tx("Packaging clean and not damaged")}</label>
      {#if rWarn}<p class="warn">{tx("Too warm: reject it or tell the supplier.")}</p>{/if}
      <div><Button kind="pri" icon="check" onclick={saveR}>{tx("Save delivery")}</Button></div>
    </section>
    {#if v.recv.length}<h2 class="h2">{tx("Recent")}</h2><ul class="log card">{#each v.recv.slice(0, 15) as x (x.id)}<li class:bad={!x.ok}><span>{x.prod}<small>{when(x.at)}{x.sup ? " · " + x.sup : ""}{x.useBy ? " · " + tx("use by") + " " + fmtD(new Date(x.useBy + "T12:00").getTime()) : ""}{x.by ? " · " + x.by : ""}</small></span><b>{x.t != null ? deg(x.t) + " · " : ""}{tx(x.ok ? "Accepted" : "Rejected")}</b><button class="x" class:arm={arm === x.id} aria-label={tx("Delete record")} onclick={() => del("recv", x.id)}>{#if arm === x.id}{tx("Delete?")}{:else}<Icon name="close" size={14} />{/if}</button></li>{/each}</ul>{/if}
  {/if}
  <p class="note foot">{tx("Saved on this device only. Make the PDF each month and keep it with your HACCP file. These limits are common defaults: follow your own plan and local rules.")}</p>
  {/if}
</div>
<style>
  .head { margin: 14px 0 14px; display: grid; gap: 6px; } .head > div { display: grid; gap: 6px; }
  .ea { display: flex; justify-content: center; margin-top: 12px; }
  .top { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; justify-content: space-between; margin-bottom: 14px; }
  .by { flex: 1 1 200px; max-width: 320px; }
  .pdf { display: flex; gap: 8px; align-items: center; }
  .pdf select { border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 10px 12px; font-size: 14px; }
  .list, .form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; margin-top: 14px; max-width: 760px; }
  .unit, .cool { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; padding-bottom: 12px; box-shadow: inset 0 -1px 0 var(--hair); }
  .cool { margin-top: 12px; max-width: 760px; box-shadow: var(--sh-1); }
  .cool.late { box-shadow: var(--sh-1), inset 3px 0 0 var(--warn); }
  .un { flex: 1 1 200px; display: grid; gap: 2px; min-width: 0; }
  .un b { font: 600 16px var(--f-display); } .un small { font-size: 12.5px; color: var(--muted); }
  .un em { font-style: normal; font-size: 12.5px; color: var(--accent); font-weight: 600; }
  .due { color: var(--warn) !important; }
  .bad { color: var(--warn); }
  .in { display: flex; gap: 8px; align-items: center; }
  .in input { width: 92px; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 9px 12px; font: 600 18px var(--f-display); text-align: right; outline: none; }
  .in input:focus { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .x { width: 32px; height: 32px; border: 0; border-radius: var(--r-c); background: transparent; color: var(--muted); display: grid; place-items: center; font-size: 12px; flex: none; }
  .x.arm { width: auto; padding: 0 10px; background: var(--warn); color: #fff; }
  .lnk { justify-self: start; border: 0; background: none; color: var(--accent); font-size: 14px; font-weight: 600; padding: 2px 0; }
  .add { display: grid; gap: 10px; }
  .add input { border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 11px 12px; font-size: 16px; }
  .h2 { font-size: 17px; margin: 20px 0 8px; }
  .log { list-style: none; margin: 0; padding: 4px 16px; max-width: 760px; }
  .log li { display: flex; align-items: center; gap: 10px; padding: 10px 0; box-shadow: inset 0 -1px 0 var(--hair); font-size: 14.5px; }
  .log li:last-child { box-shadow: none; }
  .log span { flex: 1; display: grid; min-width: 0; } .log small { font-size: 12px; color: var(--muted); }
  .log li.bad b, .log li.bad span { color: var(--warn); }
  .ck { display: flex; gap: 8px; align-items: center; font-size: 14.5px; }
  .warn { color: var(--warn); font-weight: 600; font-size: 14px; }
  .badin { box-shadow: inset 0 0 0 2px var(--warn) !important; }
  .foot { margin: 18px 0 8px; max-width: 760px; }
</style>
