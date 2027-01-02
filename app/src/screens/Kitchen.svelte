<script lang="ts">
  import { pickDishes } from "../core/ui.svelte";
  import { t as tx, nf, tf, pn, rt } from "../core/i18n.svelte";
  // Production: the current order, its order list by section or by supplier, files to print, saved orders and menus.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Field from "../ui/Field.svelte";
  import Seg from "../ui/Seg.svelte";
  import Empty from "../ui/Empty.svelte";
  import Dish from "../ui/Dish.svelte";
  import AddDish from "../ui/AddDish.svelte";
  import { replan } from "../core/remind";
  import { menuBalance } from "../core/balance";
  import { ord, orderTick, tickOrder, clearTicks, compute, portions, saveOrder, savedOrders, savedMenus, openSaved, orderText, money, blankOrder, saveMenu, deleteSaved, sup, supGroups, supText, supOf, setSup, supPhone } from "../core/kitchen.svelte";
  import { orderPdf, orderCsv, mxPdf, svcPdf, orderDishes } from "../core/pdfs";
  import { makePdf, saveFile, fileBase, fmtDay, today } from "../core/files";
  import { again } from "../core/ticks";
  import { byId, D, dishPic } from "../core/catalog";
  import { ALG } from "../core/constants";
  import { fmtQ, fmtQU, wholeP } from "../core/util";
  import { KEYS } from "../core/store.svelte";
  import { undoable } from "../core/undo";
  import { toast, copyText, shareText } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  import { H, dueToday } from "../core/haccp.svelte";
  import { S, toBuy, low } from "../core/stock.svelte";
  import { cloud } from "../core/cloud.svelte";
  import { guestLink, qrSvg, guestPdf } from "../core/guest";
  let showQr = $state(false);
  const gLink = $derived.by(() => { void JSON.stringify(o.lines); return showQr ? guestLink(o.name || "", orderDishes()) : ""; });
  const nDue = $derived(H.v.on ? dueToday().length : 0);
  const nLow = $derived.by(() => { void JSON.stringify(S.v.have); return S.v.on ? low().length : 0; });
  const tab = $derived(router.route.arg === "saved" ? 1 : 0);
  let rev = $state(0);
  const o = $derived(ord.v);
  const c = $derived.by(() => { void rev; void JSON.stringify(o); return compute(); });
  const saved = $derived.by(() => { void rev; return savedOrders(); });
  const menus = $derived.by(() => { void rev; return savedMenus(); });
  const KS = ["0.5", "0.7", "0.8", "1", "1.2", "1.3", "1.5"];
  function upd() { ord.save(); replan(); }
  // a long order shows its dishes as short rows; the pencil opens guests, grams and popularity of one dish
  let opened = $state<string[]>([]);
  function remove(id: string) { undoable("Removed from the order", [ord], () => { o.lines = o.lines.filter((l) => l.id !== id); upd(); }, { back: replan }); }
  let by = $state(0), showMx = $state(false);
  const groups = $derived.by(() => { void JSON.stringify(sup.v); return by ? supGroups(c) : []; });
  const dishes = $derived.by(() => { void JSON.stringify(o.lines); return orderDishes(); });
  const bal = $derived.by(() => { void JSON.stringify(o); return menuBalance(o.lines.map((l) => ({ r: byId.get(l.id)!, portions: portions(l) / (1 + (Number(o.reserve) || 0) / 100) })).filter((x) => x.r), Number(o.pax) || 0); });
  const AK = Object.keys(ALG).map(Number);
  const base = () => fileBase(o.name || "order") + (o.date ? "_" + o.date : "");
  function del(id: string, menu: boolean) {
    undoable(menu ? "Menu deleted" : "Order deleted", [menu ? KEYS.menus : KEYS.saved, ord], () => deleteSaved(id, menu), { cue: "eightysix", back: () => rev++ }); rev++;
  }
  const STEPS = [["ev", "Event"], ["dishes", "Dishes"], ["shop", "Shopping"], ["", "Prep plan"], ["files", "Files"]];
  function goStep(id: string) { if (!id) return router.go("#prep"); document.getElementById("k-" + id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }
  let was = "";
  function dated() { if (again(was, o.date, today())) clearTicks(); if (o.date > "2000") was = o.date; upd(); }
  function newOrder() { undoable("New order", [ord], () => ord.set(blankOrder()), { back: replan }); }
</script>
<div class="page">
  <div class="mast"><h1>{tx("Kitchen")}</h1></div>
  {#if H.v.on}<a class="card hz press" href="#haccp"><Icon name="thermo" size={22} /><span><b>{tx("Food safety logs")}</b><small>{nDue ? tf(nDue > 1 ? "{0} units not checked today" : "1 unit not checked today", nDue) : tx("Temperatures checked today")}</small></span><Icon name="fwd" size={16} /></a>{/if}
  {#if S.v.on}<a class="card hz press" href="#stock"><Icon name="stock" size={22} /><span><b>{tx("Stock and write-offs")}</b><small>{nLow ? tf(nLow > 1 ? "{0} products running low" : "1 product running low", nLow) : tf("{0} products on hand", Object.keys(S.v.have).length)}</small></span><Icon name="fwd" size={16} /></a>{/if}
  {#each cloud.signed ? cloud.a.kitchens : [] as kk (kk.id)}<a class="card hz press" href="#team-{kk.id}"><Icon name="tool-prep" size={22} /><span><b>{tx("Kitchen mode ·")} {kk.name}</b><small>{tx("Prep board, house cards and team")}</small></span><Icon name="fwd" size={16} /></a>{/each}
  <div class="tabs2"><a href="#kitchen" aria-current={tab === 0 ? "page" : undefined}>{tx("Current order")}</a><a href="#kitchen-saved" aria-current={tab === 1 ? "page" : undefined}>{tx("Saved orders and menus")}</a></div>

  {#if tab === 0}
    {#if !o.lines.length}
      <Empty art="ticket" title={tx("The order is empty")}>{tx("Add dishes and guests: Toquebook makes the shopping list, the prep plan and the files to print.")}<div class="ead"><AddDish /></div><div class="ea"><Button kind="pri" icon="tab-recipes" onclick={pickDishes}>{tx("Pick dishes")}</Button><Button icon="shuffle" href="#menu-idea">{tx("Suggest a menu")}</Button><Button href="#kitchen-saved">{tx("Saved menus")}</Button></div></Empty>
    {:else}
      <nav class="steps" aria-label={tx("Event steps")}>{#each STEPS as [id, name], i}<button onclick={() => goStep(id)}><i>{i + 1}</i>{tx(name)}</button>{/each}</nav>
      <div class="kcols"><div class="kl">
      <section class="card pad ev" id="k-ev">
        <label class="tf"><span>{tx("Event or menu")}</span><input bind:value={o.name} oninput={upd} placeholder={tx("e.g. Saturday buffet")} /></label>
        <label class="tf"><span>{tx("Date")}</span><input type="date" bind:value={o.date} onfocus={() => (was = o.date)} oninput={dated} /></label>
        <Field label={tx("Guests")} bind:value={o.pax} /><Field label={tx("Reserve %")} bind:value={o.reserve} />
      </section>
      <section class="sec" id="k-dishes"><div class="sec-h"><h2>{tx("Dishes")}</h2><small class="muted">{o.lines.length}</small><a class="sug" href="#menu-idea"><Icon name="shuffle" size={15} />{tx("Suggest a menu")}</a></div>
        <AddDish />
        <div class="lines">{#each o.lines as l (l.id)}{@const r = byId.get(l.id)}{#if r}{@const shut = o.lines.length > 3 && !opened.includes(l.id)}
          <div class="ln card" class:shut>
            <div class="lt"><Dish kind={dishPic(r)} size={40} /><a href="#r-{r.id}"><b>{rt(r)}</b><small>{shut && l.mode === "buffet" && l.gpg ? nf(l.gpg) + " " + tx("g per guest") + " · " : ""}{nf(wholeP(portions(l)))} {tx("portions")}{!shut && r.pg ? " × " + r.pg + " " + (r.pu || "g") : ""}</small></a>
              {#if o.lines.length > 3}<button class="x ed" aria-expanded={!shut} aria-label={tf("Portions of {0}", rt(r))} onclick={() => (opened = shut ? [...opened, l.id] : opened.filter((x) => x !== l.id))}><Icon name={shut ? "edit" : "check"} size={16} /></button>{/if}
              <button class="x" aria-label={tf("Remove {0}", rt(r))} onclick={() => remove(l.id)}><Icon name="close" size={16} /></button></div>
            {#if !shut}
            <Seg options={["Buffet", "Plated"]} value={l.mode === "buffet" ? 0 : 1} onchange={(i) => { l.mode = i ? "plated" : "buffet"; upd(); }} />
            <div class="g3">
              <label class="tf"><span>{tx("Guests")}</span><input type="number" inputmode="numeric" min="0" value={l.pax ?? ""} placeholder={String(o.pax)} oninput={(e) => { const v = (e.target as HTMLInputElement).value; l.pax = v === "" ? null : Number(v); upd(); }} /></label>
              {#if l.mode === "buffet"}
                <label class="tf"><span>{tx("g per guest")}</span><input type="number" inputmode="decimal" min="0" value={l.gpg ?? ""} placeholder={r.pg ? String(r.pg) : ""} oninput={(e) => { const v = (e.target as HTMLInputElement).value; l.gpg = v === "" ? null : Number(v); upd(); }} /></label>
                <label class="tf"><span>{tx("K popularity")}</span><select value={String(l.k)} onchange={(e) => { l.k = Number((e.target as HTMLSelectElement).value); upd(); }}>{#each KS as k}<option value={k}>{k}</option>{/each}</select></label>
              {/if}
            </div>
            {/if}
          </div>
        {/if}{/each}</div>
        {#if bal.length}<div class="card pad bal" aria-label={tx("Menu balance")}><p class="eyebrow">{tx("Menu balance")}</p><ul>{#each bal as b}<li class:warn={!b.ok}><Icon name={b.ok ? "check" : "close"} size={15} /><span>{tx(b.t)}</span></li>{/each}</ul></div>{/if}
      </section>

      </div>
      <section class="sec ticket paper" id="k-shop">
        <div class="th"><div><p class="eyebrow">{tx("Order list")}</p><h2>{tx(o.name || "Order")}</h2><p class="note">{fmtDay(o.date) || tx("no date")} · {o.pax} {tx("guests · reserve")} {o.reserve}% · {c.count} {tx(c.count === 1 ? "product" : "products")}</p></div>
          <div class="ta"><Button small icon="copy" onclick={() => copyText(orderText(c), "Order list copied")}>{tx("Copy")}</Button><Button small icon="share" onclick={() => shareText(tx("Order list"), orderText(c))}>{tx("Share")}</Button></div></div>
        {#if c.count}<div class="segw"><Seg options={["By section", "By supplier"]} value={by} onchange={(i) => (by = i)} /></div>{/if}
        {#if by === 0}
          {#each c.secs as s, i}{#if s.length}
            <h3>{tx(D.sections[i])}</h3>
            <ul>{#each s as it}{@const k = it.name + "|" + it.unit}{@const sb = S.v.on ? toBuy(it.name, it.q) : null}{@const T = orderTick("b" + k, it.q)}<li class:got={T.done}><button aria-pressed={T.done} onclick={() => tickOrder("b" + k, it.q)}><span>{pn(it.name)}{#if it.note}<small>{tx(it.note)}</small>{/if}{#if it.pk}<small class="pk">{it.pk} × {it.pz} {tx(it.unit)} {tx("packs")}</small>{/if}{#if sb?.tracked}<small class="sb">{tx("On hand")} {fmtQ(sb.have) === "–" ? "0" : fmtQ(sb.have)} · {sb.buy > 0 ? tf("buy {0}", fmtQ(sb.buy)) : tx("enough")}</small>{/if}{#if T.more}<small class="mr">{fmtQU(T.more, it.unit)[0]} {tx(fmtQU(T.more, it.unit)[1])} {tx("more to buy")}</small>{/if}</span><b class="num">{fmtQU(it.q, it.unit)[0]} <i>{tx(fmtQU(it.q, it.unit)[1])}</i></b></button></li>{/each}</ul>
          {/if}{/each}
        {:else}
          {#each groups as g}
            <div class="sg"><h3>{g.s ? g.s.name : tx("No supplier")} · {g.items.length}</h3>
              {#if g.s}<span class="sga"><a class="mini" href="https://wa.me/{supPhone(g.s.phone)}?text={encodeURIComponent(supText(g))}" target="_blank" rel="noopener">{tx("WhatsApp")}</a><a class="mini" href="viber://forward?text={encodeURIComponent(supText(g))}">{tx("Viber")}</a><button class="mini" aria-label={tf("Share the order for {0}", g.s.name)} onclick={() => shareText(tf("Order for {0}", g.s!.name), supText(g))}><Icon name="share" size={15} /></button></span>{/if}</div>
            <ul>{#each g.items as it}<li class="si"><span>{pn(it.name)}{#if sup.v.list.length}<select aria-label={tf("Supplier for {0}", pn(it.name))} value={supOf(it.name)?.id || ""} onchange={(e) => setSup(it.name, (e.target as HTMLSelectElement).value)}><option value="">{tx("Supplier…")}</option>{#each sup.v.list as x}<option value={x.id}>{x.name}</option>{/each}</select>{/if}</span><b class="num">{fmtQU(it.q, it.unit)[0]} <i>{tx(fmtQU(it.q, it.unit)[1])}</i></b></li>{/each}</ul>
          {/each}
          {#if sup.v.list.length}<p class="note"><a href="#suppliers">{tx("Manage suppliers")}</a></p>
          {:else}<div class="nosup"><b>{tx("No suppliers yet")}</b><p class="note">{tx("Add your suppliers, then pick one for each product. The app remembers it for every next order.")}</p><Button small href="#suppliers" icon="plus">{tx("Add suppliers")}</Button></div>{/if}
        {/if}
        {#if c.algs.length}<p class="note al">{tx("Allergens:")} {c.algs.map((a) => tx(ALG[a])).join(", ")}</p>{/if}
        {#if c.miss.length}<p class="note">{tx("Not counted (no product data yet):")} {c.miss.join(", ")}</p>{/if}
        {#if c.count}<p class="cost">{#if c.cost.n}{tx("Food cost")} <b>{money(c.cost.sum)}</b>{Number(o.pax) > 0 ? ` · ${money(c.cost.sum / Number(o.pax))} ${tx("per guest")}` : ""}{c.cost.n < c.count ? ` · ${tx("prices for")} ${c.cost.n} ${tx("of")} ${c.count} ${tx("products")}` : ""}{c.buy.n ? ` · ${tx("buying whole packs")} ${money(c.buy.sum)}` : ""}{:else}{tx("No prices yet.")}{/if} <a href="#prices">{tx(c.cost.n ? "Edit prices" : "Add prices")}</a></p>{/if}
      </section>
      </div>

      <a class="card hz press plan" href="#prep"><Icon name="tool-prep" size={22} /><span><b>{tx("Prep plan by day")}</b><small>{tx("Two days before, the day before, service day: what to start when")}</small></span><Icon name="fwd" size={16} /></a>
      <div class="acts">
        <Button kind="pri" icon="check" onclick={() => { const r = saveOrder(); if (r) { rev++; toast.show("Heard. Order saved on this device", "heard"); } }}>{tx(o.sid ? "Update saved order" : "Save order")}</Button>
        <Button icon="book" onclick={() => { const m = saveMenu(); if (m) { rev++; toast.show(tf(m.updated ? "Menu updated: {0}" : "Menu saved: {0}", m.name)); } }}>{tx("Save as menu")}</Button>
        <Button icon="plus" onclick={newOrder}>{tx("New order")}</Button>
      </div>
      {#snippet file(ic: string, t: string, d: string)}<Icon name={ic} size={20} /><span><b>{tx(t)}</b><small>{tx(d)}</small></span><Icon name="fwd" size={16} />{/snippet}
      <section class="sec" id="k-files"><div class="sec-h"><h2>{tx("Files to print and send")}</h2></div>
        <div class="card fl">
          <button disabled={!c.count} onclick={() => makePdf("Order_List_" + base() + ".pdf", orderPdf)}>{@render file("pdf", "Order list, PDF", "By shop section, to print or send")}</button>
          <button disabled={!c.count} onclick={() => saveFile("Order_List_" + base() + ".csv", orderCsv())}>{@render file("copy", "Order list, CSV", "Opens in Excel and Google Sheets")}</button>
          <button onclick={() => makePdf("Service_Cards_" + fileBase(o.name || "menu") + ".pdf", () => svcPdf(dishes))}>{@render file("cook", "Service cards", "For the waiters: what is in each dish, two on a page")}</button>
          <a href="#book-order">{@render file("book", "Card book", "The tech cards of the order in one PDF")}</a>
          <button aria-expanded={showMx} onclick={() => (showMx = !showMx)}>{@render file("tool-allergen", "Allergen matrix", "14 allergens in every dish, and a QR for the guests")}</button>
        </div>
      {#if showMx}
        <section class="card pad mx">
          <div class="th"><div><p class="eyebrow">{tx("The 14 allergens, EU 1169/2011")}</p><h2>{tx("Allergen matrix")}</h2></div><Button small icon="pdf" onclick={() => makePdf("Allergen_Matrix_" + base() + ".pdf", mxPdf)}>{tx("PDF")}</Button></div>
          <div class="mxw"><table><thead><tr><th>{tx("Dish")}</th>{#each AK as k}<th title={tx(ALG[k])}>{k}</th>{/each}</tr></thead>
            <tbody>{#each dishes as r}<tr><td>{rt(r)}</td>{#each AK as k}<td class:y={r.algs.includes(k)} title={tx(ALG[k])}>{r.algs.includes(k) ? "●" : ""}</td>{/each}</tr>{/each}</tbody></table></div>
          <p class="note">{AK.map((k) => k + " " + tx(ALG[k])).join(" · ")}{tx(". From the listed ingredients: check product labels.")}</p>
          <div class="qa"><Button small icon="share" pressed={showQr} onclick={() => (showQr = !showQr)}>{tx("QR for guests")}</Button></div>
          {#if showQr}<div class="qr">
            <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own QR SVG -->
            <div class="qimg">{@html qrSvg(gLink, 180)}</div>
            <div class="qt"><b>{tx("Guests scan it and see the allergens of each dish")}</b><p class="note">{tx("No app or internet account needed. Print table cards, or share the link. If you change the dishes, print new cards.")}</p>
              <div class="acts"><Button small kind="pri" icon="pdf" onclick={() => makePdf("Allergen_QR_" + base() + ".pdf", () => guestPdf(o.name || "", gLink))}>{tx("Table cards PDF")}</Button><Button small icon="copy" onclick={() => copyText(gLink, "Link copied")}>{tx("Copy link")}</Button><Button small href={gLink}>{tx("Preview")}</Button></div></div>
          </div>{/if}
        </section>
      {/if}
      </section>
      <p class="note" style:margin-top="14px">{tx("Gross (as-bought) quantities from the recipe net weights with standard trim losses. Deduct your stock on hand. Deep-frying oil is not included. Suppliers:")} <a href="#suppliers">{sup.v.list.length ? tf("{0} saved", sup.v.list.length) : tx("add yours")}</a>.</p>
    {/if}
  {:else}
    <section class="sec"><div class="sec-h"><h2>{tx("Saved orders")}</h2><small class="muted">{saved.length}</small></div>
      {#if saved.length}<div class="sl">{#each saved as s (s.id)}<div class="card sv"><button class="op" onclick={() => { openSaved(s.id); router.go("#kitchen"); toast.show(tf("Opened: {0}", s.name)); }}><b>{s.name}</b><small>{fmtDay(s.date || "") || tx("no date")} · {s.pax} {tx("guests ·")} {s.lines.length} {tx(s.lines.length === 1 ? "dish" : "dishes")}</small></button><button class="dl" aria-label={tf("Delete {0}", s.name)} onclick={() => del(s.id, false)}><Icon name="trash" size={17} /></button></div>{/each}</div>
      {:else}<p class="note">{tx("Save an order to keep it here.")}</p>{/if}</section>
    <section class="sec"><div class="sec-h"><h2>{tx("Menus")}</h2><small class="muted">{menus.length}</small></div>
      {#if menus.length}<div class="sl">{#each menus as s (s.id)}<div class="card sv"><button class="op" onclick={() => { openSaved(s.id, true); router.go("#kitchen"); toast.show(tf("New order from menu: {0}", s.name)); }}><b>{s.name}</b><small>{s.lines.length} {tx(s.lines.length === 1 ? "dish" : "dishes")} · {s.pax} {tx("guests · reserve")} {s.reserve}%</small></button><button class="dl" aria-label={tf("Delete menu {0}", s.name)} onclick={() => del(s.id, true)}><Icon name="trash" size={17} /></button></div>{/each}</div>
      {:else}<Empty art="prep" title={tx("No menus yet")}>{tx("A menu is a set of dishes you use again and again. Build an order and tap “Save as menu”. Next time start a new order from it in one tap.")}</Empty>{/if}</section>
  {/if}
  <section class="sec lks">
    <a class="card hz press stl" class:keep={cloud.a.team || H.v.on} href="#station"><Icon name="timer" size={22} /><span><b>{tx("Station screen")}</b><small>{tx("For a tablet on the wall: today's tasks, big timers, cooling checks")}</small></span><Icon name="fwd" size={16} /></a>
    <a class="card hz press wkc" href="#week"><Icon name="week" size={22} /><span><b>{tx("My week")}</b><small>{tx("At home: cook once, eat for days. Any recipe fits.")}</small></span><Icon name="fwd" size={16} /></a>
  </section>
</div>
<style>
  /* the wall-tablet screen: on tablets, or on a phone when the team or the food safety logs are on */
  @media (max-width: 759px) { .stl:not(.keep) { display: none; } }
  @media (min-width: 980px) { .kcols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; } .kcols > .ticket { margin-top: 0; } }
    .hz { display: flex; align-items: center; gap: 12px; padding: 14px 16px; margin-bottom: 14px; color: var(--ink); max-width: 760px; }
  .lks { display: grid; gap: 12px; } .lks .hz { margin: 0; } @media (min-width: 980px) { .lks { grid-template-columns: 1fr 1fr; } }
  .hz span { flex: 1; display: grid; } .hz b { font: 600 15.5px var(--f-display); } .hz small { font-size: 12.5px; color: var(--muted); }
  .tabs2 { display: flex; gap: 2px; padding: 3px; border-radius: var(--r); background: var(--sunk); margin-bottom: 18px; width: max-content; max-width: 100%; }
  .tabs2 a { display: grid; align-items: center; min-height: 38px; padding: 6px 14px; border-radius: var(--r-c); color: var(--muted); font-size: 13.5px; font-weight: 500; line-height: 1.25; }
  .tabs2 a[aria-current="page"] { background: var(--raised); color: var(--ink); box-shadow: 0 1px 2px rgba(0,0,0,.08), 0 2px 8px rgba(0,0,0,.06); }
  .bal { margin-top: 12px; }
  .fl { max-width: 760px; padding: 2px 16px; } .fl > * { width: 100%; min-height: 62px; display: flex; align-items: center; gap: 14px; padding: 10px 0; border: 0; background: none; color: var(--ink); text-align: left; } .fl > * + * { box-shadow: inset 0 1px 0 var(--hair); } .fl span { flex: 1; min-width: 0; display: grid; } .fl b { font: 600 15.5px var(--f-display); } .fl small { font-size: 13px; line-height: 1.35; color: var(--muted); } .fl button:disabled { opacity: .5; } .fl [aria-expanded="true"] > :global(svg:last-child) { transform: rotate(90deg); }
  .sec-h .sug { margin: 0 0 0 auto; display: inline-flex; align-items: center; gap: 5px; min-height: 36px; padding: 0 12px; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 13px; font-weight: 500; }
  .bal ul { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 6px; }
  .bal li { display: flex; gap: 8px; align-items: flex-start; font-size: 14px; line-height: 1.35; color: var(--muted); }
  .bal li.warn { color: var(--ink); }
  .bal li :global(svg) { flex: none; margin-top: 2px; color: var(--ok, #2e7d4f); }
  .bal li.warn :global(svg) { color: var(--accent); }
  .steps { display: flex; gap: 6px; overflow-x: auto; margin: 0 0 16px; padding-bottom: 2px; scrollbar-width: none; }
  .steps button { flex: none; display: inline-flex; align-items: center; gap: 7px; height: 34px; padding: 0 12px 0 6px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 13.5px; font-weight: 500; }
  .steps i { font-style: normal; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: var(--raised); color: var(--accent); font: 600 12px var(--f-display); }
  [id^="k-"] { scroll-margin-top: 70px; }
  .plan { margin: 16px 0 0; }
  .ead { max-width: 480px; margin: 14px auto 0; text-align: left; }
  .ea { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-top: 12px; }
  .ev { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); align-items: start; }
  .tf { display: grid; gap: 5px; min-width: 0; }
  .tf span { font-size: 12px; color: var(--muted); }
  .tf input, .tf select { width: 100%; min-width: 0; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 11px 14px; font-size: 16px; outline: none; }
  .tf input:focus, .tf select:focus { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .lines { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr)); }
  .ln { padding: 16px; display: grid; gap: 14px; }
  .ln.shut { padding: 8px 8px 8px 16px; } .ln.shut .x:not(:hover) { background: transparent; }
  .lt { display: flex; align-items: center; gap: 10px; }
  .lt a { flex: 1; min-width: 0; display: grid; color: var(--ink); }
  .lt b { font: 600 15px var(--f-display); } .lt small { font-size: 12.5px; color: var(--muted); }
  .x { flex: none; width: 44px; height: 44px; border: 0; border-radius: var(--r-c); background: var(--sunk); display: grid; place-items: center; color: var(--muted); }
  .ticket { padding: 22px 20px 18px; position: relative; }
  .th { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; align-items: flex-start; margin-bottom: 6px; }
  .ta { display: flex; gap: 6px; }
  .ticket h3 { font-size: 13px; color: var(--accent); margin: 16px 0 4px; font-family: var(--f-body); }
  .ticket ul { list-style: none; margin: 0; padding: 0; }
  .ticket li button { width: 100%; display: flex; justify-content: space-between; gap: 12px; padding: 11px 0; border: 0; box-shadow: inset 0 -1px 0 var(--hair); background: transparent; text-align: left; font-size: 15px; }
  .ticket li span { display: grid; } .ticket li small { font-size: 12px; color: var(--muted); }
  .ticket li b { font: 600 15.5px var(--f-display); white-space: nowrap; } .ticket li i { font-style: normal; font-size: 12px; color: var(--muted); }
  .ticket li small.sb, .ticket li small.mr { color: var(--accent); font-weight: 600; }
  .ticket li.got button { color: var(--muted); text-decoration: line-through; }
  .al { margin-top: 12px; } .cost { margin-top: 10px; font-size: 14px; } .cost b { font: 600 18px var(--f-display); }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0 8px; }
  .sl { display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); }
  .sv { display: flex; align-items: center; }
  .sv .op { flex: 1; min-width: 0; display: grid; gap: 4px; text-align: left; padding: 16px 18px; border: 0; background: transparent; color: var(--ink); }
  .dl { flex: none; margin-right: 10px; min-width: 40px; height: 40px; padding: 0 10px; border: 0; border-radius: var(--r-c); background: transparent; color: var(--muted); display: grid; place-items: center; font-size: 13px; font-weight: 600; }
  .segw { margin: 12px 0 4px; }
  .sg { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-top: 16px; } .sg h3 { margin: 0; }
  .sga { display: flex; gap: 6px; }
  .mini { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 12px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 13px; font-weight: 500; }
  .si { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; box-shadow: inset 0 -1px 0 var(--hair); font-size: 15px; }
  .si span { display: grid; gap: 4px; min-width: 0; } .si select { max-width: 200px; border: 0; border-radius: var(--r-c); background: var(--sunk); padding: 5px 8px; font-size: 13px; color: var(--ink-2); }
  .si b { font: 600 15.5px var(--f-display); white-space: nowrap; } .si i { font-style: normal; font-size: 12px; color: var(--muted); }
  .nosup { display: grid; gap: 6px; justify-items: start; margin-top: 12px; padding: 14px 16px; border-radius: var(--r-m); background: var(--sunk); }
  .mx { margin-top: 12px; }
  .qa { margin-top: 12px; }
  .qr { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; margin-top: 12px; padding-top: 12px; box-shadow: inset 0 1px 0 var(--hair); }
  .qimg { background: #fff; padding: 6px; border-radius: var(--r); line-height: 0; } .qt { flex: 1 1 220px; display: grid; gap: 8px; } .qt b { font: 600 15.5px var(--f-display); }
  .mxw { overflow-x: auto; margin: 10px 0; }
  .mx table { border-collapse: collapse; font-size: 13px; min-width: 100%; }
  .mx th, .mx td { padding: 7px 6px; text-align: center; box-shadow: inset 0 -1px 0 var(--hair); }
  .mx th:first-child, .mx td:first-child { text-align: left; min-width: 160px; position: sticky; left: 0; background: var(--surface); }
  .mx th { font-size: 12px; color: var(--muted); font-weight: 600; } .mx td.y { color: var(--accent); }
  .sl b { font: 600 15px var(--f-display); } .sl small { font-size: 12.5px; color: var(--muted); }
</style>
