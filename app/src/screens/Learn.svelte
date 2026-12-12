<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Learn: progress, tasks from a chef, card of the day, mistakes to repeat, and the module path.
  const BASE = import.meta.env.BASE_URL;
  import Icon from "../ui/Icon.svelte";
  // Module cover photos in public/learn/cover-<id>.webp; a module without one shows its number.
  const COVERS = new Set<string>([...Array.from({ length: 20 }, (_, i) => "m" + (i + 1)), "m21", "m22", "m23", "m24", "m25", "m26"]);
  import Button from "../ui/Button.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import Classes from "../ui/Classes.svelte";
  import { sendBack } from "../ui/Assign.svelte";
  import { LD } from "../core/learn";
  import { LP, modDone, passed, dailyPick, streakNow, answerDaily, missDue, shuf, dayKey, taskTitle, taskDone, taskHref, dueTxt, certPdf, examRes, EXAM_N, EXAM_MIN, skillList, passportPdf } from "../core/learnProgress.svelte";
  import { makePdf, fileBase } from "../core/files";
  import { toast } from "../core/ui.svelte";
  import { OB, progress } from "../core/onboard.svelte";
  import { xp, rank, RANKS, goalToday, GOAL, streakSafe, freezeLeft, G, isoWeek, weekEnds, badgesGot, BADGES, gamesOn } from "../core/game.svelte";
  const v = LP.v;
  function courseCert() {
    v.name = v.name.trim(); LP.save();
    if (!v.name) { toast.show(tx("Add your name first")); return; }
    makePdf("Certificate_" + fileBase(v.name) + "_Course.pdf", () => certPdf("all"));
  }
  function passport() {
    v.name = v.name.trim(); LP.save();
    if (!v.name) { toast.show(tx("Add your name first")); return; }
    makePdf("Skills_passport_" + fileBase(v.name) + ".pdf", () => passportPdf());
  }
  function rmTask(k: string) { delete v.tasks[k]; LP.save(); toast.show(tx("Removed")); }
</script>
<div class="page">
  <div class="head"><p class="eyebrow">{tx("Training")}</p><h1>{tx("Learn")}</h1></div>
  <LearnLoad>
    {@const all = LD.mods.reduce((a, m) => a + m.L.length, 0)}
    {@const done = LD.mods.reduce((a, m) => a + modDone(m), 0)}
    {@const nPass = LD.mods.filter((m) => passed(m.id)).length}
    {@const next = LD.mods.flatMap((m) => m.L).find((l) => !v.done[l.id])}
    {@const cur = LD.lv.flatMap((lv) => lv.m).map((id) => LD.mods.find((x) => x.id === id)).find((m) => m && !passed(m.id))}
    {@const nMiss = Object.keys(v.miss).length}
    {@const tks = Object.keys(v.tasks).filter((k) => taskTitle(k)).sort((a, b) => Number(taskDone(a)) - Number(taskDone(b)) || ((v.tasks[a].due || "9") < (v.tasks[b].due || "9") ? -1 : 1))}
    {@const dp = dailyPick()}{@const qx = dp.q.x}{@const [fm, fl] = dp.f}{@const today = dayKey()}{@const d = v.daily && v.daily.d === today ? v.daily : null}{@const sn = streakNow()}
    {@const X = xp()}{@const rk = rank(X)}{@const gl = goalToday()}{@const ss = streakSafe()}{@const wk = G().week[isoWeek()]}{@const bg = badgesGot()}
    {@const gm = gamesOn()}
    <section class="card pad prog" style="--img:url({BASE}bg/learn-dark.webp)">
      {#if !gm}<div class="rk"><div><p class="eyebrow">{tx("Your progress")}</p><h2>{done} of {all} {tx("lessons")}</h2></div></div>
      {:else}<div class="rk"><div><p class="eyebrow">{tx("Your rank")}</p><h2>{rk.name}</h2></div>
        <div class="ring" style="--p:{gl / GOAL}" role="img" aria-label="Daily goal {gl} of {GOAL}"><span><b class="num">{gl}/{GOAL}</b><small>today</small></span></div></div>
      <div class="xp"><b class="num">{X.toLocaleString("en")}</b> {tx("XP")}{#if rk.next}<span>{" · " + rk.toNext.toLocaleString("en") + " to " + rk.next}</span>{/if}{#if ss}<span class="fire">{" · " + ss + "-day streak" + (freezeLeft() ? "" : " · freeze used")}</span>{/if}</div>
      <div class="bar" role="progressbar" aria-label={tx("To the next rank")} aria-valuenow={Math.round(rk.pct * 100)} aria-valuemin="0" aria-valuemax="100"><i style="width:{rk.pct * 100}%"></i></div>
      <div class="ladder">{#each RANKS as r, i}<span class:on={i === rk.i}>{r[1]}</span>{/each}</div>{/if}
      <div><small>{#if gm}{done} of {all} {tx("lessons ·")}{" "}{/if}{nPass} of {LD.mods.length} {tx("tests passed")}</small></div>
      <div class="pa">
        {#if next}<a class="hb" href="#l-{next.id}">{done ? "Continue" : "Start"}: {next.t}</a>{:else}<span class="hb">{tx("All lessons done")}</span>{/if}
        <a class="hb2" href="#tool-glossary">{tx("Glossary")}</a>
      </div>
    </section>

    <div class="cols">
    <div class="top">
    {#if OB.v.packs.length}{@const pk = OB.v.packs[0]}{@const pp = progress(pk)}
      <a class="sec card ob press" href="#welcome"><span class="ri"><Icon name="cap" size={22} /></span><span><b>{tx("Your first weeks")}{pk.st ? " · " + pk.st : ""}</b><small>{tx("From")} {pk.by} · {pp.done} of {pp.total} done</small></span><Icon name="fwd" size={16} /></a>
    {/if}
    {#if tks.length}
      <section class="sec"><div class="sec-h"><h2>{tx("Assigned to you")}</h2><small class="muted">{tks.filter((k) => !taskDone(k)).length} open</small></div>
        <div class="group">{#each tks as k (k)}{@const tk = v.tasks[k]}{@const dn = taskDone(k)}{@const late = !dn && tk.due && tk.due < dayKey()}
          <div class="task"><a href={taskHref(k)}><b>{taskTitle(k)}</b><small>{tx("From")} {tk.by}{tk.due ? " · due " + dueTxt(tk.due) : ""}</small>{#if dn}<small class="ok">{tx("Done")}{tk.sent ? " · sent" : ""}</small>{:else if late}<small class="late">{tx("Overdue")}</small>{/if}</a>
            {#if dn}<Button small kind={tk.sent ? "line" : "pri"} icon="share" onclick={() => sendBack(k)}>{tk.sent ? "Again" : "Send"}</Button>{/if}
            <button class="x" aria-label={tx("Remove task")} onclick={() => rmTask(k)}><Icon name="close" size={16} /></button></div>
        {/each}</div></section>
    {/if}
    </div>
    <div class="side">
    <section class="sec"><div class="sec-h"><h2>{tx("Course")}</h2><small class="muted">{LD.mods.length} modules</small></div>
      {#each LD.lv as lv (lv.id)}{@const ms = lv.m.map((id) => LD.mods.find((x) => x.id === id)).filter((x) => !!x)}{@const np = ms.filter((x) => passed(x.id)).length}
        <details class="lv" open={!lv.t || (cur ? ms.includes(cur) : lv === LD.lv[0])}>
          {#if lv.t}<summary class="lvh press"><span><b>{lv.t}</b><small>{np} {tx("of")} {ms.length} {tx("tests passed")} · {lv.k}</small></span><Icon name="fwd" size={16} /></summary>{/if}
          <ol class="mods">
            {#each ms as m (m.id)}{@const k = modDone(m)}{@const q = v.quiz[m.id]}
              <li class:here={cur === m} class:full={!!q?.pass}>
                <a class="mh press" href="#m-{m.id}">
                  {#if COVERS.has(m.id)}<span class="cv" style="background-image:url({BASE}learn/cover-{m.id}.webp)"><i>{m.n}</i></span>{:else}<span class="n">{m.n}</span>{/if}
                  <span class="t">{#if cur === m}<em>{tx("You are here")}</em>{/if}<b>{m.t}</b><small>{k} of {m.L.length} lessons{q?.pass ? ` · test ${q.best}%` : ""}</small>
                    <span class="pb"><i style="width:{(k / m.L.length) * 100}%"></i></span></span>
                  <Icon name="fwd" size={16} />
                </a>
              </li>
            {/each}
          </ol>
          {#if lv.t}{@const ex = examRes(lv.id)}
            <a class="exm press" class:ok={!!ex?.pass} href="#exam-{lv.id}"><span class="ei"><Icon name={ex?.pass ? "check" : "timer"} size={18} /></span><span><b>{tx("Level exam")}</b><small>{ex?.pass ? "Passed · " + ex.best + "% · certificate" : EXAM_N + " questions · " + EXAM_MIN + " min · one try a day"}</small></span><Icon name="fwd" size={16} /></a>
          {/if}
        </details>
      {/each}
    </section>
    </div>
    <div class="main">
    <Classes />
    <a class="syl press" href="#syllabus"><Icon name="book" size={18} /><span><b>{tx("Syllabus map")}</b><small>{tx("City & Guilds L2 and L3, Commis chef, CAP Cuisine: where each unit is taught")}</small></span><Icon name="fwd" size={16} /></a>

    <section class="sec card pad daily" id="daily">
      <div class="dh"><p class="eyebrow">{tx("Card of the day")}</p>{#if sn && gm}<span class="st">{sn} {sn === 1 ? "day" : "days"} {tx("in a row")}</span>{/if}</div>
      <a class="fact" href="#l-{fl.id}"><span>{fl.k}</span><small>{fl.t} {tx("· Module")} {fm.n}</small></a>
      <p class="dq">{qx[0]}</p>
      <div class="opts">{#each shuf(qx[1].length, today + dp.q.k) as j}<button disabled={!!d} class:right={!!d && j === qx[2]} class:wrong={!!d && j === d.a && j !== qx[2]} onclick={() => answerDaily(j)}>{qx[1][j]}</button>{/each}</div>
      {#if d}<p class="dres" class:good={d.a === qx[2]}>{d.a === qx[2] ? "Correct. See you tomorrow." : "Not this time. It is added to Repeat mistakes."}</p>
      {:else}<p class="note">{gm ? "Answer every day to keep your streak." : "A new card every day."}</p>{/if}
    </section>

    <section class="sec"><div class="sec-h"><h2>{tx("Practice")}</h2></div>
      <div class="games">
        <a class="gm card press" href="#challenge"><span class="gi"><b class="num">{wk ? wk.s : 10}</b><small>{wk ? "of " + wk.n : "questions"}</small></span><span><b>{tx("Weekly challenge")}</b><small>{wk ? "Done this week · try to beat it" : "Same 10 for every cook · ends " + new Date(weekEnds() - 1).toLocaleDateString("en-GB", { weekday: "long" })}</small></span></a>
        <a class="gm card press" href="#blitz"><span class="gi"><b class="num">60</b><small>sec</small></span><span><b>{tx("Blitz")}</b><small>{G().blitz ? "Best: " + G().blitz + " right" : "As many right answers as you can"}</small></span></a>
      </div>
      {#if gm}<a class="bdg card press" href="#badges"><span class="bl">{#each bg.slice(-5) as b}<i class="bm">{b.mark}</i>{:else}<i class="bm off">★</i>{/each}</span><span><b>{tx("Badges")}</b><small>{bg.length} of {BADGES.length}</small></span><Icon name="fwd" size={16} /></a>
{/if}
    </section>

    {#if nMiss}
      <a class="sec card rv press" href="#review"><span class="ri"><Icon name="today" size={22} /></span><span><b>{tx("Repeat mistakes")}</b><small>{missDue().length} {tx("due now ·")} {nMiss} {tx("in total")}</small></span><Icon name="fwd" size={16} /></a>
    {/if}

    <section class="sec card pad pp">
      <div class="pph"><span class="ri"><Icon name="book" size={22} /></span><span><b>{tx("Skills passport")}</b><small>{tx("Skills signed:")} {skillList().length} · {tx("tests passed:")} {nPass} · {tx("levels:")} {LD.lv.filter((l) => examRes(l.id)?.pass).length}</small></span></div>
      <p class="note">{tx("Every lesson has a station practice task. When a chef or teacher signs it off, the skill goes here. Take the PDF to a trial shift.")}</p>
      <div class="cf"><label class="tf"><span>{tx("Your name")}</span><input bind:value={v.name} onchange={() => LP.save()} placeholder={tx("Your full name")} autocomplete="name" /></label><Button icon="pdf" onclick={passport}>{tx("Passport PDF")}</Button></div>
    </section>

    {#if nPass === LD.mods.length}
      <section class="sec card pad cc"><b>{tx("Course complete")}</b><p class="note">{tx("All")} {LD.mods.length} {tx("tests passed. Download your course certificate.")}</p>
        <div class="cf"><label class="tf"><span>{tx("Name on the certificate")}</span><input bind:value={v.name} onchange={() => LP.save()} placeholder={tx("Your full name")} autocomplete="name" /></label><Button kind="pri" icon="pdf" onclick={courseCert}>{tx("Certificate PDF")}</Button></div></section>
    {/if}

    </div>
    </div>
    <a class="sec card rv press chefs" href="#onboard-new"><span class="ri"><Icon name="share" size={20} /></span><span><b>{tx("For chefs: onboard a new cook")}</b><small>{tx("One link with tests, recipes and a first-week checklist")}</small></span><Icon name="fwd" size={16} /></a>
    <p class="note">{tx("Progress and test results are saved on this device.")}</p>
  </LearnLoad>
</div>
<style>
  .head { margin: 22px 0 16px; display: grid; gap: 6px; }
  .prog { display: grid; gap: 14px; background: linear-gradient(90deg, var(--hero) 35%, color-mix(in srgb, var(--hero) 50%, transparent) 65%, transparent 100%), var(--img) right center / auto 100% no-repeat, var(--hero); color: var(--hero-ink); border-radius: 24px; box-shadow: var(--sh-3); }
  .prog small { color: var(--hero-muted); display: block; margin-top: 4px; font-size: 13px; }
  .rk { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .rk .eyebrow { color: var(--hero-muted); } .rk h2 { font-size: 24px; color: var(--hero-ink); margin-top: 4px; }
  .ring { width: 64px; height: 64px; border-radius: 50%; flex: none; display: grid; place-items: center; background: conic-gradient(var(--accent) calc(var(--p) * 360deg), rgba(255, 255, 255, .14) 0); }
  .ring span { width: 52px; height: 52px; border-radius: 50%; background: var(--hero); display: grid; place-items: center; align-content: center; text-align: center; }
  .ring b { font: 700 14px/1 var(--f-num); letter-spacing: -.04em; } .ring small { font-size: 10.5px; margin: 1px 0 0; letter-spacing: .04em; text-transform: uppercase; }
  .xp { font-size: 13.5px; color: var(--hero-muted); } .xp b { font: 700 28px var(--f-num); color: var(--hero-ink); letter-spacing: -.02em; } .xp .fire { color: #FF9A5C; font-weight: 600; }
  .ladder { display: flex; justify-content: space-between; font-size: 12px; color: #D3D8DE; text-shadow: 0 1px 2px rgba(0, 0, 0, .6); margin-top: -6px; } .ladder .on { color: #FF9A5C; font-weight: 700; }
  .games { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .gm { display: grid; gap: 10px; padding: 14px; color: var(--ink); }
  .gi { width: 56px; height: 56px; border-radius: 16px; background: #1C2026; color: #fff; display: grid; place-items: center; align-content: center; }
  .gi b { font: 700 20px/1 var(--f-num); color: #FF9A5C; } .gi small { font-size: 11.5px; color: #AEB5BE; margin-top: 2px; }
  .gm > span:last-child { display: grid; gap: 2px; } .gm b { font: 600 15px var(--f-display); } .gm small { font-size: 12.5px; color: var(--muted); }
  .bdg { display: flex; align-items: center; gap: 14px; padding: 12px 16px; margin-top: 10px; color: var(--ink); }
  .bdg > span:nth-child(2) { flex: 1; display: grid; } .bdg b { font-weight: 600; } .bdg small { font-size: 12.5px; color: var(--muted); }
  .bl { display: flex; } .bm { width: 34px; height: 34px; margin-right: -8px; border-radius: 50%; display: grid; place-items: center; font: 700 11px var(--f-display); font-style: normal; color: #FF8A4C; background: #1C2026; border: 2px solid #E0A84A; }
  .bm.off { color: var(--muted); background: var(--sunk); border-color: var(--line); }
  .bar { height: 6px; background: rgba(255, 255, 255, .14); border-radius: 999px; overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--accent); border-radius: 999px; }
  .pa { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
  .hb, .hb2 { display: inline-flex; align-items: center; min-height: 40px; padding: 0 16px; border-radius: 999px; font-size: 14px; font-weight: 600; max-width: 100%; }
  .hb { background: var(--hero-ink); color: var(--hero); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hb2 { color: var(--hero-ink); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .25); }
  .sec { margin-top: 24px; }
  /* phone: your tasks, then the course, then practice; desktop: the course in the right column */
  @media (min-width: 980px) { .cols { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); grid-template-rows: auto 1fr; grid-template-areas: "top side" "main side"; column-gap: 24px; align-items: start; } .top { grid-area: top; } .side { grid-area: side; } .main { grid-area: main; } }
  .lv + .lv { margin-top: 14px; }
  .lvh { list-style: none; display: flex; align-items: center; gap: 12px; padding: 10px 2px 12px; cursor: pointer; color: var(--ink); }
  .lvh::-webkit-details-marker { display: none; }
  .lvh span { flex: 1; display: grid; gap: 2px; min-width: 0; } .lvh b { font: 600 16px var(--f-display); } .lvh small { font-size: 12.5px; color: var(--muted); }
  .lvh :global(svg) { color: var(--muted); transform: rotate(90deg); transition: transform .2s; flex: none; }
  .lv:not([open]) .lvh :global(svg) { transform: none; }
  @media (prefers-reduced-motion: reduce) { .lvh :global(svg) { transition: none; } }
  .task { display: flex; align-items: center; gap: 8px; padding: 12px 12px 12px 16px; }
  .task a { flex: 1; min-width: 0; display: grid; gap: 2px; color: var(--ink); } .task b { font-weight: 600; } .task small { font-size: 12.5px; color: var(--muted); }
  .task .ok { color: var(--ok); } .task .late { color: var(--warn); }
  .x { width: 34px; height: 34px; border: 0; border-radius: 50%; background: transparent; color: var(--muted); display: grid; place-items: center; flex: none; }
  .daily { display: grid; gap: 12px; }
  .dh { display: flex; justify-content: space-between; align-items: center; }
  .st { font-size: 12.5px; font-weight: 600; color: var(--accent); }
  .fact { display: grid; gap: 4px; padding: 12px 14px; border-radius: var(--r-m); background: var(--sunk); color: var(--ink); }
  .fact span { font-size: 15px; line-height: 1.45; } .fact small { font-size: 12.5px; color: var(--ink-2); font-weight: 500; }
  .dq { font-weight: 600; font-size: 16px; }
  .opts { display: grid; gap: 8px; }
  .opts button { text-align: left; padding: 11px 14px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: var(--ink); font-size: 14.5px; }
  .opts button.right { background: var(--ok-soft); box-shadow: inset 0 0 0 2px var(--ok); }
  .opts button.wrong { background: var(--accent-soft); box-shadow: inset 0 0 0 2px var(--warn); }
  .opts button:disabled { cursor: default; }
  .dres { font-weight: 600; color: var(--warn); } .dres.good { color: var(--ok); }
  .ob { display: flex; align-items: center; gap: 14px; padding: 14px 16px; color: var(--ink); box-shadow: var(--sh-1), inset 3px 0 0 var(--accent); }
  .ob span:nth-child(2) { flex: 1; display: grid; } .ob b { font-weight: 600; } .ob small { font-size: 12.5px; color: var(--muted); }
  .chefs { max-width: 760px; margin-bottom: 12px; }
  .rv { display: flex; align-items: center; gap: 14px; padding: 14px 16px; color: var(--ink); }
  .ri { width: 44px; height: 44px; border-radius: 12px; background: var(--accent-soft); color: var(--accent); display: grid; place-items: center; flex: none; }
  .rv span:nth-child(2) { flex: 1; display: grid; } .rv b { font-weight: 600; } .rv small { font-size: 12.5px; color: var(--muted); }
  .pp { display: grid; gap: 10px; } .pph { display: flex; align-items: center; gap: 14px; } .pph span:nth-child(2) { display: grid; } .pph b { font-weight: 600; } .pph small { font-size: 12.5px; color: var(--muted); }
  .syl { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-radius: var(--r-m); background: var(--surface); box-shadow: var(--sh-1); color: var(--ink); margin-top: 10px; } .syl span { flex: 1; display: grid; min-width: 0; } .syl b { font-weight: 600; font-size: 15px; } .syl small { font-size: 12.5px; color: var(--muted); }
  .cc { display: grid; gap: 8px; } .cc > b { font-size: 18px; }
  .cf { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; } .cf .tf { flex: 1 1 220px; }
  .mods { list-style: none; margin: 0; padding: 0 0 0 16px; border-left: 1px solid var(--line); display: grid; gap: 10px; }
  .mods li { position: relative; }
  .mods li::before { content: ""; position: absolute; left: -21px; top: 26px; width: 9px; height: 9px; border-radius: 50%; background: var(--bg); border: 1px solid var(--muted); }
  .mods li.full::before { background: var(--ok); border-color: var(--ok); }
  .mods li.here::before { background: var(--accent); border-color: var(--accent); }
  .mh { display: flex; align-items: center; gap: 14px; padding: 14px 16px; background: var(--surface); box-shadow: var(--sh-1); border-radius: var(--r-m); color: var(--ink); }
  .n { font: 700 20px var(--f-display); color: var(--muted); width: 26px; flex: none; }
  .cv { position: relative; width: 56px; height: 56px; flex: none; border-radius: 14px; background: var(--hero) center / cover; box-shadow: inset 0 0 0 1px var(--hair); }
  .cv i { position: absolute; left: 4px; bottom: 4px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 7px; background: rgba(20, 23, 27, .82); color: #fff; font: 700 11px/20px var(--f-display); font-style: normal; text-align: center; }
  .t { flex: 1; min-width: 0; display: grid; gap: 2px; } .t b { font-weight: 600; font-size: 15.5px; } .t small { font-size: 12.5px; color: var(--muted); }
  .t em { font-style: normal; font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--accent); }
  .pb { height: 4px; border-radius: 999px; background: var(--sunk); overflow: hidden; margin-top: 6px; } .pb i { display: block; height: 100%; background: var(--ok); }
  .mh :global(svg) { color: var(--muted); flex: none; }
  .exm { display: flex; align-items: center; gap: 12px; margin: 10px 0 0 16px; padding: 12px 16px; border-radius: var(--r-m); background: var(--hero); color: var(--hero-ink); }
  .exm > span:nth-child(2) { flex: 1; display: grid; gap: 2px; } .exm b { font-weight: 600; } .exm small { font-size: 12.5px; color: var(--hero-muted); }
  .ei { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: var(--accent); color: #fff; flex: none; }
  .exm.ok .ei { background: var(--ok); } .exm > :global(svg) { color: var(--hero-muted); flex: none; }
</style>
