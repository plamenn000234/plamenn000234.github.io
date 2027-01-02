<script lang="ts">
  import { t as tx, tf, lang, dloc } from "../core/i18n.svelte";
  // Several dishes cooked in one go: one step at a time in the order that fills the waiting, with the minutes and the timers.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Timed from "../ui/Timed.svelte";
  import Empty from "../ui/Empty.svelte";
  import TimerRow from "../ui/TimerRow.svelte";
  import { ROOT } from "../core/catalog";
  import { exactMin, minText } from "../core/cardinfo";
  import { withUS } from "../core/region";
  import { keepAwake } from "../core/awake";
  import { haptic, timers } from "../core/ui.svelte";
  import { Persisted, KEYS } from "../core/store.svelte";
  import { home, weekDishes, wk, table } from "../core/weekState.svelte";
  import { mealsOf } from "../core/week";
  import { BASE, SET_DAYS, clock, fill, ingText, loc, session, sizeNote, type HomeDish } from "../core/home";
  import { fitSet, pickIds } from "../core/eat";
  import { partsOf, type Part } from "../core/stepPart";
  import { holdFocus } from "../core/arrive";
  import { router } from "../core/router.svelte";
  import { voice, type Said } from "../core/voice.svelte";
  import { cookedNow } from "../core/diary.svelte";
  import { SvelteSet } from "svelte/reactivity";
  import { untrack } from "svelte";
  let { id = "" }: { id?: string } = $props();
  home.load().catch(() => {});
  // #session-h:chicken-soup?p=4: one home dish by itself, straight from its card
  const one = $derived(id.startsWith("h:") ? id.slice(2) : "");
  // #session-french?d=a,b,c: a set with dishes changed on its page
  const q = router.route.q.get("d");
  /** Dishes and portions: a ready set for the people of the week, or everything of my week cooked on the cooking day. */
  const list = $derived.by<{ id: string; h: HomeDish; p: number }[]>(() => {
    const d = home.d; if (!d) return [];
    if (one) { const x = home.bySlug(one); return x ? [{ id: x.id || one, h: x.dish, p: Math.min(60, Math.max(1, Math.round(Number(router.route.q.get("p"))) || BASE)) }] : []; }
    if (id) { const s = d.sets.find((x) => x.id === id); return s ? (pickIds(d, q) || fitSet(d, s, table()).r).map((x, i) => ({ id: x, h: d.r[x], p: SET_DAYS[i].length * wk.v.people })) : []; }
    return weekDishes().filter((x) => x.r.home).map(({ r, days }) => ({ id: r.id, h: r.home!, p: mealsOf(r, days).filter((m) => m.made === 0).length * wk.v.people })).filter((x) => x.p > 0);
  });
  const size = $derived(sizeNote(Math.max(0, ...list.filter((x) => !x.h.c).map((x) => x.p)) / BASE || 1));
  const S = $derived(session(list.map((x) => x.h)));
  const key = $derived(list.map((x) => x.id).join("+"));
  const st = new Persisted<{ k: string; i: number; t: number }>(KEYS.cooking, { k: "", i: 0, t: 0 });
  // half a day later it is another cooking session; one dish that was finished starts again when it is opened again
  const opened = st.v;
  const i = $derived(st.v.k === key && Date.now() - st.v.t < 432e5 && !(one && st.v === opened && st.v.i >= S.jobs.length) ? Math.min(st.v.i, S.jobs.length) : one ? 0 : -1);
  const set = (n: number) => { st.set({ k: key, i: n, t: Date.now() }); scrollTo({ top: 0 }); holdFocus("main h1"); };
  const cur = $derived(i >= 0 && i < S.jobs.length ? S.jobs[i] : null);
  const step = (j: { dish: number; step: number }) => list[j.dish].h.s[j.step];
  const txt = (j: { dish: number; step: number }) => { const s = step(j); return fill(loc([s[5], s[6]], lang.v), list[j.dish].p / BASE, lang.v); };
  /** What this step takes of each product: "half of the garlic" is its own weight, and the chicken cut in step 1 is not weighed again. */
  const parts = $derived.by(() => { const c = cur, out = new Map<number, Part>(); if (!c) return out; const h = list[c.dish].h;
    for (const k of step(c)[4]) { const at = h.s.flatMap((s, n) => (s[4].includes(k) ? [{ at: n, text: s[5] }] : [])), x = partsOf(h.i[k][5], at)[at.findIndex((y) => y.at === c.step)]; out.set(k, x.from < 0 ? x : { f: null, from: S.jobs.findIndex((j) => j.dish === c.dish && j.step === x.from) + 1 }); }
    return out; });
  const amount = (k: number) => { const c = cur!; return ingText(list[c.dish].h.i[k], (list[c.dish].p / BASE) * (parts.get(k)?.f ?? 1), lang.v); };
  const name = (j: { dish: number }) => loc(list[j.dish].h.n, lang.v);
  /** What is on the stove, for the timer: two pots of one dish are told apart by the product there is most of. */
  const inPot = (j: { dish: number; step: number }) => { const h = list[j.dish].h, [x] = step(j)[4].map((k) => h.i[k]).sort((a, b) => b[0] - a[0]); return x ? loc([x[5], x[6]], lang.v).split(/, | \(/)[0] : ""; };
  const heat = (n: number) => S.ovens.find((o) => S.jobs[n].at <= o.at && (n + 1 >= S.jobs.length || S.jobs[n + 1].at > o.at))?.t;
  const free = $derived(cur && i > 0 ? cur.at - (S.jobs[i - 1].at + S.jobs[i - 1].act) : 0);
  let now = $state(Date.now());
  $effect(() => { const t = setInterval(() => (now = Date.now()), 30000); return () => clearInterval(t); });
  const ready = $derived(new Date(now + (S.total - (cur?.at ?? 0)) * 6e4).toLocaleTimeString(dloc(), { hour: "2-digit", minute: "2-digit" }));
  const cooking = $derived(i >= 0 && i < S.jobs.length);
  $effect(() => { if (!cooking) return; const off = keepAwake(); document.documentElement.classList.add("stepping"); return () => { off(); document.documentElement.classList.remove("stepping"); }; });
  const ticks = new SvelteSet<string>();
  const tick = (k: string) => { if (!ticks.delete(k)) ticks.add(k); };
  const again = () => { ticks.clear(); st.set({ k: "", i: 0, t: 0 }); };
  // read aloud: the dish when there are several, the step, then its amounts
  const read = () => {
    if (!cur) return; const l = lang.v === "es" ? "es" : "en", h = list[cur.dish].h, c = cur;
    const amounts = step(c)[4].filter((k) => !ticks.has(i + ":" + k) && !(parts.get(k)!.from > 0)).map((k) => { const x = h.i[k]; return loc([x[5], x[6]], lang.v) + ", " + amount(k)[0] + (parts.get(k)!.f === null ? " " + tx("in all") : ""); });
    const say: Said[] = [[(one ? "" : name(c) + ". ") + txt(c), l]]; if (amounts.length) say.push([amounts.join(". ") + ".", l]);
    voice.say(say);
  };
  $effect(() => { void i; if (voice.on && cooking) untrack(read); });
  $effect(() => () => voice.stop());
  /** The cook started the clock by a tap on the time in the text: the button does not start another one. */
  const timed = $derived(!!cur && timers.list.some((t) => !t.fired && t.ctx === name(cur) && t.dur === cur.wait * 60 && t.end - t.dur * 1000 >= (st.v.k === key ? st.v.t : 0)));
  function done(timer: boolean) {
    if (!cur) return; haptic(12);
    // this dish goes on: its timer that has rung is dealt with
    for (const t of timers.list.filter((x) => x.fired && x.label === name(cur))) timers.remove(t.id);
    // the step was done once already and then taken back: its clock starts again, it does not get a second one
    if (timer) { for (const t of timers.list.filter((x) => x.label === name(cur) && x.ctx === inPot(cur) && x.dur === cur.wait * 60)) timers.remove(t.id); timers.add(cur.wait * 60, name(cur), inPot(cur), true); }
    // the last step ticks the cooking off in my week
    if (i + 1 >= S.jobs.length && !id) { wk.v.done = [...new Set([...wk.v.done, ...list.map((x) => x.id + ".0.c")])]; wk.save(); }
    if (i + 1 >= S.jobs.length) cookedNow(list.map((x) => x.id));
    set(i + 1);
  }
</script>
<div class="page">
  {#if home.d && !list.length && id}<Empty page art="search" title={tx(one ? "This dish is not on the menu" : "This set is not here")}><a href="#sets">{tx("Ready sets")}</a></Empty>
  {:else if home.d && !list.length}<div class="mast"><h1>{tx("Cooking plan")}</h1></div><Empty art="ticket" title={tx("Nothing to cook together")}>{tx("Put two or more dishes in your week and their steps line up here in one order, so nothing waits for the oven.")}<div class="ea"><Button kind="pri" href="#sets">{tx("Choose a set")}</Button><Button href="#week">{tx("My week")}</Button></div></Empty>
  {:else if list.length}
  <div class="mast"><a class="bk" href={one ? "#h-" + one : id ? "#set-" + id + (q ? "?d=" + q : "") : "#week"}><Icon name="back" size={16} />{tx(one ? "The recipe" : id ? "The set" : "My week")}</a>
    {#if i < 0}<h1>{tx("Cooking plan")}</h1><p class="note">{minText(S.total)}, {tx("hands-on")} {minText(S.hands)}. {tx("One cook, one oven, up to four pots.")}</p>
    {:else if cur}<div class="hd1"><h1>{tx("Step")} {i + 1} <i>/ {S.jobs.length}</i></h1><p class="note">{tx("Ready around")} {ready}</p></div>
    {:else}<h1>{tx(one ? "Ready" : "All cooked")}</h1>{/if}<TimerRow /></div>

  <div class="duo">
  {#if i < 0}
    <section class="ticket hang stay st0"><ul>{#each list as x (x.id)}<li><img src="{ROOT}img/dish/{x.h.art}.webp" alt="" width="64" height="64" /><span><b>{loc(x.h.n, lang.v)}</b><small>{x.p} {tx(x.p === 1 ? "portion" : "portions")}</small></span></li>{/each}</ul>
      {#if size}<p class="note">{tx(size)}</p>{/if}
      <Button kind="pri" icon="flame" onclick={() => set(0)}>{tx("Start cooking")}</Button></section>
  {:else if cur}{@const s = step(cur)}
    {#key i}<section class="ticket hang stay nowt">
      {#if free > 4}<p class="free"><Icon name="timer" size={18} />{tx("Free for about")} {minText(free)}. {tx("Then:")}</p>{/if}
      <div class="who"><img src="{ROOT}img/dish/{list[cur.dish].h.art}.webp" alt="" width="64" height="64" /><b>{name(cur)}</b>{#if voice.can}<button class="vo" aria-pressed={voice.on} aria-label={tx("Read the steps aloud")} onclick={() => voice.toggle()}><Icon name="voice" size={20} /></button>{/if}</div>
      <p class="big"><Timed text={withUS(txt(cur))} ctx={name(cur)} /></p>
      {#if s[4].length}<ul class="use">{#each s[4] as k (k)}{@const x = list[cur.dish].h.i[k]}{@const [a, g] = amount(k)}{@const pt = parts.get(k)!}{@const on = ticks.has(i + ":" + k)}<li><button aria-pressed={on} onclick={() => tick(i + ":" + k)}><span>{#if on}<Icon name="check" size={16} />{/if}{loc([x[5], x[6]], lang.v)}</span>{#if pt.from > 0}<small class="fr">{tf("from step {0}", pt.from)}</small>{:else}<b>{a}{#if g}<small>{" "}{g}</small>{/if}{#if pt.f === null}<small>{" "}{tx("in all")}</small>{/if}</b>{/if}</button></li>{/each}</ul>{/if}
      {#if heat(i)}<p class="heat"><Icon name="tool-oven" size={18} />{tx("Heat the oven to")} {withUS(heat(i) + " °C")}</p>{/if}
      {#if cur.wait >= 3 && !timed}<button class="un nt" onclick={() => done(false)}>{tx("Done, no timer")}</button>{/if}
      <div class="ab">{#if i > 0}<button class="bs" aria-label={tx("Step back")} onclick={() => set(i - 1)}><Icon name="back" size={22} /></button>{/if}{#if cur.wait >= 3 && !timed}<Button kind="pri" icon="timer" onclick={() => done(true)}>{tx("Done, start")} {exactMin(cur.wait)}</Button>{:else}<Button kind="pri" icon="check" onclick={() => done(false)}>{tx("Done")}</Button>{/if}</div>
    </section>{/key}
  {:else if one}{@const h = list[0].h}
    <section class="ticket hang st0"><div class="who"><img src="{ROOT}img/dish/{h.art}.webp" alt="" width="64" height="64" /><b>{loc(h.n, lang.v)}</b></div>
      {#if h.e}<h2>{tx(h.c ? "To serve" : "On the evening")}</h2><p class="big">{withUS(fill(loc(h.e, lang.v), list[0].p / BASE, lang.v))}</p>{/if}
      <p>{tx("What you keep goes in the fridge within 2 hours, in portions.")}</p>
      <Button kind="pri" href="#h-{one}?p={list[0].p}">{tx("Back to the recipe")}</Button><button class="un" onclick={again}>{tx("Start over")}</button></section>
  {:else}
    <section class="ticket hang st0"><p>{tx("Cool the pots within 2 hours: spread the food in shallow boxes, lids off until it stops steaming.")}</p><p>{tx("Two days go in the fridge, later evenings in the freezer. Write the day on every box.")}</p>
      <Button kind="pri" href="#week">{tx("Boxes and labels")}</Button><button class="un" onclick={again}>{tx("Start over")}</button></section>
  {/if}

  <section class="sec"><div class="sec-h"><h2>{tx(cur ? "Coming up" : "Minute by minute")}</h2></div>
    <ol>{#each S.jobs as j, n (n)}{#if !cur || n > i}<li><span class="t num">{clock(cur ? j.at - cur.at : j.at)}</span><div>{#if !one}<b>{name(j)}</b>{/if}<p>{withUS(txt(j))}</p>{#if j.wait >= 10}<small>{tx("then")} {exactMin(j.wait)} {tx(j.oven ? "in the oven" : "on its own")}</small>{/if}{#if heat(n)}<small class="hh">{tx("Heat the oven to")} {withUS(heat(n) + " °C")}</small>{/if}</div></li>{/if}{/each}</ol>
  </section>
  </div>
  {/if}
</div>
<style>
  .ea { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 12px; }
  h1 i { font-style: normal; color: var(--fr-mute); font-size: .6em; }
  .st0, .nowt { padding: 38px 20px 22px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; max-width: 720px; } .nowt { animation: hang .28s var(--ease-out); }
  @keyframes hang { from { transform: translateY(-26px); } }
  ul, ol { list-style: none; margin: 0; padding: 0; } img { object-fit: contain; }
  .st0 li { display: flex; align-items: center; gap: 12px; padding: 4px 0; box-shadow: inset 0 -1px 0 var(--line); } .st0 li span { display: grid; } .st0 li b { font: 600 17px/1.25 var(--f-display); } small { color: var(--muted); font-size: 13.5px; } .st0 :global(.btn), .ab :global(.btn) { min-height: 54px; font-size: 16.5px; }
  .free { display: flex; align-items: center; gap: 8px; color: var(--ok); font-weight: 600; } .who { display: flex; align-items: center; gap: 10px; margin: -6px 0 -8px; } .who b { font: 800 25px/1 var(--f-mark); }
  .big { font-size: 21px; line-height: 1.42; } .use { box-shadow: inset 0 1px 0 var(--line); } .use li { box-shadow: inset 0 -1px 0 var(--line); } .use button { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; min-height: 44px; padding: 6px 0; border: 0; background: none; color: inherit; font: inherit; font-size: 16px; text-align: left; }
  .use button span { display: inline-flex; align-items: center; gap: 8px; } .use button[aria-pressed="true"] { opacity: .62; text-decoration: line-through; }
  .vo { margin-left: auto; flex: none; width: 46px; height: 46px; border: 0; border-radius: var(--r-c); display: grid; place-items: center; background: none; color: inherit; box-shadow: inset 0 0 0 1.5px var(--line); } .vo[aria-pressed="true"] { background: var(--tk-ink, #1C1F23); color: #fff; box-shadow: none; } .use b { white-space: nowrap; } .use small { font-weight: 500; }
  .heat { display: flex; align-items: center; gap: 8px; font-weight: 600; color: var(--accent); }
  /* the next step is always in reach: the row sticks to the bottom of the screen while the ticket is longer than it */
  :global(html.bigtext) .ab { flex-wrap: wrap; }
  .ab { position: sticky; bottom: 0; z-index: 2; display: flex; gap: 10px; margin: -6px -20px -22px; padding: 10px 20px calc(var(--sab) + 14px); background: var(--surface); box-shadow: 0 -1px 0 var(--line); } .ab :global(.btn.pri) { flex: 1 1 auto; min-width: 0; } .bs { flex: none; width: 54px; min-height: 54px; display: grid; place-items: center; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); }
  .hd1 { display: grid; gap: 8px; } @media (max-width: 699px) { .hd1 { grid-template-columns: minmax(0, auto) auto; align-items: baseline; justify-content: space-between; } .hd1 h1 { font-size: 40px; } .hd1 .note { text-align: right; } } .un { border: 0; background: none; min-height: 44px; padding: 0 4px; color: var(--muted); font-size: 15px; text-decoration: underline; text-underline-offset: 3px; justify-self: start; } .nt { margin: -8px 0; }
  ol { max-width: 760px; } ol li { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 12px; padding: 12px 0; box-shadow: inset 0 -1px 0 var(--line); } .t { font: 700 15px/1.5 var(--f-num); color: var(--muted); } ol b { font: 600 15.5px var(--f-display); } ol p { font-size: 15px; color: var(--ink-2); } ol small { display: block; margin-top: 2px; } .hh { color: var(--accent); }
  @media (max-height: 480px) and (orientation: landscape) {
    .hd1 { display: flex; align-items: baseline; gap: 22px; } .nowt { padding-top: 26px; gap: 10px; max-width: none; } .who { margin: 0; } .who img { width: 40px; height: 40px; } .who b { font-size: 20px; } .ab { padding: 8px 20px calc(var(--sab) + 8px); } .ab :global(.btn), .bs { min-height: 48px; }
  }
  @media (prefers-reduced-motion: reduce) { .nowt { animation: none; } }
</style>
