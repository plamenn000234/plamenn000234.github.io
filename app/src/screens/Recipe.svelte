<script lang="ts" module>
  let banquet = false; // Fuego's "that's a banquet" comes once per app session
</script>
<script lang="ts">
  import { lifeHit } from "../core/life";
  import { softWin } from "../core/review";
  import { t as tx, spoonText, tf, nf, pn, rt, rs, tp } from "../core/i18n.svelte";
  import { dec } from "../core/dec";
  // The recipe: a short header, portions, then the grams. Tools for this batch, notes and card details follow the method.
  import { untrack } from "svelte";
  import Icon from "../ui/Icon.svelte";
  import { bench, keepBench } from "../core/bench";
  import OrderMark from "../ui/OrderMark.svelte";
  import FavStar from "../ui/FavStar.svelte";
  import StepMark from "../ui/StepMark.svelte";
  import Dish from "../ui/Dish.svelte";
  import Button from "../ui/Button.svelte";
  import Stepper from "../ui/Stepper.svelte";
  import ScaleBy from "../ui/ScaleBy.svelte";
  import Timed from "../ui/Timed.svelte";
  import Empty from "../ui/Empty.svelte";
  import BigDish from "../ui/BigDish.svelte";
  import Allergen from "../ui/Allergen.svelte";
  import ReportFix from "../ui/ReportFix.svelte";
  import { shareLink, shareUrl, errText } from "../core/cloud.svelte";
  import { read, KEYS } from "../core/store.svelte";
  import { algsIn, byId, detail, D, headIn, isEs, noteIn, piecesIn, R, stepsIn, storeIn, webUrl, type Detail, type Mine, type Recipe, dishPic } from "../core/catalog";
  import { REPORT_TO, ALG } from "../core/constants";
  import { stepWeights, headOf, partOf, batchNote, fmtG, por, eggPcs, spoons, vegPcs } from "../core/util";
  import { withF, region, rules } from "../core/region";
  import { foldersOf } from "../core/folders.svelte";
  import FolderSheet from "../ui/FolderSheet.svelte";
  import { favs, toggleFav, seen, addLine, inOrder, ord, recipeCost, money } from "../core/kitchen.svelte";
  import { weekTap } from "../core/weekTap";
  import { undoable } from "../core/undo";
  import { toast, shareText, copyText, haptic } from "../core/ui.svelte";
  import { TOOLS, openWith } from "../tools/registry.svelte";
  import { router } from "../core/router.svelte";
  import { recipePdf, svcPdf, ppdsPdf } from "../core/pdfs";
  import { makePdf, fileBase } from "../core/files";
  import MyPhoto from "../ui/MyPhoto.svelte";
  import { notes, noteOf, setNote } from "../core/notes.svelte";
  import { CK, checkOf, markChecked, unmark, cardVer, STANDARD_ED } from "../core/checks.svelte";
  import { LP } from "../core/learnProgress.svelte";
  import { cloud } from "../core/cloud.svelte";
  import { fmtD } from "../core/files";
  import { cardTime, minText, equipment, station, versions, lessonsFor } from "../core/cardinfo";
  import { home, inWeek, wk } from "../core/weekState.svelte";
  import { notEaten } from "../core/weekText";
  import { keepHours } from "../core/week";
  import { BASE } from "../core/home";
  import { who } from "../core/who.svelte";
  import { plainWords } from "../core/plain";
  import Plain from "../ui/Plain.svelte";
  import { LD, loadLearn } from "../core/learn";
  import { similar } from "../core/similar";
  import RecipeRow from "../ui/RecipeRow.svelte";
  const ck = $derived.by(() => { void CK.v; return r ? checkOf(r) : null; });
  let ckOpen = $state(false), ckBy = $state("");
  function openCheck() { ckBy = LP.v.chef || cloud.a.user?.name || LP.v.name || ""; ckOpen = true; }
  function doCheck() { if (!r || !ckBy.trim()) return; LP.v.chef = ckBy.trim(); LP.save(); markChecked(r, ckBy); ckOpen = false; toast.show(tx("Checked. The date goes on the PDF too")); }
  let { id }: { id: string } = $props();
  const r = $derived(byId.get(id));
  let d = $state<Detail | null>(null), err = $state(false);
  let p = $state(1);
  let sbOpen = $state(false), why = $state(""), whyP = 0; // "scale by portion size / from what I have" panel and what it scaled to
  $effect(() => { if (p !== whyP) why = ""; });
  function week() { if (r) weekTap(r.id, false); }
  let editNote = $state(false), draft = $state(""), more = $state(false), folder = $state(false);
  // a kitchen note the chef wrote sits at the top, where the cook reads it before cooking; "add a note" waits at the bottom
  let noteAt = $state<"top" | "bottom">("bottom");
  const note = $derived.by(() => { void notes.v; return r ? noteOf(r.id) : ""; });
  function saveNote() { if (!r) return; setNote(r.id, draft); editNote = false; toast.show(draft.trim() ? "Note saved" : "Note removed"); }
  let got = $state(new Set<string>()), done = $state(new Set<string>());
  let marks = $state(false); // the animated step ticks are drawn (else the CSS tick)
  $effect(() => {
    const rr = r; d = null; err = false; const was = rr && bench(rr.id); got = new Set(was?.g); done = new Set(was?.d); editNote = false;
    noteAt = rr && untrack(() => noteOf(rr.id)) ? "top" : "bottom";
    if (!rr) return;
    // a link from the site carries the portions the cook set there: #r-id?p=80
    const qp = Math.round(Number(untrack(() => router.route.q.get("p"))));
    p = (qp >= 1 && qp <= 5000 ? qp : 0) || was?.p || (who.home && rr.N > BASE ? BASE : rr.N); untrack(() => { seen(rr.id); lifeHit("card"); });
    detail(rr).then((x) => { if (r === rr) d = x || { c: [] }; }).catch(() => (err = true));
  });
  // the phone may close the app in the middle of a shift: portions and ticks wait on the card (bench.ts)
  $effect(() => { if (r && d && (p !== r.N || got.size || done.size || bench(r.id))) keepBench({ id: r.id, p, g: [...got], d: [...done] }); });
  // scaled up past 300 portions: a surprised Fuego (once per session, never when the card opens already scaled)
  let p0 = -1;
  $effect(() => { const v = p; if (p0 >= 0 && p0 < 300 && v >= 300 && !banquet) { banquet = true; toast.show("That's a banquet, chef. Check pans and fridge space", "hot"); } if (p0 >= 0 && v !== p0 && r && v !== r.N) untrack(softWin); p0 = v; });
  const f = $derived(r ? p / r.N : 1);
  const quick = $derived(r ? [...new Set(who.home ? [2, 4, 6, r.N] : [2, 4, r.N, 10, 25, 50, 100])].sort((a, b) => a - b) : []);
  // home batches: eggs in pieces and small amounts in spoons beside the grams
  const small = (n: string, g: number) => eggPcs(n, g) || (p <= 12 ? spoonText(spoons(n, g) || (who.home ? vegPcs(n, g) : "")) : "");
  const cost = $derived(r ? recipeCost(r) : null);
  const inF = $derived(r ? foldersOf(r.id) : []);
  const fav = $derived(r ? favs.v.includes(r.id) : false);
  const io = $derived.by(() => { void ord.v.lines.length; return r ? inOrder(r.id) : false; });
  home.load().catch(() => {});
  const hv = $derived(r ? home.d?.r[r.id] : undefined);
  const iw = $derived.by(() => { void wk.v.items.length; return r ? inWeek(r.id) : false; });
  // what this card means for a week at home, from its storage time (tools/week_data.py)
  const wfit = $derived.by(() => { if (!r) return ""; const h = Math.floor(keepHours(r) / 24); return r.w[0] === 2 ? tx("Cook once") + (h ? ", " + tx("keeps") + " " + h + " " + tx(h === 1 ? "day" : "days") : "") + (r.w[2] ? ", " + tx("freezes") : "") : r.w[0] === 1 ? tx("Make the parts ahead, finish that evening") : tx("Cook it that evening"); });
  const reportHref = (rr: Recipe) => "mailto:" + REPORT_TO + "?subject=" + encodeURIComponent("Toquebook: problem in " + rr.t) + "&body=" + encodeURIComponent("Recipe: " + rr.name + "\nCollection: " + D.folders[rr.f][0] + "\nID: " + rr.id + "\n\nWhat is wrong:\n");
  let linkBusy = $state(false);
  // the portions bar shrinks to "− 6 +" once it sticks under the top bar, so the method has room on a phone
  let sent = $state<HTMLElement>(), stuck = $state(false);
  $effect(() => { const el = sent; if (!el || !("IntersectionObserver" in window)) return; const io = new IntersectionObserver(([e]) => (stuck = !e.isIntersecting && e.boundingClientRect.top < 200), { rootMargin: "-80px 0px 0px 0px" }); io.observe(el); return () => io.disconnect(); });
  // tech cards this one refers to ("see the Pâte Sucrée tech card")
  const words = $derived(who.home && d && !isEs(d) ? plainWords(d.c.flatMap((c) => c[3])) : []);
  const links = $derived((d?.ln || []).map((x) => byId.get(x)).filter(Boolean) as Recipe[]);
  // read from the card's own text (analysis 10.12 items 8, 16-18)
  const tm = $derived(d ? cardTime(d) : null), kit = $derived(d ? equipment(d) : []);
  const vers = $derived(r && !r.mine ? versions(r, R) : []);
  // what to open next, counted once the card is on the screen
  let near = $state.raw<Recipe[]>([]);
  $effect(() => {
    const rr = r; near = []; if (!rr || !d) return;
    const shown = new Set(untrack(() => vers.map((v) => v.id)));
    const t = setTimeout(() => { const l = similar(rr, R, 4, (x) => shown.has(x.id) || (who.home && !!notEaten(x))); near = l.length > 1 ? l : []; }, 250);
    return () => clearTimeout(t);
  });
  const lesIds = $derived(r && !r.mine ? lessonsFor(r, d) : []);
  let lrev = $state(0);
  $effect(() => { if (lesIds.length && !LD.ready) loadLearn().then(() => lrev++).catch(() => {}); });
  const les = $derived.by(() => { void lrev; return lesIds.map((id) => LD.byL.get(id)).filter(Boolean).map((e) => ({ id: e!.l.id, t: e!.l.t, m: e!.m.t })); });
  async function byLink(rr: Recipe) {
    const m = read<any[]>(KEYS.mine, []).find((x) => x.id === rr.id); if (!m) return;
    linkBusy = true;
    try { const { from: _f, ...data } = m; const id = await shareLink(data); shareText(rt(rr), rt(rr) + " · " + tx("tech card") + "\n" + shareUrl(id)); }
    catch (e) { toast.show(errText(e)); }
    linkBusy = false;
  }
  function batch(rr: Recipe, dd: Detail | null) {
    let tot = 0, yl: number | null = null;
    (dd?.c || []).forEach((c) => c[2].forEach((x) => { if (typeof x[1] !== "number") return; if (/^(cooked |total )?yield/i.test(x[0])) { yl = (yl || 0) + x[1]; return; } if (/\([A-Z]\)\s*$/.test(x[0])) return; tot += x[1]; }));
    return { raw: Math.round(tot * f), cooked: rr.pg && (!rr.pu || rr.pu === "g") ? Math.round(rr.pg * p) : dd && dd.c.length === 1 && yl != null ? Math.round(yl * f) : null };
  }
  // tools that fit this dish, the most useful first: no sous-vide or brine under a baklava
  const strip = $derived.by(() => {
    const [course, main] = r?.tg || [-1, -1];
    const frozen = /gelato|ice cream|sorbet|sorbetto|granita|semifreddo|kulfi/i.test(r?.t || "");
    const cured = (d?.c || []).some((c) => c[2].some((x) => /curing salt|nitrite|prague powder/i.test(x[0])));
    const ids0 = course === 10 ? ["bar", "cost"]
      : frozen ? ["gelato", "cost", "pastry"]
      : course === 8 || course === 9 ? ["gel", "cost", "yield"]
      : course === 6 || course === 7 ? ["gel", "yield", "salt", "cost"]
      : main >= 0 && main <= 6 ? ["sousvide", "salt", "trim", "yield", "cost"]
      : main === 9 || main === 10 ? ["yield", "trim", "salt", "cost", "sousvide"]
      : ["yield", "cost", "trim", "salt", "gel", "sousvide"];
    const ids = cured ? ["cure", ...ids0] : ids0;
    return ids.map((id) => TOOLS.find((t) => t.id === id && t.fromRecipe)).filter(Boolean) as typeof TOOLS;
  });
  // up front: yield & trim and food cost (drinks: cost only); everything else waits under "More tools"
  const front = $derived(strip.filter((t) => t.id === "yield" || t.id === "cost").sort((a) => (a.id === "yield" ? -1 : 1)));
  const rest = $derived(strip.filter((t) => !front.includes(t) && t.id !== "trim"));
  let moreTools = $state(false);
  function openTool(tid: string) {
    if (!r) return; const b = batch(r, d);
    const x = { r, d, portions: p, raw: b.raw, cooked: b.cooked, costPortion: cost && cost.n ? cost.sum : null };
    openWith(tid, x); if (tid === "yield" || tid === "trim") openWith(tid === "yield" ? "trim" : "yield", x);
    router.go("#tool-" + tid);
  }
  function text() {
    if (!r || !d) return "";
    let t = `${[rt(r), rs(r)].filter(Boolean).join(" · ")}\n${tp(por(p))}${r.pg ? " × " + r.pg + " " + (r.pu || "g") : ""}\n`;
    d.c.forEach((c) => { t += `\n${c[0] ? headOf(headIn(d, c), p !== r!.N).toUpperCase() + "\n" : ""}`; c[2].forEach((x) => (t += `${pn(x[0])} — ${typeof x[1] === "number" ? fmtG((x[1] * p) / r.N) + small(x[0], (x[1] * p) / r.N) : x[1]}\n`)); if (c[3].length) t += "\n" + stepsIn(d, c).map((s, i) => `${i + 1}. ${s}`).join("\n") + "\n"; });
    if (note) t += `\n${tx("Notes")}: ${note}`;
    if (d.st) t += `\n${tx("Storage")}: ${storeIn(d)}`; if (r.algs.length) t += `\n${tx("Allergens:")} ${r.algs.map((a) => tx(ALG[a])).join(", ")}`;
    return t + "\n\n" + tx("Tech card in Toquebook:") + " " + webUrl(r);
  }
  const nv = (v: number, i: number) => (typeof v === "number" ? (i === 3 ? Math.round(v) : dec(String(Math.round(v * 10) / 10))) : v);
  const tick = (s: Set<string>, k: string) => { haptic(8); const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; };
  const web = $derived.by(() => { const s = r?.mine ? read<Mine[]>(KEYS.mine, []).find((x) => x.id === r!.id)?.src : ""; return s && /^https?:\/\//.test(s) ? s : ""; });
  const usedIn = $derived(r?.semi ? R.filter((x) => x.mine && x.semis?.some((s) => s[0] === r!.id)) : []);
</script>
{#snippet notesBox()}
    <section class="card notes" aria-label={tx("My notes")}>
      {#if editNote}
        <label class="tf"><span>{tx("My notes")}</span><!-- svelte-ignore a11y_autofocus --><textarea rows="4" bind:value={draft} maxlength="2000" autofocus placeholder={tx("e.g. We plate it on a 28 cm plate. Less salt for the banquet.")}></textarea></label>
        <div class="na"><Button small kind="pri" icon="check" onclick={saveNote}>{tx("Save note")}</Button><Button small onclick={() => (editNote = false)}>{tx("Cancel")}</Button></div>
      {:else if note}
        <div class="nh"><span class="eyebrow">{tx("My notes")}</span><button class="ne" onclick={() => { draft = note; editNote = true; }}>{tx("Edit")}</button></div>
        <p class="nt">{note}</p>
      {:else}
        <button class="nadd" onclick={() => { draft = ""; editNote = true; }}><Icon name="edit" size={16} />{tx(who.home ? "Add a note" : "Add a note for your kitchen")}</button>
      {/if}
      {#if r}<div class="mp"><MyPhoto id={r.id} name={rt(r)} /></div>{/if}
    </section>
{/snippet}
{#snippet homeLink()}{#if hv}<a class="hv" href="#h-{hv.k}"><span><b>{tx("Home version")}</b><small>{tx("The same dish in plain words, with spoons and cans, for 4 people")}</small></span><Icon name="fwd" size={16} /></a>{/if}{/snippet}
{#if !r}
  <div class="page"><Empty page art="search" title={tx("This dish is not on the menu")}><a href="#recipes">{tx("Back to all recipes")}</a></Empty></div>
{:else}
<article class="page sheet">
  <div class="mast slim"><a class="bk" href="#recipes" onclick={(e) => { if (history.length > 1) { e.preventDefault(); history.back(); } }}><Icon name="back" size={16} />{tx("Back")}</a><span class="stand" data-hero aria-hidden="true"><BigDish art={hv ? hv.art : dishPic(r)} /></span></div>
  <div class="ticket rt hang">
  <p class="serial"><span>TQ-{r.id.slice(0, 5).toUpperCase()}</span><span>{tx("Base")} {r.N}</span></p>
  <header class="hd">
    <p class="eyebrow"><a href="#c-{D.folders[r.f][1]}">{tx(D.folders[r.f][0])}</a>{#if r.sub}{@const m = /^(.+) \((.+)\)$/.exec(r.sub)}{" · " + tx(m ? m[1] : r.sub)}{#if m}<span class="orig">{" " + m[2]}</span>{/if}{/if}</p>
    <h1>{rt(r)}</h1>
    {#if r.s}<p class="sub">{rs(r)}</p>{/if}
  </header>
  <dl class="pass">
    <div><dt>{tx("Batch")}</dt><dd>{r.N}<small> {tx(r.N === 1 ? "portion" : "portions")}</small></dd></div>
    <div><dt>{tx("Portion")}</dt><dd>{r.pg ? r.pg : "–"}<small> {r.pg ? r.pu || "g" : ""}</small></dd></div>
    {#if r.kcal}<div><dt>{tx("Energy")}</dt><dd>{r.kcal}<small> kcal</small></dd></div>{/if}
    {#if cost && cost.n}<div><dt>{tx("Cost")}</dt><dd>{money(cost.sum)}<small> {tx("/ port.")}</small></dd></div>{/if}
    <div class="k alg"><dt>{tx("Allergens")}</dt><dd class="sm">{#if r.algs.length}<span class="algs" class:many={r.algs.length > 3}>{#each r.algs as a}<Allergen {a} />{/each}</span>{:else}{tx("No EU allergens")}{/if}</dd></div>
  </dl>
  </div>
  {#if who.home && notEaten(r)}<p class="noeat" role="note">{tx("You said you do not eat")}: {notEaten(r)}.</p>{/if}
  <div class="acts">
    {#if who.home}<Button kind={iw ? "line" : "pri"} icon={iw ? "check" : "plus"} onclick={week}>{tx(iw ? "In my week" : "Add to my week")}</Button>
    {:else}<Button kind={io ? "line" : "pri"} onclick={() => { const on = addLine(r.id); toast.show(on ? "Heard. On the order" : "86'd from the order", on ? "heard" : "eightysix"); }}><OrderMark on={io} />{tx(io ? "In the order" : "Add to order")}</Button>{/if}
    <a class="cookb" title={tx("Cook mode: one step at a time, the screen stays on")} href="#cook-{r.id}?p={p}"><Icon name="flame" size={18} />{tx("Cook")}</a>
    <button class="rb" class:on={fav} aria-pressed={fav} aria-label={tx("Favourite")} onclick={() => (fav ? undoable("Removed from favourites", [favs], () => toggleFav(r.id)) : (toggleFav(r.id), toast.show("Added to favourites")))}><FavStar on={fav} /></button>
    <button class="rb" class:open={more} aria-expanded={more} aria-label={tx("More")} onclick={() => (more = !more)}><Icon name="more" size={20} /></button>
  </div>
  {#if who.home}<p class="wf note">{wfit}{#if iw}. <a href="#week">{tx("Open my week")}</a>{/if}</p>{@render homeLink()}{/if}
  {#if more}<div class="menu card" role="group" aria-label={tx("More for this recipe")}>
    {#if who.home}<button onclick={() => toast.show(addLine(r.id) ? "Heard. On the order" : "86'd from the order")}><Icon name="tab-order" size={18} /><span>{tx(io ? "In the order" : "Add to order")}</span></button>{/if}
    <button aria-label={tx("PDF")} onclick={() => makePdf(fileBase(rt(r)) + "_" + p + "p.pdf", async () => (d ? recipePdf(r, d, p, note) : null))}><Icon name="pdf" size={18} /><span>{tx("PDF for")} {p} {tx(p === 1 ? "portion" : "portions")}</span></button>
    <button aria-label={tx("Service card")} onclick={() => makePdf("Service_Card_" + fileBase(rt(r)) + ".pdf", () => svcPdf([r]))}><Icon name="cook" size={18} /><span>{tx("Service card for the waiters")}</span></button>
    <button aria-label={tx("Grab & Go labels")} onclick={() => makePdf("Labels_" + fileBase(rt(r)) + "_" + p + ".pdf", () => ppdsPdf(r, d, p, { kitchen: (() => { try { return JSON.parse(localStorage.getItem("cs-book") || "{}").kitchen || ""; } catch { return ""; } })() }))}><Icon name="pdf" size={18} /><span>{tx("Grab & Go labels")} · {p}</span></button>
    <button aria-label={tx("Share")} onclick={() => shareText(rt(r), text())}><Icon name="share" size={18} /><span>{tx("Share as text")}</span></button>
    <button aria-label={tx("Folders")} onclick={() => (folder = true)}><Icon name="book" size={18} /><span>{tx(inF.length ? "In your folders" : "Put in a folder")}{#if inF.length}: {inF.map((x) => x.n).join(", ")}{/if}</span></button>
    <button aria-label={tx("Copy")} onclick={() => copyText(text(), "Recipe copied")}><Icon name="copy" size={18} /><span>{tx("Copy as text")}</span></button>
    {#if r.mine}<a aria-label={tx("Edit")} href="#edit-{r.id}"><Icon name="edit" size={18} /><span>{tx("Edit")}</span></a><button aria-label={tx("Send by link")} disabled={linkBusy} onclick={() => byLink(r)}><Icon name="share" size={18} /><span>{tx("Send by link: anyone can open and save it")}</span></button>
    {:else}<a aria-label={tx("Make it mine")} href="#new?from={r.id}"><Icon name="edit" size={18} /><span>{tx("Make it mine: a copy you can edit")}</span></a>{/if}
  </div>{/if}

  {#if folder}<FolderSheet id={r.id} name={rt(r)} onclose={() => (folder = false)} />{/if}
  <div class="stick-s" bind:this={sent} aria-hidden="true"></div>
  <div class="scaler card" class:stuck>
    <span class="lb">{tx("Portions")}</span>
    <Stepper bind:value={p} />
    <div class="qk" {@attach (el) => { void id; requestAnimationFrame(() => { const on = el.querySelector<HTMLElement>('[aria-pressed="true"]'); if (on) el.scrollLeft = on.offsetLeft - el.offsetLeft - 44; }); }}>{#each quick as qv (qv)}<button aria-pressed={p === qv} onclick={() => (p = qv)}>{qv}</button>{/each}</div>
    {#if p !== r.N}<span class="fx note">× {dec((Math.round(f * 100) / 100).toLocaleString("en"))} {tx("of the base batch")}{#if why} · {why}{/if}</span>{/if}
  </div>
  {#if noteAt === "top"}{@render notesBox()}{/if}

  {#if err}<p class="note pad">{tx("Could not load this recipe. Check your connection and open it again.")}</p>
  {:else if !d}<div class="skel"></div>
  {:else if !d.c.length}<Empty title={tx("This recipe card is not finished yet")}>{tx("Ingredients and method will be added in an update.")}</Empty>
  {:else}
    <div class="body">
      <section><div class="ih"><h2>{tx("Ingredients")}</h2><button class="sbt" aria-expanded={sbOpen} onclick={() => (sbOpen = !sbOpen)}>{tx("By weight")}</button></div>
        {#if sbOpen}<ScaleBy {r} {d} onpick={(n, w) => { whyP = n; p = n; why = w; sbOpen = false; }} />{/if}
        {#each d.c as c, ci}{#if c[2].some((x) => !/^(cooked |total )?yield/i.test(x[0]))}<div class="comp">
          {#if d.c.length > 1 || c[0]}<h3>{partOf(headIn(d, c), p !== r.N)}</h3>{/if}
          {#if c[1]?.length}<p class="note">{p !== r.N && c[1].some(batchNote) ? tf("Full batch of {0}:", r.N) + " " : ""}{c[1].map((n) => noteIn(d, n)).join(" · ").replace(/Batch · /g, "")}</p>{/if}
          <ul class="ing">{#each c[2] as x, i}{@const k = ci + ":" + i}<li class:got={got.has(k)} class:yl={/^(yield|cooked yield)/i.test(x[0])}><button onclick={() => (got = tick(got, k))}><span>{pn(x[0])}</span><b class="num">{typeof x[1] === "number" ? fmtG((x[1] * p) / r.N) + small(x[0], (x[1] * p) / r.N) : x[1]}</b></button>{#if d.li?.[x[0]] && byId.get(d.li[x[0]])}<a class="pl press" href="#r-{d.li[x[0]]}" aria-label={tx("Open the tech card") + ": " + rt(byId.get(d.li[x[0]])!)}><Icon name="fwd" size={16} /></a>{/if}</li>{/each}</ul>
        </div>{/if}{/each}
        {#if got.size || done.size}<button class="clr" onclick={() => { got = new Set(); done = new Set(); }}>{tx("Clear the ticks")}</button>{:else}<p class="note">{tx("Tap an ingredient or a step to tick it off. Tap a time to start a timer.")}</p>{/if}
      </section>
      <section><h2>{tx("Method")}</h2>
        {#if words.length}<details class="kw"><summary>{tx("Kitchen words here")}: <span>{words.map((w) => w.w).join(", ")}</span></summary><Plain {words} /></details>{/if}
        {#each d.c as c, ci}{#if c[3].length}{@const stn = d.c.length > 1 && r ? station(c[0], c[3], r.tg) : ""}<div class="comp">{#if d.c.length > 1}<h3>{partOf(headIn(d, c), p !== r.N)}{#if stn}<small class="stn">{tx(stn)}</small>{/if}</h3>{/if}
          <ol class="steps" class:rvm={marks}>{#each stepsIn(d, c) as s, i}{@const k = ci + ":" + i}<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events --><li class:done={done.has(k)} onclick={() => (done = tick(done, k))}><StepMark done={done.has(k)} onshown={() => (marks = true)} /><span><Timed text={s} ctx={rt(r)} />{#each piecesIn(d, c, i, r.N, p) as [q, w] (w)}<small class="pcs">{tf("For {0} portions: {1}", p, nf(q) + " " + w)}</small>{/each}{#each stepWeights(c[3][i], c[2], p / r.N) as [q, w] (w)}<small class="pcs">{tf("For {0} portions: {1}", p, fmtG(q) + " " + pn(w))}</small>{/each}</span></li>{/each}</ol>
        </div>{/if}{/each}
        {#if links.length}<div class="lnk-c"><p class="eyebrow">{tx("Tech cards used here")}</p>{#each links as x (x.id)}<a class="press" href="#r-{x.id}"><Dish kind={dishPic(x)} size={36} /><span>{rt(x)}</span><Icon name="fwd" size={16} /></a>{/each}</div>{/if}
      </section>
    </div>
    {#if !who.home}<div class="wkl"><button aria-pressed={iw} onclick={week}><Icon name={iw ? "check" : "plus"} size={18} /><span><b>{tx(iw ? "In my week" : "Add to my week")}</b><small>{wfit}</small></span></button>{#if iw}<a href="#week">{tx("Open")}</a>{/if}</div>{@render homeLink()}{/if}
    <section class="bench" aria-label={tx("Tools for this recipe")}>
      <p class="eyebrow">{tx("Tools for this batch")}</p>
      <div class="strip">
        {#each front as t}<button onclick={() => openTool(t.id)}><Icon name={t.icon} size={22} /><span>{tx(t.name)}</span></button>{/each}
        {#if moreTools}{#each rest as t}<button onclick={() => openTool(t.id)}><Icon name={t.icon} size={22} /><span>{tx(t.name)}</span></button>{/each}
          <a href="#prep"><Icon name="tool-prep" size={22} /><span>{tx("Prep plan")}</span></a>
          <a href="#compare-{r.id}"><Icon name="shuffle" size={22} /><span>{tx("Compare")}</span></a>
          <a href="#prices-{r.id}"><Icon name="tool-price" size={22} /><span>{tx("Prices")}</span></a>
        {:else}<button class="more" aria-expanded="false" onclick={() => (moreTools = true)}><Icon name="plus" size={20} /><span>{tx("More tools")}</span></button>{/if}
      </div>
    </section>

    {#if noteAt === "bottom"}{@render notesBox()}{/if}
    <div class="facts">
      {#if r.mine && (r.semi || r.semis?.length)}<div><h3 class="fh">{tx("Sub-recipes")}</h3>
        {#if r.semi}<p>{tx("Batch yield")} <b>{fmtG((r.y || 0) * f)}</b>{#if cost?.n && r.y}<br />{money((cost.sum * r.N) / r.y * 1000)} {tx("per kg")}{/if}</p>
          <p class="note">{#if usedIn.length}{tx("Used in")} {#each usedIn as u, i}{i ? ", " : ""}<a href="#r-{u.id}">{rt(u)}</a>{/each}{:else}{tx("Type its name as an ingredient in another of your recipes to use it there.")}{/if}</p>{/if}
        {#if r.semis?.length}<p>{tx("Made with")}</p>{#each r.semis as [sid, g]}{@const s = byId.get(sid)}{#if s}<p><a href="#r-{sid}">{rt(s)}</a> · {fmtG(g * p)}</p>{/if}{/each}<p class="note">{tx("Its products, cost and allergens are counted in this recipe.")}</p>{/if}
      </div>{/if}
      {#if r.lines.length && cost}<div><h3 class="fh">{tx("Food cost")}</h3>
        {#if cost.n}<p><b class="big">{money(cost.sum)}</b> {tx("per portion ·")} {tf("{0} for {1}", money(cost.sum * p), p)}</p><p class="note">{cost.n < cost.of ? tf("Prices set for {0} of {1} products, so the real cost is higher.", cost.n, cost.of) + " " : ""}{tx("Gross as-bought quantities.")}</p>
        {:else}<p class="note">{tx("Add your product prices to see the cost per portion.")}</p>{/if}
        <p><a class="setp" href="#prices-{r.id}">{tx(cost.n ? "Edit prices" : "Set prices")}</a></p></div>{/if}
      {#if tm && (tm.total >= 10 || kit.length)}<div><h3 class="fh">{tx("Time and equipment")}</h3>
        {#if tm.total >= 10}<p><b>≈ {minText(tm.total)}</b> {tx("of cooking and waiting")}</p>{/if}
        {#if kit.length}<p>{kit.map((k) => tx(k)).join(", ")}</p>{/if}<p class="note">{tx(tm.total >= 10 ? "Read from the method. Cutting and cleaning come on top." : "Read from the method.")}</p></div>{/if}
      {#if vers.length}<div><h3 class="fh">{tx("Other versions of this dish")}</h3>{#each vers as v (v.id)}<p><a href="#r-{v.id}">{rt(v)}</a>{#if v.sub}{" "}<small class="muted">· {v.sub}</small>{/if}</p>{/each}<p><a class="cmp" href="#compare-{r.id},{vers[0].id}">{tx("Compare them")}</a></p></div>{/if}
      {#if les.length}<div><h3 class="fh">{tx("Learn the technique")}</h3>{#each les as x (x.id)}<p><a href="#l-{x.id}">{x.t}</a> <small class="muted">· {x.m}</small></p>{/each}</div>{/if}
      <div><h3 class="fh">{tx("Storage")}</h3><p>{withF(storeIn(d)) || tx("Not stated.")}</p>{#if region() !== "eu"}<p class="note rule">{tx(rules().note)}</p>{/if}</div>
      <div><h3 class="fh">{tx("Allergens")}</h3>{#if r.algs.length}<p>{algsIn(d) || r.algs.map((a) => tx(ALG[a])).join(", ")}</p>{:else}<p>{tx("None of the 14 allergens is in the ingredients here. Check the labels of what you buy.")}</p>{/if}</div>
      {#if d.nu?.p}<div><h3 class="fh">{tx("Nutrition")}</h3><table class="nut"><thead><tr><th><span class="sr">{tx("Per")}</span></th><th>{tx("Protein")}</th><th>{tx("Fat")}</th><th>{tx("Carbs")}</th><th>kcal</th></tr></thead><tbody>
        <tr><td>{tx("Portion")}</td>{#each d.nu.p as v, i}<td>{nv(v, i)}</td>{/each}</tr>{#if d.nu.h}<tr><td>100 g</td>{#each d.nu.h as v, i}<td>{nv(v, i)}</td>{/each}</tr>{/if}</tbody></table></div>{/if}
    </div>
    <div class="card cardinfo"><div class="ver">
      <span>{#if r.mine}{@const v = cardVer(r)}{tx("Version")} {v.ver}{#if v.at}{" · " + tx("saved") + " " + fmtD(v.at)}{/if}{:else}{tx("Toquebook tech-card standard")}, {tx(STANDARD_ED)}{/if}</span>
      {#if ck}<span class="ok" class:stale={ck.stale}><Icon name="check" size={14} />{tx("Checked by")} {ck.by}, {fmtD(ck.at)}{#if ck.stale}{" · " + tx("changed since, check again")}{/if}</span><button class="lnk" onclick={() => r && unmark(r.id)}>{tx("Undo")}</button>
      {:else if !ckOpen && !who.home}<button class="lnk" onclick={openCheck}>{tx("Mark as checked by the chef")}</button>{/if}
    </div>
    {#if ckOpen}<div class="ckf"><input bind:value={ckBy} aria-label={tx("Checked by")} placeholder={tx("Chef's name")} maxlength="60" onkeydown={(e) => e.key === "Enter" && doCheck()} /><Button small kind="pri" onclick={doCheck}>{tx("Checked")}</Button><Button small onclick={() => (ckOpen = false)}>{tx("Cancel")}</Button></div>{/if}</div>
    {#if web}<p class="disc">{tx("From the page")} <a href={web} target="_blank" rel="noopener noreferrer">{web.replace(/^https?:\/\/(?:www\.)?/, "").replace(/\/.*$/, "")}</a></p>{/if}
    <p class="disc">{r.mine ? tx("Your own recipe, saved on this device.") + " " : ""}{tx("Allergens and diet tags come from the listed ingredients. Always check the labels of the products you buy. Nutrition values are estimates.")} </p>{#if !r.mine}<div class="disc"><ReportFix rid={r.id} name={rt(r)} mail={reportHref(r)} /></div>{/if}
  {/if}
</article>
{#if near.length}<section class="page near"><h2 class="th">{tx("More like this")}</h2><div class="list group">{#each near as x (x.id)}<RecipeRow dense r={x} />{/each}</div></section>{/if}
{/if}
<style>
  .sheet:has(+ .near) { padding-bottom: 0; min-height: 0; } .near { padding-top: 32px; }
  .noeat { margin: 0 0 14px; font-size: 15px; font-weight: 600; color: var(--warn); }
  .lnk-c { display: grid; gap: 8px; margin-top: 6px; } .lnk-c .eyebrow { margin: 0 0 2px; }
  .lnk-c a { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 8px 14px 8px 8px; border-radius: var(--r-m); background: var(--surface); box-shadow: var(--sh-1); color: var(--ink); font-weight: 600; font-size: 15px; }
  .lnk-c a span { flex: 1; } .lnk-c a :global(.ic) { color: var(--muted); }
  .stick-s { height: 1px; margin-bottom: -1px; }
  .orig { text-transform: none; letter-spacing: 0; font-weight: 500; opacity: .7; }
  .notes { margin: 12px 0; padding: 4px 16px; display: grid; gap: 6px; } .notes:has(.nt), .notes:has(textarea) { padding: 12px 16px; }
  .nh { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .nt { white-space: pre-wrap; font-size: 15px; line-height: 1.5; color: var(--ink); }
  .ne, .nadd { border: 0; background: transparent; color: var(--accent); font: 600 14px var(--f-body, inherit); min-height: 44px; padding: 0; display: inline-flex; align-items: center; gap: 6px; justify-self: start; }
  .na { display: flex; gap: 8px; }
  .notes textarea { width: 100%; }
  /* a short header: dish mark at the side, the name, one line of numbers; the grams start on the first screen */
  /* the head of the card is printed on a kitchen ticket, like the site (deep analysis 10.12 item 3) */
  .rt { padding: 34px 16px 16px; margin-bottom: 22px; }
  .mp { display: grid; gap: 10px; margin-top: 10px; } .mp:empty { display: none; }
  .rt .pass { margin-bottom: 0; box-shadow: inset 0 1px 0 var(--line); }
  .hd { display: grid; grid-template-columns: minmax(0, 1fr); row-gap: 2px; padding: 4px 0 0; }
  /* the dish stands on the rail beside the way back, its card hangs under it */
  .mast.slim { grid-template-columns: minmax(0, 1fr) auto; align-items: start; padding-bottom: 5px; } .stand { position: relative; z-index: 1; display: grid; grid-template-rows: 100%; align-items: end; justify-items: end; height: 120px; max-width: 200px; margin-bottom: -9px; } .stand :global(.dish) { align-self: end; margin-bottom: -6px; }
  .hd .eyebrow a { color: inherit; }
  h1 { font-size: clamp(30px, 8.4vw, 42px); line-height: 1.02; }
  .hd .eyebrow { margin: 0; }
  .sub { color: var(--muted); font-size: 15px; }
  .cardinfo { margin-top: 12px; padding: 14px 18px; }
  .ver { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: 13px; color: var(--muted); }
  .ver .ok { display: inline-flex; align-items: center; gap: 4px; color: var(--ok, #2f855a); font-weight: 600; } .ver .ok.stale { color: var(--warn); }
  .lnk { border: 0; background: none; min-height: 44px; padding: 0; color: var(--accent); font-size: 13px; font-weight: 600; }
  .ckf { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; }
  .ckf input { flex: 1 1 180px; min-width: 0; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 9px 12px; font-size: 15px; color: var(--ink); }
  .pass { display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); grid-auto-flow: dense; margin: 16px 0 0; box-shadow: inset 0 1px 0 var(--line), inset 0 -1px 0 var(--line); }
  .pass div { padding: 10px 12px; text-align: center; display: grid; gap: 2px; align-content: center; }
  .pass div + div { box-shadow: inset 1px 0 0 var(--hair); }
  .pass div.k { grid-column: 1 / -1; box-shadow: inset 0 1px 0 var(--hair); }
  dt { font-size: 12px; color: var(--muted); }
  dd { margin: 0; font: 700 22px/1.1 var(--f-num); letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  dd small { font: 500 13px var(--f-body); color: var(--muted); margin-left: .25em; letter-spacing: 0; }
  dd.sm { font: 600 14px/1.3 var(--f-body); letter-spacing: 0; }
  .algs { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding-top: 2px; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 14px 0 4px; }
  .wf { margin: 8px 0 4px; font-size: 14px; } .wf a, .fh + p a, .fh ~ p a { text-decoration: underline; text-underline-offset: 3px; }
  .hv { display: flex; align-items: center; gap: 12px; max-width: 420px; padding: 10px 4px; color: var(--ink); box-shadow: inset 0 -1px 0 var(--line); } .hv span { flex: 1; display: grid; } .hv b { font-size: 15px; font-weight: 600; } .hv small { font-size: 13px; color: var(--muted); }
  .wkl { display: flex; align-items: center; gap: 8px; margin: 10px 0 4px; max-width: 420px; border-radius: var(--r-m); background: var(--surface); box-shadow: var(--sh-1); padding-right: 8px; }
  .wkl button { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 8px 14px; border: 0; background: none; color: var(--ink); text-align: left; }
  .wkl button :global(.ic) { color: var(--accent); } .wkl span { display: grid; min-width: 0; } .wkl b { font-size: 15px; font-weight: 600; } .wkl small { font-size: 13px; color: var(--muted); }
  .wkl a { flex: none; display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 14px; font-weight: 600; }
  .cookb { display: inline-flex; align-items: center; gap: 6px; height: 46px; padding: 0 16px 0 12px; border-radius: var(--r-c); background: transparent; color: var(--ink); font-size: 15px; font-weight: 600; box-shadow: inset 0 0 0 1px var(--line); }
  .cookb :global(svg) { color: var(--accent); } .cookb:active { transform: scale(.95); }
  .rb { width: 46px; height: 46px; border: 0; border-radius: var(--r-c); display: grid; place-items: center; background: transparent; color: var(--ink); box-shadow: inset 0 0 0 1px var(--line); transition: transform .18s var(--ease); }
  .rb:active { transform: scale(.9); }
  .rb.open { background: var(--ink); color: var(--surface); box-shadow: none; }
  .menu { max-width: 420px; margin: 12px 0 0; padding: 6px; display: grid; }
  .menu button, .menu a { display: flex; align-items: center; gap: 12px; width: 100%; border: 0; background: none; padding: 12px; border-radius: var(--r-s); font-size: 15px; color: var(--ink); text-align: left; }
  .menu button:active, .menu a:active { background: var(--hair); }
  .menu :global(.ic) { color: var(--muted); }
  .pass div.alg dd { color: var(--ink); font-weight: 600; }
  .rb.on { color: var(--accent); background: var(--accent-soft); box-shadow: none; }
  .rb.on :global(path) { fill: currentColor; }
  .bench { margin: 8px 0 6px; }
  .bench .eyebrow { margin-bottom: 12px; }
  .strip { display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none; margin: 0 calc(-1 * var(--gap)); padding: 2px var(--gap) 10px; }
  .strip::-webkit-scrollbar { display: none; }
  .strip { gap: 8px; }
  .strip > * { flex: none; display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 14px 0 10px; border: 0; background: var(--surface); box-shadow: var(--sh-1), inset 0 0 0 1px var(--hair); border-radius: var(--r-c); color: var(--ink); font-size: 14px; font-weight: 600; white-space: nowrap; transition: transform .18s var(--ease), background .2s; }
  .strip > * :global(svg) { color: var(--muted); }
  @media (hover: hover) { .strip > *:hover { background: var(--sunk); } }
  .strip > *:active { transform: scale(.95); }
  .scaler { position: sticky; top: calc(var(--sat) + 64px); z-index: 5; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; padding: 10px 14px; margin: 12px 0 16px; border-radius: var(--r);
    background: color-mix(in srgb, var(--surface) 88%, transparent); backdrop-filter: saturate(1.6) blur(16px); -webkit-backdrop-filter: saturate(1.6) blur(16px); box-shadow: var(--sh-2); }
  /* not stuck: the portions row sits flat on the page; stuck under the bar it is solid: letters passing under frosted glass read as dirt */
  .scaler:not(.stuck) { background: none; backdrop-filter: none; -webkit-backdrop-filter: none; box-shadow: none; padding-left: 0; padding-right: 0; } .scaler.stuck { background: var(--surface); }
  .lb { font-size: 12px; color: var(--muted); }
  .qk { display: flex; gap: 2px; padding: 3px; border-radius: var(--r); background: var(--sunk); }
  .qk button { min-width: 44px; min-height: 40px; padding: 7px 10px; border: 0; border-radius: var(--r-c); background: none; color: var(--muted); font-size: 13.5px; font-weight: 600; font-variant-numeric: tabular-nums; transition: background .2s, color .2s, box-shadow .2s; }
  .qk button[aria-pressed="true"] { background: var(--surface); color: var(--ink); box-shadow: var(--sh-1); }
  @media (max-width: 480px) { :global(html.bigtext) .acts > :global(:first-child) { flex-basis: 100%; } :global(html.bigtext) .acts .cookb { flex: 1; justify-content: center; } }
  :global(html.bigtext) dd small { display: block; font-size: calc(13px * var(--cap)); }
  .fx { margin-left: auto; }
  @media (max-width: 560px) { .fx { margin-left: 0; width: 100%; } }
  .skel { height: 300px; border-radius: var(--r); background: linear-gradient(90deg, var(--sunk), var(--surface), var(--sunk)); background-size: 200% 100%; animation: sk 1.2s infinite; }
  @keyframes sk { to { background-position: -200% 0; } }
  /* ingredients and method are one sheet of paper, the main object of the screen (frontend-design 09.12) */
  .body { display: grid; gap: 32px; grid-template-columns: minmax(0, 1fr); margin-top: 8px; padding: 22px 20px; background: var(--paper); border-radius: var(--r); box-shadow: var(--sh-2); }
  @media (max-width: 600px) { .body { margin-left: calc(-1 * var(--gap) + 8px); margin-right: calc(-1 * var(--gap) + 8px); padding: 20px 16px; } }
  @media (min-width: 760px) { .pass { display: flex; } .pass div:not(.k) { flex: none; min-width: 96px; } .pass div.k { flex: 1; box-shadow: inset 1px 0 0 var(--hair); } .algs { justify-content: flex-start; } .pass div.k dt { text-align: left; } }
  @media (min-width: 760px) { .body { grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); } .body > section:first-child { position: sticky; top: calc(var(--sat) + 76px); align-self: start; max-height: calc(100vh - var(--sat) - 92px); overflow-y: auto; overscroll-behavior: contain; } }
  .body h2 { font-size: 24px; margin-bottom: 14px; }
  .comp { margin-bottom: 22px; } .comp h3 { font-size: 13px; font-family: var(--f-body); color: var(--ink-2); margin: 4px 0 8px; } .comp > .note { margin-bottom: 8px; }
  .ing { list-style: none; margin: 0; padding: 0; }
  .ing li + li { box-shadow: inset 0 1px 0 var(--hair); }
  .ing li { display: flex; align-items: center; gap: 6px; }
  .ing li > button { flex: 1 1 auto; min-width: 0; }
  .ing .pl { flex: none; display: grid; place-items: center; width: 36px; height: 36px; margin-right: -6px; border-radius: var(--r-c); color: var(--accent); background: var(--accent-soft, var(--sunk)); }
  .ing button { width: 100%; display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 13px 0; border: 0; background: transparent; text-align: left; font-size: 15px; color: var(--ink); }
  .ing b { font: 700 15.5px var(--f-num); letter-spacing: -.02em; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .ing li.yl { color: var(--muted); font-style: italic; }
  .clr { min-height: 44px; margin-top: 6px; padding: 0; border: 0; background: none; color: var(--accent); font-size: 14.5px; font-weight: 600; }
  .ing li.got button { color: var(--muted); text-decoration: line-through; }
  .ing li.got b { animation: done .35s var(--ease-out); }
  @keyframes done { 40% { transform: scale(1.1); color: var(--ok); } }
  .kw { margin: 0 0 14px; border-radius: var(--r-m); background: var(--sunk); }
  .kw summary { padding: 12px 14px; font-size: 14px; font-weight: 600; line-height: 1.4; cursor: pointer; } .kw summary span { font-weight: 400; color: var(--ink-2); }
  .kw > :global(dl) { padding: 0 14px 14px; }
  .steps { margin: 0; padding: 0; list-style: none; counter-reset: s; display: grid; gap: 2px; }
  .steps li { counter-increment: s; display: flex; gap: 16px; padding: 12px 6px; border-radius: var(--r-m); cursor: pointer; font-size: 15.5px; line-height: 1.6; transition: background .15s; }
  .steps li > :global(span) { min-width: 0; } .steps, .facts p, .ing li > button > span { overflow-wrap: anywhere; }
  .steps li:active { background: var(--sunk); }
  .steps li::before { content: counter(s); flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--surface); box-shadow: var(--sh-1); display: grid; place-items: center; font: 600 14px var(--f-display); margin-top: 0; transition: background .2s, color .2s; }
  .steps li::before { background: var(--sunk); box-shadow: none; }
  .steps li.done { color: var(--muted); }
  .steps li.done::before { content: "✓"; background: var(--ok); color: var(--bg); box-shadow: none; }
  .steps li.done::before { animation: done .35s var(--ease-out); }
  /* the animated tick (StepMark) stamps over the number: the number stays under it */
  .steps li { position: relative; }
  .pcs { display: block; margin-top: 4px; font-size: 13px; font-weight: 600; color: var(--muted); }
  .steps li > :global(.smk) { position: absolute; left: 6px; top: 12px; width: 30px; height: 30px; z-index: 1; }
  .steps.rvm li.done::before { content: counter(s); background: var(--sunk); color: var(--ink); box-shadow: none; animation: none; }
  .stn { margin-left: 8px; font: 500 11px var(--f-body); color: var(--muted); background: var(--sunk); padding: 3px 7px; border-radius: var(--r-c); vertical-align: middle; }
  .facts { display: grid; gap: 12px; margin-top: 26px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); }
  .facts > div { grid-template-columns: minmax(0, 1fr); background: var(--surface); border-radius: var(--r); box-shadow: var(--sh-1); padding: 18px 20px; display: grid; gap: 8px; align-content: start; font-size: 14.5px; }
  .facts .fh { font-family: var(--f-body); font-size: 12px; color: var(--muted); font-weight: 500; }
  .big { font: 600 24px var(--f-display); }
  .nut { border-collapse: collapse; font-size: calc(13.5px * var(--cap)); } .nut th, .nut td { padding: 5px 10px 5px 0; text-align: left; font-variant-numeric: tabular-nums; } .nut th { font-weight: 500; color: var(--muted); font-size: calc(12px * var(--cap)); }
  .disc { font-size: 12px; color: var(--muted); margin: 20px 0 0; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .pad { padding: 20px 0; }
  /* phones: grams on the first screen. Compact ticket (no serial line, the batch is in the pass anyway), one-line
     section label, smaller title, allergens on one row; ingredients start right under the scaler */
  @media (max-width: 600px) {
    .mast.slim { padding: 0 0 5px; } .stand { height: 84px; max-width: 120px; margin-top: 4px; } .stand :global(.dish) { width: 88px !important; height: 88px !important; } .rt { padding: 22px 14px 10px; margin-bottom: 12px; } .rt .serial { display: none; }
    .hd .eyebrow { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    h1 { font-size: clamp(24px, 6.8vw, 30px); line-height: 1.04; }
    .sub { font-size: 14px; line-height: 1.3; }
    .pass { margin-top: 10px; } .pass div { padding: 6px 4px; } dd { font-size: 19px; }
    .pass div.k { display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; padding: 6px 4px; }
    .pass div.k .algs { padding-top: 0; } .algs.many { gap: 5px; } .algs.many :global(svg) { display: none; }
    .pass div.alg:has(.algs) dt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    /* a long label or a large phone font moves the last buttons to a second row instead of running out of the button */
    .acts { margin-top: 10px; gap: 8px; } .acts > :global(:first-child) { flex: 1 1 auto; min-width: max-content; justify-content: center; white-space: nowrap; padding-left: 12px; padding-right: 12px; }
    .cookb { padding: 0 12px 0 8px; font-size: 14px; } .rb { flex: none; }
    @media (max-width: 400px) { .acts > :global(:first-child > svg) { display: none; } }
    @media (max-width: 385px) { .acts > :global(:first-child .om) { display: none; } } /* the whole mark: its canvas would stay on the letters */
    @media (max-width: 380px) { .acts { gap: 6px; } .acts > :global(:first-child) { padding-left: 8px; padding-right: 8px; font-size: 14px; } }
    .scaler .lb { display: none; } .scaler { gap: 4px 8px; padding: 8px 10px; margin: 8px 0 8px; }
    /* one row: the stepper, then the usual batches; more of them wait to the right */
    .scaler { flex-wrap: nowrap; } .scaler:has(.fx) { flex-wrap: wrap; } .qk { flex: 1 1 0; min-width: 0; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; } .qk::-webkit-scrollbar { display: none; } .qk button { flex: 1 0 42px; min-width: 42px; min-height: 44px; padding: 7px 4px; }
    .body { margin-top: 4px; padding-top: 16px; } .body h2 { font-size: 21px; margin-bottom: 8px; } .body { padding-top: 8px; } .body .ih { margin-bottom: 0; } .comp h3 { margin: 0 0 4px; }
    .scaler.stuck { padding: 6px 10px; gap: 8px; } .scaler.stuck .qk, .scaler.stuck .fx { display: none; }
  }
  .scaler.stuck .fx { display: none; }
  .sbt { border: 0; background: none; min-height: 44px; padding: 0 4px; color: var(--accent); font: 600 14px var(--f-body, inherit); margin-left: auto; }
  .ih { display: flex; align-items: center; justify-content: space-between; gap: 12px; } .body .ih { margin-bottom: 14px; } .body .ih h2 { margin: 0; }
  .setp { display: inline-flex; align-items: center; min-height: 40px; font-weight: 600; }
</style>
