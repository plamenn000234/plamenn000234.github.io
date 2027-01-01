<script lang="ts">
  import { t as tx, nf, tf, dloc } from "../core/i18n.svelte";
  // Learning games: #challenge (weekly, also by link from a chef), #blitz (60 seconds) and #badges (with a shareable cook card).
  import { onDestroy } from "svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Question from "../ui/Question.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import { LP, shuf } from "../core/learnProgress.svelte";
  import { allQ, weekQs, isoWeek, weekEnds, saveWeek, saveBlitz, wrong, G, teamLink, resultLink, takeResult, BADGES, xp, rank, streakSafe, type Q } from "../core/game.svelte";
  import { router } from "../core/router.svelte";
  import { toast, shareText, haptic } from "../core/ui.svelte";
  import { saveFile, fileBase } from "../core/files";
  let { id }: { id: string } = $props();
  const q = router.route.q;
  const v = LP.v;

  /* ---------- weekly challenge ---------- */
  const week = /^\d{4}-W\d\d$/.test(q.get("w") || "") ? q.get("w")! : isoWeek();
  const by = (q.get("by") || "").trim().slice(0, 40);
  if (by) { v.chef = by; LP.save(); }
  const got = q.get("n") ? takeResult(q) : "";
  if (q.get("n")) { toast.show(got ? tf("{0}: the result is in your team table", got) : "This result link is not valid"); router.tidy(router.hash, "#challenge"); }
  // one question at a time; an unfinished challenge waits on the device, like a module test
  const KEEP = "cs-challenge"; let was: { w: string; a: Record<number, number>; at: number } | null = null; try { const x = JSON.parse(localStorage.getItem(KEEP) || "null"); if (x?.w === week && x.at >= 0 && x.at < 10 && x.a) was = x; } catch {}
  let at = $state(was?.at || 0), wa = $state<Record<number, number>>(was?.a || {}), wdone = $state<number | null>(null);
  function pick(j: number, qs: Q[]) { if (wa[at] != null) return; wa[at] = j; haptic(j === qs[at].a ? 8 : 20); try { localStorage.setItem(KEEP, JSON.stringify({ w: week, a: wa, at: Math.min(at + 1, qs.length - 1) })); } catch {} }
  function finishWeek(qs: Q[]) {
    const s = qs.filter((x, i) => wa[i] === x.a).length; qs.forEach((x, i) => { if (wa[i] !== x.a) wrong(x); });
    try { localStorage.removeItem(KEEP); } catch {} wdone = s; saveWeek(week, s, qs.length); haptic(30);
  }
  function sendResult(n: number) {
    v.name = v.name.trim(); LP.save(); if (!v.name) { toast.show(tx("Add your name first")); return; }
    shareText(tx("Toquebook challenge"), `${tf("{0}: {1} of {2} in the Toquebook challenge {3}.", v.name, wdone, n, week)}\n${tx("Open to add it to your team table:")}\n${resultLink(v.name, week, wdone!, n)}`);
  }
  function invite() {
    v.name = v.name.trim(); LP.save(); if (!v.name) { toast.show(tx("Add your name first")); return; }
    shareText(tx("Toquebook challenge"), teamLink(v.name));
  }
  const ends = new Date(weekEnds() - 1).toLocaleDateString(dloc(), { weekday: "long", day: "numeric", month: "short" });

  /* ---------- blitz ---------- */
  let bState = $state<"idle" | "run" | "end">("idle"), left = $state(60), score = $state(0), seen = $state(0), cur = $state<Q | null>(null), order = $state<number[]>([]), flash = $state("");
  let tick: any = 0, A: Q[] = [];
  function startBlitz() {
    A = allQ(); order = shuf(A.length, "b" + Date.now()); seen = 0; score = 0; left = 60; bState = "run"; cur = A[order[0]];
    clearInterval(tick); const end = Date.now() + 60000;
    tick = setInterval(() => { left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); if (!left) stopBlitz(); }, 200);
  }
  function answer(j: number) {
    if (!cur || bState !== "run") return;
    if (j === cur.a) { score++; flash = "ok"; haptic(8); } else { wrong(cur); flash = "bad"; haptic(40); }
    setTimeout(() => (flash = ""), 180);
    seen++; cur = A[order[seen % order.length]];
  }
  function stopBlitz() { clearInterval(tick); if (bState !== "run") return; bState = "end"; const prev = G().blitz; saveBlitz(score); if (score > prev) toast.show(tf("New best: {0}", score)); }
  onDestroy(() => clearInterval(tick));

  /* ---------- cook card (PNG) ---------- */
  async function card() {
    v.name = v.name.trim(); LP.save();
    const X = xp(), rk = rank(X), got = BADGES.filter((b) => b.got()), nPass = Object.values(v.quiz).filter((r) => r.pass).length;
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const g = c.getContext("2d")!;
    const F = (w: number, s: number) => `${w} ${s}px Inter, system-ui, sans-serif`;
    const grd = g.createRadialGradient(900, 0, 50, 900, 0, 1300); grd.addColorStop(0, "#3A2A1E"); grd.addColorStop(.5, "#1B1D21"); grd.addColorStop(1, "#121315");
    g.fillStyle = grd; g.fillRect(0, 0, 1080, 1350); g.fillStyle = "#C2410C"; g.fillRect(0, 0, 1080, 10);
    g.fillStyle = "#E8590C"; g.beginPath(); g.arc(90, 110, 14, 0, 7); g.fill();
    g.fillStyle = "#F4F5F7"; g.font = F(800, 46); g.fillText("Toquebook", 120, 126);
    g.fillStyle = "#9AA2AC"; g.font = F(600, 30); g.fillText("COOK CARD", 80, 250);
    g.fillStyle = "#FFFFFF"; g.font = F(800, 84); g.fillText(v.name || "Toquebook cook", 80, 350, 920);
    g.fillStyle = "#FF9A5C"; g.font = F(700, 54); g.fillText(rk.name, 80, 440, 920);
    const stats: [string, string][] = [[nf(X), "XP"], [String(nPass), "tests passed"], [String(Object.keys(v.done).length), "lessons"], [String(Math.max(G().best, streakSafe())), "best streak"]];
    stats.forEach(([n, l], i) => { const x = 80 + (i % 2) * 470, y = 540 + Math.floor(i / 2) * 190; g.fillStyle = "rgba(255,255,255,.07)"; g.beginPath(); g.roundRect(x, y, 450, 160, 28); g.fill(); g.fillStyle = "#FFC58F"; g.font = F(800, 70); g.fillText(n, x + 34, y + 92); g.fillStyle = "#AEB5BE"; g.font = F(500, 30); g.fillText(l, x + 34, y + 136); });
    g.fillStyle = "#9AA2AC"; g.font = F(600, 30); g.fillText(`BADGES · ${got.length} OF ${BADGES.length}`, 80, 990);
    got.slice(0, 12).forEach((b, i) => { const x = 120 + (i % 6) * 150, y = 1090 + Math.floor(i / 6) * 140; g.fillStyle = "#1C2026"; g.beginPath(); g.arc(x, y, 56, 0, 7); g.fill(); g.strokeStyle = "#E0A84A"; g.lineWidth = 5; g.stroke(); g.fillStyle = "#FF8A4C"; g.font = F(800, b.mark.length > 2 ? 30 : 40); g.textAlign = "center"; g.fillText(b.mark, x, y + 14); g.textAlign = "left"; });
    g.fillStyle = "#6B737D"; g.font = F(500, 26); g.fillText("toquebook.app · professional kitchen training", 80, 1310);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/png")); if (!blob) return;
    saveFile("Toquebook_Cook_Card_" + fileBase(v.name || "cook") + ".png", await blob.arrayBuffer());
  }
</script>
<div class="page">
  <a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a>
  <LearnLoad>
  {#if id === "challenge"}
    {@const qs = weekQs(week)}{@const mine = G().week[week]}{@const team = [...(G().team[week] || [])].sort((a, b) => b.s - a.s || a.at - b.at)}
    <div class="head"><p class="eyebrow">{tx("Week")} {week.slice(6)} {tx("· ends")} {ends}</p><h1>{tx("Weekly challenge")}</h1></div>
    {#if by || v.chef}<p class="inv card"><Icon name="cap" size={18} /><span><b>{by || v.chef}</b> {tx("invited you. Finish and send your result back.")}</span></p>{/if}
    {#if wdone == null}
      <p class="note chn">{tx("The same 10 questions for every Toquebook cook this week. 10 XP for each right answer.")}{#if mine} {tx("Your best:")} {mine.s} {tx("of")} {mine.n}.{/if}</p>
      <Question {at} marks={qs.map((y, i) => (wa[i] == null ? null : wa[i] === y.a))} q={qs[at].q} note="{tx("Module")} {qs[at].m.n} · {qs[at].m.t}" opts={qs[at].o} order={shuf(qs[at].o.length, week + at)} right={qs[at].a} picked={wa[at]} why={qs[at].why} onpick={(j) => pick(j, qs)} onnext={() => (at + 1 < qs.length ? (at += 1) : finishWeek(qs))} />
    {:else}
      <section class="res card"><b class="num">{wdone}<small> / {qs.length}</small></b><p>{tx(wdone === qs.length ? "Perfect week." : wdone >= 8 ? "Strong result." : "Wrong answers go to Repeat mistakes.")}</p>
        <ol class="rev">{#each qs as x, i}<li class:bad={wa[i] !== x.a}><span>{x.q}</span><small>{x.o[x.a]}</small></li>{/each}</ol>
        {#if by || v.chef}<label class="tf"><span>{tx("Your name")}</span><input bind:value={v.name} placeholder={tx("Name for the team table")} autocomplete="name" /></label>
          <Button kind="pri" icon="share" onclick={() => sendResult(qs.length)}>{tx("Send to")} {by || v.chef}</Button>{/if}
        <Button onclick={() => { wa = {}; at = 0; wdone = null; }}>{tx("Try again")}</Button></section>
    {/if}
    <section class="sec"><div class="sec-h"><h2>{tx("Your team this week")}</h2></div>
      <div class="card pad team">
        <p class="note">{tx("For chefs: send the challenge to your cooks. Each one sends a result link back; open it and they join this table. No account needed.")}</p>
        <label class="tf"><span>{tx("Your name")}</span><input bind:value={v.name} placeholder={tx("e.g. Chef Ivan")} autocomplete="name" /></label>
        <div><Button kind="pri" icon="share" onclick={invite}>{tx("Invite the team")}</Button></div>
        {#if team.length || mine}<ol class="board">
          {#if mine}<li class="me"><span class="pos">·</span><span class="nm">{tx("You")}</span><b class="num">{mine.s}/{mine.n}</b></li>{/if}
          {#each team as r, i}<li><span class="pos">{i + 1}</span><span class="nm">{r.name}</span><b class="num">{r.s}/{r.n}</b></li>{/each}
        </ol>{/if}
      </div></section>
  {:else if id === "blitz"}
    <div class="head"><p class="eyebrow">{tx("60 seconds")}</p><h1>{tx("Blitz")}</h1></div>
    {#if bState === "idle"}
      <section class="card pad bz"><p>{tx("Answer as many questions as you can in 60 seconds. Questions come from every module. 5 XP for each right answer in your best run.")}</p>
        {#if G().blitz}<p class="note">{tx("Your best:")} {G().blitz}</p>{/if}<div><Button kind="pri" icon="play" onclick={startBlitz}>{tx("Start")}</Button></div></section>
    {:else if bState === "run" && cur}
      <div class="bh"><span class="t num" class:low={left <= 10}>{left}</span><span class="sc num">{score} {tx("right")}</span></div>
      <div class="bar"><i style="width:{(left / 60) * 100}%"></i></div>
      <section class="card pad bq {flash}"><p class="q">{cur.q}</p>
        <div class="opts">{#each shuf(cur.o.length, cur.k + seen) as j (j)}<button onclick={() => answer(j)}>{cur.o[j]}</button>{/each}</div></section>
      <div class="acts"><Button onclick={stopBlitz}>{tx("Stop")}</Button></div>
    {:else}
      <section class="res card"><b class="num">{score}<small> {tx("right")}</small></b><p>{seen} {tx("questions in 60 seconds. Best:")} {G().blitz}.</p>
        <div class="acts"><Button kind="pri" icon="play" onclick={startBlitz}>{tx("Again")}</Button><Button href="#review">{tx("Repeat mistakes")}</Button></div></section>
    {/if}
  {:else}
    {@const X = xp()}{@const rk = rank(X)}{@const n = BADGES.filter((b) => b.got()).length}
    <div class="head"><p class="eyebrow">{rk.name} · {nf(X)} {tx("XP")}</p><h1>{tx("Badges")}</h1></div>
    <p class="note">{n} {tx("of")} {BADGES.length}{tx(". They come from lessons, tests, the card of the day, the weekly challenge, blitz and holiday packs.")}</p>
    <div class="bgrid">{#each BADGES as b (b.id)}{@const ok = b.got()}<div class="bd" class:off={!ok}><i>{tx(b.mark)}</i><b>{tx(b.name)}</b><small>{tx(b.how)}</small></div>{/each}</div>
    <section class="sec card pad team"><b>{tx("Cook card")}</b><p class="note">{tx("A picture with your rank, XP, tests and badges for your CV or social media.")}</p>
      <label class="tf"><span>{tx("Your name")}</span><input bind:value={v.name} placeholder={tx("Your full name")} autocomplete="name" /></label>
      <div><Button kind="pri" icon="share" onclick={card}>{tx("Save my cook card")}</Button></div></section>
  {/if}
  </LearnLoad>
</div>
<style>
  .chn { margin-bottom: 14px; } .head { margin: 0 0 14px; display: grid; gap: 6px; }
  .inv { display: flex; gap: 10px; align-items: center; padding: 12px 14px; margin-bottom: 12px; box-shadow: var(--sh-1), inset 3px 0 0 var(--accent); font-size: 14px; }
  .opts { display: grid; gap: 6px; margin-top: 8px; }
  .opts button { text-align: left; padding: 11px 13px; border-radius: var(--r-s); border: 0; background: var(--surface); box-shadow: var(--sh-1), inset 0 0 0 1px var(--hair); font-size: 14.5px; color: var(--ink); }
  .opts button:active { transform: scale(.98); }
  .acts { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
  .res { padding: 20px; display: grid; gap: 12px; justify-items: start; }
  .res > b { font: 800 56px/1 var(--f-display); letter-spacing: -.04em; color: var(--accent); } .res > b small { font-size: 22px; color: var(--muted); }
  .rev { margin: 0; padding-left: 20px; display: grid; gap: 8px; font-size: 13.5px; width: 100%; }
  .rev li span { display: block; } .rev li small { color: var(--ok); font-weight: 600; } .rev li.bad small { color: var(--warn); }
  .sec { margin-top: 24px; }
  .team { display: grid; gap: 12px; }
  .tf { display: grid; gap: 4px; max-width: 360px; } .tf span { font-size: 12px; color: var(--muted); }
  .tf input { padding: 10px 12px; border-radius: var(--r-s); border: 1px solid var(--line); background: var(--surface); font-size: 15px; }
  .board { list-style: none; margin: 4px 0 0; padding: 0; display: grid; }
  .board li { display: flex; align-items: center; gap: 12px; padding: 10px 2px; box-shadow: inset 0 -1px 0 var(--hair); }
  .board li.me { background: var(--accent-soft); padding: 10px; border-radius: var(--r-s); box-shadow: none; }
  .pos { width: 22px; font: 700 15px var(--f-display); color: var(--muted); text-align: center; } .nm { flex: 1; font-weight: 600; } .board b { font: 700 16px var(--f-display); }
  .bz { display: grid; gap: 12px; }
  .bh { display: flex; justify-content: space-between; align-items: baseline; }
  .bh .t { font: 800 48px/1 var(--f-display); letter-spacing: -.04em; } .bh .t.low { color: var(--warn); } .bh .sc { font: 700 18px var(--f-display); color: var(--accent); }
  .bar { height: 6px; border-radius: var(--r-c); background: var(--sunk); overflow: hidden; margin: 10px 0 14px; } .bar i { display: block; height: 100%; background: var(--accent); transition: width .2s linear; }
  .bq { transition: box-shadow .15s; } .bq.ok { box-shadow: inset 0 0 0 3px var(--ok); } .bq.bad { box-shadow: inset 0 0 0 3px var(--warn); }
  .bq .q { font: 600 17px/1.35 var(--f-display); }
  .bgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin-top: 14px; }
  .bd { background: var(--surface); border-radius: var(--r); box-shadow: var(--sh-1); padding: 16px 12px; display: grid; justify-items: center; text-align: center; gap: 4px; }
  .bd i { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; margin-bottom: 6px; font: 800 16px var(--f-display); font-style: normal; color: #FF8A4C; background: radial-gradient(circle at 35% 30%, #2E343C, #14171B); border: 3px solid #E0A84A; }
  .bd b { font-size: 13.5px; font-weight: 600; } .bd small { font-size: 12px; color: var(--muted); line-height: 1.35; }
  .bd.off { background: transparent; box-shadow: inset 0 0 0 1px var(--line); } .bd.off b { color: var(--muted); } .bd.off i { background: var(--sunk); color: var(--muted); border-color: var(--line); }
</style>
