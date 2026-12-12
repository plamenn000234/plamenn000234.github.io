<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  import { untrack } from "svelte";
  import { act } from "../core/game.svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import LearnHead from "../ui/LearnHead.svelte";
  import LearnLoad from "../ui/LearnLoad.svelte";
  import Assign from "../ui/Assign.svelte";
  import Empty from "../ui/Empty.svelte";
  import RecipeRow from "../ui/RecipeRow.svelte";
  import Timed from "../ui/Timed.svelte";
  import LessonCheck from "../ui/LessonCheck.svelte";
  import StationPractice from "../ui/StationPractice.svelte";
  import { LD } from "../core/learn";
  import { LP, lessonRecipes, takeTask } from "../core/learnProgress.svelte";
  import { ART } from "../core/learnArt";
  import { STEPS } from "../core/learnSteps";
  import { PHOTO } from "../core/learnPhotos";
  const BASE = import.meta.env.BASE_URL;
  import { TOOLS } from "../tools/registry.svelte";
  import { toast } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  import Seg from "../ui/Seg.svelte";
  import { makePdf, fileBase } from "../core/files";
  // printables load on first use (the PDF builder is not needed to read a lesson)
  const print = (k: "handoutPdf" | "worksheetPdf" | "wallPdf", l: any, end: string) => makePdf(fileBase(l.t) + "_" + end + ".pdf", async () => (await import("../core/printables"))[k](l));
  import { withF as rf, region, rules, REGIONS } from "../core/region";
  // lessons where the legal limits differ by region: the reader's rules are shown on top (EU text is the base)
  const RULED = new Set(["five-rules", "food-poisoning", "haccp-plan", "storage", "core-temps", "blast-chiller", "hold-regen", "soup-service", "rice", "starch-portions", "cleaning", "fish-receiving", "fish-parasites", "sous-vide", "cold-kitchen", "banquet-plan", "event-logistics"]);
  let { id }: { id: string } = $props();
  // key lessons have two layers: Short (the lesson as it is) and In depth; the choice is kept for the next lesson
  let deep = $state(localStorage.getItem("cs-ldepth") === "1" ? 1 : 0);
  const setDeep = (i: number) => { deep = i; try { localStorage.setItem("cs-ldepth", String(i)); } catch {} };
  $effect(() => {
    const q = router.route.q; if (!q.get("by")) return;
    untrack(() => { const by = takeTask("lesson", id, q); history.replaceState(null, "", "#l-" + id); router.hash = "#l-" + id; if (by) toast.show(by + " sent you this lesson"); });
  });
  function mark(lid: string) {
    const v = LP.v, e = LD.byL.get(lid); if (!e) return;
    if (v.done[lid]) { delete v.done[lid]; LP.save(); return; }
    v.done[lid] = Date.now(); act();
    if (v.tasks["l:" + lid]) { toast.show("Done. Now tell " + v.tasks["l:" + lid].by); return; }
    const nx = e.m.L[e.li + 1];
    if (nx) { toast.show(tx("Clean station. Lesson done")); router.go("#l-" + nx.id); } else toast.show(tx("Mise en place done. Take the test"));
  }
</script>
<LearnLoad lesson={id}>
  {@const e = LD.byL.get(id)}
  <div class="page">
    {#if !e}<a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a><Empty title={tx("This lesson is not on the menu")}><a href="#learn">{tx("Back to Learn")}</a></Empty>
    {:else}
      {@const m = e.m}{@const l = e.l}{@const nx = m.L[e.li + 1]}{@const pv = m.L[e.li - 1]}{@const dn = !!LP.v.done[l.id]}{@const lr = lessonRecipes(l)}{@const tool = l.tool ? TOOLS.find((t) => t.id === l.tool) : null}
      <a class="back" href="#m-{m.id}"><Icon name="back" size={16} />{m.t}</a>
      <LearnHead crumb="Module {m.n} · Lesson {e.li + 1} of {m.L.length}" title={l.t} />
      <article class="lb">
        <Assign k={"l:" + l.id} mode="banner" />
        {#if PHOTO[l.id]}{@const u = BASE + "learn/p/" + l.id + ".webp"}
          <figure class="ph" style="--u:url({u})"><img src={u} alt="" loading="lazy" decoding="async" onerror={(ev) => ((ev.currentTarget as HTMLElement).parentElement!.hidden = true)} /><figcaption>Photo: {PHOTO[l.id]} / Unsplash</figcaption></figure>
        {/if}
        <div class="key"><Icon name="today" size={22} /><p>{rf(l.k)}</p></div>
        {#if RULED.has(l.id) && region() !== "eu"}<div class="rg"><b>{REGIONS.find((r) => r[0] === region())?.[1]} · {rules().name}</b><p>{rules().note}</p><a href="#settings">{tx("Change region in Settings")}</a></div>{/if}
        {#if l.d}
          <div class="lay"><Seg options={[tx("Short"), tx("In depth")]} value={deep} onchange={setDeep} /></div>
          {#if deep}
            <section class="dp">
              <h2>{tx("Why it works")}</h2><p>{rf(l.d.w)}</p>
              <h2>{tx("Step by step")}</h2><ol class="st">{#each l.d.s as x}<li><Timed text={x} label={l.t} /></li>{/each}</ol>
              <div class="ex"><b>{tx("Example with numbers")}</b><p>{rf(l.d.e)}</p></div>
              <h2>{tx("Control points")}</h2><ul class="cp">{#each l.d.c as x}<li><Icon name="check" size={16} />{rf(x)}</li>{/each}</ul>
            </section>
          {/if}
        {/if}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own lesson diagrams -->
        {#if ART[l.id]}<div class="art">{@html ART[l.id]()}</div>{/if}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own step pictures -->
        {#if STEPS[l.id]}<div class="art">{@html STEPS[l.id]()}</div>{/if}
        {#if l.p?.length}<h2>{tx("Key points")}</h2><ul class="pts">{#each l.p as p}<li><Timed text={p} label={l.t} /></li>{/each}</ul>{/if}
        {#each l.tb || [] as tb}
          <div class="tw"><table><caption>{tb.c}</caption>{#if tb.h?.some(Boolean)}<thead><tr>{#each tb.h as h}<th>{h}</th>{/each}</tr></thead>{/if}<tbody>{#each tb.r as r}<tr>{#each r as c}<td>{rf(c)}</td>{/each}</tr>{/each}</tbody></table></div>
        {/each}
        {#if l.x?.length}<div class="mist"><h3>{tx("Common mistakes")}</h3><ul>{#each l.x as x}<li>{rf(x)}</li>{/each}</ul></div>{/if}
        {#key l.id}<LessonCheck {l} />{#if l.pr}<StationPractice {l} />{/if}{/key}
        <div class="la">
          {#if tool}<a class="tool card press" href="#tool-{tool.id}"><span class="ti"><Icon name={tool.icon} size={22} /></span><span><b>{tx("Try it:")} {tx(tool.name)}</b><small>{tx("Interactive tool")}</small></span><Icon name="fwd" size={16} /></a>{/if}
          <Assign k={"l:" + l.id} />
        </div>
        <div class="prn"><span>{tx("Print for class or the station")}</span><div class="acts">
          <Button small icon="pdf" onclick={() => print("handoutPdf", l, "handout")}>{tx("Handout")}</Button>
          <Button small icon="pdf" onclick={() => print("worksheetPdf", l, "worksheet")}>{tx("Worksheet")}</Button>
          {#if l.tb?.length}<Button small icon="pdf" onclick={() => print("wallPdf", l, "wall_chart")}>{tx("Wall chart")}</Button>{/if}
        </div></div>
        {#if lr.top.length && !l.pr?.r.length}
          <h2>{tx("Recipes to practise")}</h2>
          <div class="group">{#each lr.top as r (r.id)}<RecipeRow {r} />{/each}</div>
          {#if lr.n > lr.top.length}<p class="note" style="margin-top:8px">{lr.n} {tx("recipes match “")}{lr.q}{tx("”. Search for it in Recipes.")}</p>{/if}
        {/if}
      </article>
      <div class="foot">
        {#if pv}<Button href="#l-{pv.id}" icon="back">{tx("Previous")}</Button>{:else}<span></span>{/if}
        <Button kind={dn ? "line" : "pri"} icon={dn ? "check" : undefined} pressed={dn} onclick={() => mark(l.id)}>{dn ? "Done" : "Mark as done"}</Button>
        {#if nx}<Button href="#l-{nx.id}">{tx("Next")}</Button>{:else}<Button href="#quiz-{m.id}" icon="learn-quiz">{tx("Test")}</Button>{/if}
      </div>
    {/if}
  </div>
</LearnLoad>
<style>
  .lb { display: grid; gap: 14px; margin-top: 18px; max-width: 820px; }
  .lb h2 { font-size: 19px; margin-top: 10px; }
  .key { display: flex; gap: 12px; align-items: flex-start; padding: 16px 18px; border-radius: var(--r); background: var(--surface); box-shadow: var(--sh-1), inset 3px 0 0 var(--accent); }
  .key :global(svg) { color: var(--accent); flex: none; margin-top: 2px; } .key p { font-size: 16px; line-height: 1.5; font-weight: 500; }
  .lay { display: flex; }
  .prn { display: grid; gap: 8px; padding: 14px 16px; border-radius: var(--r); background: var(--sunk); } .prn > span { font-size: 13px; font-weight: 600; color: var(--ink-2); } .prn .acts { display: flex; flex-wrap: wrap; gap: 8px; }
  .rg { padding: 12px 16px; border-radius: var(--r); background: var(--sunk); box-shadow: inset 3px 0 0 var(--accent); display: grid; gap: 4px; font-size: 14px; line-height: 1.5; } .rg a { font-weight: 600; font-size: 13px; }
  .dp { display: grid; gap: 10px; padding: 4px 0 8px; } .dp h2 { margin-top: 6px; } .dp > p { font-size: 15.5px; line-height: 1.6; }
  .st { margin: 0; padding-left: 22px; display: grid; gap: 8px; font-size: 15px; line-height: 1.55; } .st li::marker { font-weight: 700; color: var(--accent); }
  .ex { padding: 14px 18px; border-radius: var(--r); background: var(--sunk); } .ex b { font-size: 13px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); } .ex p { margin-top: 4px; font-size: 15px; line-height: 1.55; }
  .cp { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; font-size: 15px; } .cp li { display: flex; gap: 8px; align-items: flex-start; } .cp :global(svg) { color: var(--ok); flex: none; margin-top: 3px; }
  .pts { margin: 0; padding-left: 20px; display: grid; gap: 8px; font-size: 15px; line-height: 1.55; }
  .tw { overflow-x: auto; border-radius: var(--r-m); background: var(--surface); box-shadow: var(--sh-1); }
  table { border-collapse: collapse; width: 100%; font-size: 14px; }
  caption { text-align: left; padding: 12px 14px 4px; font-weight: 600; font-size: 14px; }
  th, td { padding: 9px 14px; text-align: left; vertical-align: top; box-shadow: inset 0 -1px 0 var(--hair); }
  th { font-size: 12px; color: var(--muted); font-weight: 600; white-space: nowrap; }
  .mist { padding: 14px 18px; border-radius: var(--r); background: var(--accent-soft); }
  .mist h3 { font-size: 14px; font-family: var(--f-body); color: var(--accent); margin-bottom: 6px; }
  .mist ul { margin: 0; padding-left: 18px; display: grid; gap: 4px; font-size: 14.5px; }
  .la { display: grid; gap: 10px; justify-items: start; }
  .tool { display: flex; align-items: center; gap: 12px; padding: 12px 16px; color: var(--ink); width: 100%; max-width: 420px; }
  .ti { width: 44px; height: 44px; border-radius: 12px; background: var(--sunk); display: grid; place-items: center; flex: none; }
  .tool span:nth-child(2) { flex: 1; display: grid; } .tool b { font-weight: 600; } .tool small { font-size: 12.5px; color: var(--muted); }
  .foot { display: flex; justify-content: space-between; gap: 8px; margin: 24px 0 8px; flex-wrap: wrap; }
  /* lesson diagrams from learnArt.ts */
  .art :global(.lart) { margin: 0; padding: 16px 14px 14px; border-radius: 20px; background: var(--ill-bg); color: #1A1917; }
  .art :global(.sgr) { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  @media (min-width: 720px) { .art :global(.sgr) { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  .art :global(.sgr li) { background: #fff; border-radius: 14px; padding: 6px 8px 10px; display: grid; gap: 4px; align-content: start; }
  .art :global(.sgr svg) { width: 100%; height: auto; }
  .art :global(.sgr img) { width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; border-radius: 10px; display: block; background: #2A2D31; }
  .art :global(.sgr span) { display: flex; gap: 6px; align-items: flex-start; font-size: 12.5px; line-height: 1.35; font-weight: 600; }
  .art :global(.sgr i) { flex: none; width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 11px; font-weight: 800; color: #fff; background: #C2410C; }
  .art :global(.lsteps + .lsteps) { margin-top: 12px; }
  .art :global(.lsteps.ltext .sgr) { grid-template-columns: 1fr; gap: 6px; }
  .art :global(.lsteps.ltext .sgr li) { padding: 9px 12px; }
  .art :global(.lsteps.ltext .sgr span) { font-size: 14px; font-weight: 500; gap: 10px; }
  .art :global(.lsteps.ltext .sgr i) { width: 22px; height: 22px; font-size: 12px; }
  /* lesson photo: landscape fills the frame; a portrait shows whole over its own blurred copy */
  .ph { position: relative; margin: 0 0 14px; aspect-ratio: 16 / 10; max-height: 340px; width: 100%; border-radius: 20px; overflow: hidden; background: #2A2D31; isolation: isolate; }
  .ph::before { content: ""; position: absolute; inset: -24px; background: var(--u) center / cover; filter: blur(22px) brightness(0.75); z-index: -1; }
  .ph img { width: 100%; height: 100%; object-fit: contain; display: block; }
  .ph figcaption { position: absolute; right: 8px; bottom: 6px; font-size: 10.5px; line-height: 1; padding: 4px 7px; border-radius: 8px; color: #fff; background: rgba(0, 0, 0, 0.45); }
  .art :global(.lart figcaption b) { display: block; font-size: 17px; }
  .art :global(.lart figcaption small) { display: block; font-size: 12.5px; color: #5E646C; margin: 2px 0 10px; }
  .art :global(.lart svg) { display: block; max-width: 100%; height: auto; }
  .art :global(.lart svg text) { fill: currentColor; font-family: inherit; }
  .art :global(.cg) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .art :global(.ci) { background: #fff; border-radius: 14px; padding: 8px; text-align: center; min-width: 0; }
  .art :global(.ci .pic) { height: 84px; display: flex; align-items: flex-end; justify-content: center; }
  .art :global(.ci .pic img) { max-width: 100%; max-height: 84px; object-fit: contain; }
  .art :global(.ci b) { display: block; font-size: 14px; margin-top: 4px; }
  .art :global(.ci span) { font-size: 11px; color: #C2410C; font-weight: 700; }
  .art :global(.ci small) { display: block; font-size: 11px; color: #5E646C; }
  .art :global(.lg) { display: flex; flex-wrap: wrap; gap: 6px 12px; margin-top: 10px; font-size: 12px; font-weight: 700; }
  .art :global(.lg i) { display: inline-block; width: 12px; height: 12px; border-radius: 4px; margin-right: 5px; vertical-align: -2px; }
  .art :global(ol) { margin: 10px 0 0; padding-left: 20px; font-size: 13px; line-height: 1.5; }
  .art :global(.yb) { display: flex; height: 26px; border-radius: 9px; overflow: hidden; margin-top: 10px; font-size: 11.5px; font-weight: 800; }
  .art :global(.yb span) { display: flex; align-items: center; padding: 0 8px; white-space: nowrap; overflow: hidden; }
  .art :global(.lart > svg) { margin: 0 auto; }
  .art :global(.lk) { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 7px; font-size: 13.5px; line-height: 1.4; }
  .art :global(.lk li) { display: flex; gap: 9px; align-items: flex-start; }
  .art :global(.lk i) { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 12px; font-weight: 800; color: #fff; background: #C2410C; }
  .art :global(.lk i.sw) { color: #1A1D21; border-radius: 7px; box-shadow: inset 0 0 0 1px rgba(26, 29, 33, .25); }
  .art :global(.lk b) { font-weight: 700; }
  .art :global(.pk) { display: grid; grid-template-columns: minmax(0, 42%) 1fr; gap: 12px; align-items: center; }
  .art :global(.pc) { max-width: 240px; margin: 0 auto; }
  .art :global(.pk .lk) { margin: 0; font-size: 13px; }
  .art :global(.tg) { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 10px; font-size: 12px; line-height: 1.35; color: #5E646C; }
  .art :global(.tg.two) { grid-template-columns: 1fr 1fr; }
  .art :global(.tg span) { background: #fff; border-radius: 12px; padding: 8px 10px; }
  .art :global(.tg b) { display: block; font-size: 13px; color: #1A1D21; margin-bottom: 2px; }
  .art :global(.lsub) { margin: 4px 0 6px; font-size: 13px; font-weight: 700; }
  .art :global(.lsub ~ .lsub) { margin-top: 18px; }
  .art :global(.gap) { height: 16px; }
  .art :global(.lcap) { margin: 10px 0 0; font-size: 12px; color: #5E646C; }
  .art { --accent: #C2410C; --muted: #5E646C; --surface: #fff; --ink: #1A1917; }
</style>
