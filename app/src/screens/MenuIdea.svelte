<script lang="ts">
  // Menu ideas for an event (Plamen 17.12.2026, interface option A with the ready formats of B):
  // the brief (format, service, guests, cuisine, dishes per course, who needs what) -> a menu from the library,
  // with lock, swap and shuffle, the menu balance, and one tap into the Kitchen order.
  import { t as tx, lang, rt, rs } from "../core/i18n.svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Seg from "../ui/Seg.svelte";
  import Dish from "../ui/Dish.svelte";
  import { R, dishPic } from "../core/catalog";
  import { CUISINES } from "../core/constants";
  import { FORMATS, SLOTS, SLOT_NAME, shownName, buffetGrams, type Slot, type Need } from "../core/menuIdea";
  import { mi, saveBrief, useFormat, make, swapAt, toggleLock, clearIdea, picks } from "../core/menuState.svelte";
  import { menuBalance } from "../core/balance";
  import { ord, addLine, inOrder, blankOrder } from "../core/kitchen.svelte";
  import { replan } from "../core/remind";
  import { toast } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  import { phCapture } from "../core/observe";

  const b = mi.brief;
  const STYLES = ["buffet", "plated", "canape"] as const;
  const MAIN_SLOTS: Slot[] = ["cold", "salad", "soup", "main", "vmain", "side", "dessert"];
  const NEEDS: [keyof Need, string][] = [["veg", "Vegetarian choice"], ["gf", "Gluten-free choice"], ["noPork", "No pork"], ["noNuts", "No nuts"], ["halal", "Halal"]];
  const total = $derived(Object.values(b.counts).reduce((t, n) => t + (Number(n) || 0), 0));
  const rows = $derived(SLOTS.filter(([s]) => MAIN_SLOTS.includes(s) || mi.more || (b.counts[s] || 0) > 0));
  const P = $derived.by(() => { void mi.picks; return picks(); });
  const groups = $derived(SLOTS.map(([s]) => ({ s, items: P.map((p, i) => ({ ...p, i })).filter((p) => p.slot === s) })).filter((g) => g.items.length));
  // portions as the Kitchen order will count them: a buffet guest takes a share of each dish (less of each when there are many),
  // at a plated dinner each guest has one of the mains on offer,
  // at a reception one piece of every kind, two of the small bowls and one of the drinks
  const nMains = $derived(P.filter((p) => p.slot === "main" || p.slot === "vmain").length);
  const kinds = (s: Slot) => P.filter((p) => p.slot === s).length;
  function share(p: (typeof P)[number]) {
    const pax = Number(b.pax) || 0;
    if (b.style === "canape") { const of = p.slot === "bowl" ? 2 : p.slot === "drink" ? 1 : 0; return of ? Math.ceil(pax * Math.min(1, of / kinds(p.slot))) : pax; }
    if (b.style === "plated") return p.slot === "main" || p.slot === "vmain" ? Math.ceil(pax / Math.max(1, nMains)) : pax;
    return p.r.pg && (!p.r.pu || p.r.pu === "g") ? (pax * buffetGrams(p, P)) / p.r.pg : pax;
  }
  const bal = $derived(P.length ? menuBalance(P.map((p) => ({ r: p.r, portions: share(p) })), Number(b.pax) || 0, { main: nMains > 0 || kinds("bowl") > 0, dessert: kinds("dessert") > 0 }) : []);
  const fmt = $derived(FORMATS.find((f) => f.id === mi.fmt));
  const cuiName = (c: number) => (c === -2 ? "Chef's pick" : c === -1 ? "International mix" : CUISINES[c]);
  const ideaCui = $derived.by(() => { if (b.cui !== -2) return b.cui; const c = new Map<number, number>(); for (const p of P) if (p.r.tg[2] >= 0) c.set(p.r.tg[2], (c.get(p.r.tg[2]) || 0) + 1); return [...c].sort((x, y) => y[1] - x[1])[0]?.[0] ?? -1; });
  const kind = $derived(tx(fmt ? fmt.name : b.style === "plated" ? "Plated menu" : b.style === "canape" ? "Reception" : "Buffet"));
  const title = $derived(ideaCui < 0 ? kind : lang.v === "es" ? kind + ": " + tx(CUISINES[ideaCui]) : CUISINES[ideaCui] + " " + kind.charAt(0).toLowerCase() + kind.slice(1));
  let confirm = $state(false);

  function setCount(s: Slot, d: number) { b.counts[s] = Math.max(0, Math.min(12, (b.counts[s] || 0) + d)); mi.fmt = ""; saveBrief(); }
  function setNeed(k: keyof Need) { b.need[k] = !b.need[k]; if (k === "halal" && b.need.halal) b.need.noPork = true; saveBrief(); }
  function go() {
    if (!total) return;
    const n = make(); phCapture("menu_idea", { fmt: mi.fmt || "custom", n });
    if (n < total) toast.show(tx("Fewer dishes than asked: see the notes"));
    scrollTo({ top: 0 });
  }
  function reshuffle() { make(); }
  function swapOne(i: number) { if (!swapAt(i)) toast.show(tx("No other dish fits here")); }
  function toOrder(replace: boolean) {
    if (replace) ord.set({ ...blankOrder(), reserve: ord.v.reserve });
    const o = ord.v;
    if (!o.name) o.name = title.charAt(0).toUpperCase() + title.slice(1);
    o.pax = Number(b.pax) || o.pax;
    for (const p of P) if (!inOrder(p.r.id)) {
      addLine(p.r.id);
      const l = o.lines.find((x) => x.id === p.r.id), n = share(p);
      if (!l) continue;
      if (b.style !== "buffet") { l.mode = "plated"; l.gpg = null; l.pre = null; if (n !== Number(b.pax)) l.pax = n; }
      else if (l.mode === "buffet") l.gpg = buffetGrams(p, P);
    }
    ord.save(); replan(); confirm = false;
    toast.show(tx("Heard. Menu added to the order"), "heard");
    router.go("#kitchen");
  }
  // on a buffet the row says what one guest takes, otherwise the portion of the card
  const amount = (p: (typeof P)[number]) => { const u = p.r.pu || "g"; return !p.r.pg ? "" : b.style === "buffet" && u === "g" ? buffetGrams(p, P) + " " + tx("g per guest") : p.r.pg + " " + u; };
  const tags = (p: (typeof P)[number], r = p.r) => [r.diet === 2 ? "VG" : r.diet === 1 ? "V" : "", r.algs.includes(1) ? "" : tx("no gluten"), amount(p)].filter(Boolean).join(" · ");
</script>
<div class="page">
  <a class="back" href="#kitchen"><Icon name="back" size={16} />{tx("Kitchen")}</a>
  {#if !mi.picks}
    <div class="head"><h1>{tx("Suggest a menu")}</h1><p class="note">{tx("Say what the event needs. Toquebook picks the dishes from the library: you lock what you like and swap the rest.")}</p></div>
    <section class="fmts" aria-label={tx("Ready event formats")}>
      {#each FORMATS as f (f.id)}<button class="fm" aria-pressed={mi.fmt === f.id} onclick={() => useFormat(f.id)}><b>{tx(f.name)}</b><small>{tx(f.line)}</small><i>{Object.values(f.counts).reduce((t, n) => t + (n || 0), 0)} {tx(f.style === "canape" ? "kinds" : "dishes")}</i></button>{/each}
    </section>
    <div class="row">
      <Seg options={["Buffet", "Plated", "Canapés"]} value={STYLES.indexOf(b.style)} onchange={(i) => { b.style = STYLES[i]; mi.fmt = ""; saveBrief(); }} />
    </div>
    <div class="g2">
      <label class="tf"><span>{tx("Guests")}</span><input type="number" inputmode="numeric" min="1" bind:value={b.pax} oninput={saveBrief} /></label>
      <label class="tf"><span>{tx("Cuisine")}</span><select bind:value={b.cui} onchange={saveBrief}>{#each [-2, -1, ...CUISINES.map((_, i) => i)] as c}<option value={c}>{tx(cuiName(c))}</option>{/each}</select></label>
    </div>
    <section class="card cnt" aria-label={tx("Dishes per course")}>
      {#each rows as [s, name, hint] (s)}
        <div class="cr"><span><b>{tx(name)}</b>{#if hint}<small>{tx(hint)}</small>{/if}</span>
          <span class="st"><button aria-label={tx("Fewer") + " " + tx(name).toLowerCase()} disabled={!b.counts[s]} onclick={() => setCount(s, -1)}><Icon name="minus" size={16} /></button><b class="num">{b.counts[s] || 0}</b><button aria-label={tx("More") + " " + tx(name).toLowerCase()} onclick={() => setCount(s, 1)}><Icon name="plus" size={16} /></button></span></div>
      {/each}
      {#if !mi.more}<button class="mo" onclick={() => { mi.more = true; saveBrief(); }}>{tx("More: hot bites, bread, drinks")}</button>{/if}
    </section>
    <div class="nd"><p class="eyebrow">{tx("Guests who need")}</p>
      <div class="chips">{#each NEEDS as [k, l]}<button class="chip" aria-pressed={!!b.need[k]} onclick={() => setNeed(k)}>{#if b.need[k]}<Icon name="check" size={14} />{/if}{tx(l)}</button>{/each}</div>
    </div>
    <div class="go"><Button kind="pri" disabled={!total} onclick={go}>{tx("Suggest a menu")} · <span class="num">{total}</span> {tx(total === 1 ? "dish" : "dishes")}</Button></div>
  {:else}
    <div class="head"><h1>{tx("Menu idea")}</h1><p class="note">{(title.charAt(0).toUpperCase() + title.slice(1))} · <b class="num">{b.pax}</b> {tx("guests")} · <b class="num">{P.length}</b> {tx(P.length === 1 ? "dish" : "dishes")}</p></div>
    <div class="tb"><Button small icon="shuffle" onclick={reshuffle}>{tx("Shuffle the rest")}</Button><small class="muted">{mi.locked.length ? tx("Locked dishes stay") : tx("Lock the dishes you want to keep")}</small></div>
    <div class="grps">
      {#each groups as g (g.s)}
        <section class="card grp"><h2>{tx(SLOT_NAME[g.s])}<small class="num">{g.items.length}</small></h2>
          {#each g.items as p (p.r.id)}{@const lk = mi.locked.includes(p.r.id)}{@const name = shownName(p.r, R)}
            <div class="it">
              <Dish kind={dishPic(p.r)} size={36} />
              <a href="#r-{p.r.id}"><b>{name}</b>{#if name === rt(p.r) && p.r.s}<small class="s">{rs(p.r)}</small>{/if}<small>{tags(p)}</small></a>
              <button class="ib" class:on={lk} aria-pressed={lk} aria-label={tx(lk ? "Unlock" : "Lock") + " " + rt(p.r)} onclick={() => toggleLock(p.r.id)}><Icon name="lock" size={18} /></button>
              <button class="ib" aria-label={tx("Swap") + " " + rt(p.r)} disabled={lk} onclick={() => swapOne(p.i)}><Icon name="swap" size={18} /></button>
            </div>
          {/each}
        </section>
      {/each}
    </div>
    {#if mi.notes.length || bal.length}
      <section class="card pad bal" aria-label={tx("Menu balance")}><p class="eyebrow">{tx("Menu balance")}</p>
        <ul>{#each mi.notes as n}<li class="warn"><Icon name="info" size={15} /><span>{n}</span></li>{/each}{#each bal as x}<li class:warn={!x.ok}><Icon name={x.ok ? "check" : "close"} size={15} /><span>{x.t}</span></li>{/each}</ul>
      </section>
    {/if}
    {#if confirm}
      <div class="card pad cf" role="group" aria-label={tx("The order already has dishes")}>
        <b>{tx("The order already has")} <span class="num">{ord.v.lines.length}</span> {tx(ord.v.lines.length === 1 ? "dish" : "dishes")}</b>
        <div class="acts"><Button kind="pri" onclick={() => toOrder(true)}>{tx("Start a new order")}</Button><Button onclick={() => toOrder(false)}>{tx("Add to the current order")}</Button><Button kind="ghost" onclick={() => (confirm = false)}>{tx("Cancel")}</Button></div>
      </div>
    {:else}
      <div class="acts end"><Button onclick={clearIdea} icon="edit">{tx("Change the brief")}</Button><Button kind="pri" icon="tab-order" onclick={() => (ord.v.lines.length ? (confirm = true) : toOrder(false))}>{tx("Add to the order")}</Button></div>
    {/if}
    <p class="note">{tx("Picked by rules: one cuisine, a different main ingredient in each main, vegetarian sides, the choices you asked for. Check every card before the event.")}</p>
  {/if}
</div>
<style>
  .head { margin: 14px 0 16px; display: grid; gap: 6px; max-width: 640px; }
  .fmts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 16px; }
  .fm { display: grid; gap: 4px; align-content: start; text-align: left; padding: 12px 14px; border: 0; border-radius: var(--r); background: var(--raised); box-shadow: var(--sh-1); color: var(--ink); min-height: 96px; transition: transform .15s var(--ease); }
  .fm:active { transform: scale(.98); }
  .fm b { font: 600 16px/1.15 var(--f-head); font-stretch: var(--head-w); } .fm small { font-size: 12.5px; color: var(--muted); line-height: 1.35; }
  .fm i { font: 700 12px var(--f-num); font-style: normal; color: var(--accent); }
  .fm[aria-pressed="true"] { background: var(--accent-soft); box-shadow: inset 0 0 0 2px var(--accent); }
  .row { margin-bottom: 12px; }
  .g2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; max-width: 640px; margin-bottom: 14px; }
  .tf { display: grid; gap: 5px; min-width: 0; } .tf span { font-size: 12px; color: var(--muted); }
  .tf input, .tf select { width: 100%; min-width: 0; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 11px 14px; font-size: 16px; outline: none; color: var(--ink); }
  .tf input { font: 700 18px var(--f-num); }
  .tf input:focus, .tf select:focus { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .cnt { padding: 4px 16px; max-width: 640px; }
  .cr { display: flex; align-items: center; gap: 10px; min-height: 56px; box-shadow: inset 0 -1px 0 var(--hair); }
  .cr > span:first-child { flex: 1; min-width: 0; display: grid; } .cr b { font-size: 15px; font-weight: 600; } .cr small { font-size: 12.5px; color: var(--muted); }
  .st { display: inline-flex; align-items: center; gap: 4px; padding: 3px; border-radius: var(--r-c); background: var(--sunk); }
  .st button { width: 44px; height: 44px; border: 0; border-radius: var(--r-c); background: var(--raised); box-shadow: var(--sh-1); display: grid; place-items: center; color: var(--ink); }
  .st button:disabled { opacity: .4; }
  .st b { width: 30px; text-align: center; font: 700 17px var(--f-num); }
  .mo { width: 100%; min-height: 48px; border: 0; background: transparent; color: var(--accent); font-size: 14px; font-weight: 600; text-align: left; }
  .nd { margin: 16px 0; max-width: 640px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 14px; }
  .chip[aria-pressed="true"] { background: var(--pri); color: var(--pri-ink); }
  .go { position: sticky; bottom: calc(var(--tabh) + var(--sab)); z-index: 2; max-width: 640px; margin: 0 -20px; padding: 10px 20px 12px; background: var(--bg); box-shadow: 0 -1px 0 var(--line); }
  .go :global(.btn) { width: 100%; min-height: 52px; font-size: 16px; font-weight: 600; background: var(--accent); color: var(--accent-ink); }
  @media (min-width: 700px) { .fmts { grid-template-columns: repeat(3, minmax(0, 1fr)); } .go { margin: 0; padding: 12px 0; } } @media (min-width: 981px) { .go { bottom: 0; } }
  .tb { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 12px; }
  .grps { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr)); align-items: start; }
  .grp { padding: 6px 8px 6px 16px; }
  .grp h2 { display: flex; justify-content: space-between; align-items: center; margin: 6px 8px 2px 0; font: 600 13px var(--f-body); color: var(--accent); }
  .grp h2 small { color: var(--muted); font-size: 12px; }
  .it { display: flex; align-items: center; gap: 10px; min-height: 58px; padding: 8px 0; box-shadow: inset 0 1px 0 var(--hair); }
  .it a { flex: 1; min-width: 0; display: grid; color: var(--ink); }
  .it a b { font: 600 15px/1.25 var(--f-display); } .it a small { font-size: 12.5px; color: var(--muted); }
  .it a .s { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ib { flex: none; width: 44px; height: 44px; border: 0; border-radius: var(--r-c); background: transparent; color: var(--muted); display: grid; place-items: center; }
  .ib.on { background: var(--accent-soft); color: var(--accent); }
  .ib:disabled { opacity: .35; }
  .bal { margin-top: 12px; max-width: 760px; }
  .bal ul { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 6px; }
  .bal li { display: flex; gap: 8px; align-items: flex-start; font-size: 14px; line-height: 1.35; color: var(--muted); }
  .bal li.warn { color: var(--ink); }
  .bal li :global(svg) { flex: none; margin-top: 2px; color: var(--ok); } .bal li.warn :global(svg) { color: var(--accent); }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0 8px; }
  .cf { margin-top: 16px; display: grid; gap: 4px; max-width: 640px; }
  .num { font-family: var(--f-num); font-variant-numeric: tabular-nums; }
</style>
