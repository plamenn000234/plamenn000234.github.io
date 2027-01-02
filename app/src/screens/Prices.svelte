<script lang="ts">
  import { t as tx, pn, rt } from "../core/i18n.svelte";
  // Product prices per kg, litre or piece. Used for food cost in recipes and orders.
  import Icon from "../ui/Icon.svelte";
  import Seg from "../ui/Seg.svelte";
  import Button from "../ui/Button.svelte";
  import { D, byId, leadOf, libName, namesOf } from "../core/catalog";
  import { prices, packs, cur, curSym, ord, priceNamed, packNamed, setNamed } from "../core/kitchen.svelte";
  import { toast } from "../core/ui.svelte";
  import { CURS } from "../core/constants";
  import { fold } from "../core/util";
  let { rid = "" }: { rid?: string } = $props();
  // svelte-ignore state_referenced_locally
  const r = rid ? byId.get(rid) : undefined;
  const modes = [...(r ? ["r"] : []), ...(ord.v.lines.length ? ["o"] : []), "all"];
  const labels: Record<string, string> = { r: "This recipe", o: "This order", all: "All products" };
  let mode = $state(modes[0]), q = $state("");
  const hay = D.products.map((p) => fold(namesOf(p[0]).flatMap((n) => [n, pn(n)]).join(" ") + " " + tx(D.sections[p[1]]) + " " + D.sections[p[1]]));
  const ids = $derived.by(() => {
    let a: number[];
    if (mode === "r" && r) a = [...new Set(r.lines.map((l) => l[0]))];
    else if (mode === "o") { const s = new Set<number>(); ord.v.lines.forEach((l) => byId.get(l.id)?.lines.forEach((y) => s.add(y[0]))); a = [...s]; }
    else a = D.products.map((_, i) => i);
    a = [...new Set(a.map(leadOf))]; const f = fold(q.trim()); return a.filter((i) => !f || hay[i].includes(f)).sort((x, y) => pn(D.products[x][0]).localeCompare(pn(D.products[y][0])));
  });
  // 60 rows open at once on a slow phone, the next ones come while the cook scrolls
  let shown = $state(60);
  const more = (el: HTMLElement) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) shown += 60; }, { rootMargin: "1200px" }); io.observe(el); return () => io.disconnect(); };
  const nSet = $derived(Object.keys(prices.v).length);
  function setPrice(name: string, v: string) {
    const n = parseFloat(v.replace(",", "."));
    setNamed(prices.v, name, isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null);
    prices.save();
  }
  function setPack(name: string, v: string) {
    const n = parseFloat(v.replace(",", "."));
    setNamed(packs.v, name, isFinite(n) && n > 0 ? Math.round(n * 1000) / 1000 : null);
    packs.save();
  }
  // Import: one product per line, "name; price; pack" (tab, ; or , between; pack optional), e.g. pasted from a supplier's price list.
  let imp = $state(false), txt = $state(""), miss = $state<string[]>([]);
  const byName = new Map(D.products.map((p) => [fold(p[0]).trim(), p[0]]));
  const num = (x: string | undefined) => { const n = parseFloat(String(x ?? "").replace(/[^\d.,-]/g, "").replace(",", ".")); return isFinite(n) && n > 0 ? n : 0; };
  function doImport() {
    let ok = 0; const no: string[] = [];
    for (const line of txt.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const c = line.includes("\t") ? line.split("\t") : line.includes(";") ? line.split(";") : line.split(/,(?=\s*[\d€$£])/);
      const name = byName.get(fold(c[0]).trim()) ?? libName(c[0]), pv = num(c[1]), pk = num(c[2]);
      if (!name || !pv) { if (c[0].trim()) no.push(c[0].trim()); continue; }
      setNamed(prices.v, name, Math.round(pv * 100) / 100); if (pk) setNamed(packs.v, name, pk); ok++;
    }
    prices.save(); packs.save(); miss = no;
    toast.show(ok + " " + tx("prices imported") + (no.length ? " · " + no.length + " " + tx("not found") : ""));
    if (!no.length) { txt = ""; imp = false; }
  }
</script>
<div class="page">
  <a class="back" href={r ? "#r-" + r.id : "#kitchen"}><Icon name="back" size={16} />{r ? rt(r) : tx("Kitchen")}</a>
  <div class="sub-h"><div><p class="eyebrow">{nSet} {tx(nSet === 1 ? "price set" : "prices set")}</p><h1>{tx("Product prices")}</h1></div>
    <label class="tf cur"><span>{tx("Currency")}</span><select bind:value={cur.v} onchange={() => cur.save()}>{#each CURS as c}<option value={c[0]}>{c[0]} ({c[1]})</option>{/each}</select></label></div>
  <p class="note">{tx("Price you pay per kg, litre or piece, without VAT. Saved on this device and used for food cost in recipes and orders. Changing the currency does not convert prices you already entered.")}</p>
  <p class="note">{tx("Pack: the size you buy (e.g. 2.5 kg, 1 l, 30 pcs). Order lists then round up to whole packs.")} <button class="lnk" onclick={() => (imp = !imp)}>{tx("Import a price list")}</button></p>
  {#if imp}<div class="card pad imp">
    <label class="tf"><span>{tx("One product per line: name; price; pack")}</span><textarea rows="6" bind:value={txt} placeholder={"Butter; 9.80; 2.5\nWhole milk 3.5 %; 1.20; 1\nEggs; 0.25; 30"}></textarea></label>
    <div class="ia"><Button kind="pri" small onclick={doImport} disabled={!txt.trim()}>{tx("Import")}</Button></div>
    {#if miss.length}<p class="note">{tx("Not found (use the product name as in the app):")} {miss.slice(0, 20).join(", ")}{miss.length > 20 ? "…" : ""}</p>{/if}
  </div>{/if}
  <div class="bar">{#if modes.length > 1}<Seg options={modes.map((m) => labels[m])} value={modes.indexOf(mode)} onchange={(i) => (mode = modes[i])} />{/if}
    <label class="srch"><Icon name="search" size={18} /><input type="search" bind:value={q} placeholder={tx("Search products, e.g. butter")} aria-label={tx("Search products")} autocomplete="off" /></label></div>
  <div class="group">
    {#each ids.slice(0, shown) as i (i)}{@const p = D.products[i]}{@const v = priceNamed(p[0])}
      <label class="pr"><span><b>{pn(p[0])}</b><small>{tx(D.sections[p[1]])}</small></span>
        <span class="in"><i>{curSym()}</i><input type="number" inputmode="decimal" step="any" min="0" placeholder="0.00" value={v ?? ""} onchange={(e) => setPrice(p[0], (e.target as HTMLInputElement).value)} aria-label={tx("Price per") + " " + tx(p[2]) + ": " + pn(p[0])} /><i>/ {tx(p[2])}</i>
          <input class="pk" type="number" inputmode="decimal" step="any" min="0" placeholder={tx("pack")} value={packNamed(p[0]) ?? ""} onchange={(e) => setPack(p[0], (e.target as HTMLInputElement).value)} aria-label={tx("Pack size in") + " " + tx(p[2]) + ": " + pn(p[0])} /></span></label>
    {:else}<p class="pr muted">{tx("No products match.")}</p>{/each}
  </div>
  {#if shown < Math.min(ids.length, 300)}<div {@attach more} aria-hidden="true" style="height:1px"></div>{/if}
  {#if ids.length > 300}<p class="note" style="margin-top:10px">{tx("Showing 300 of")} {ids.length}{tx(". Search to find more.")}</p>{/if}
</div>
<style>
  .cur { width: 200px; }
  .lnk { border: 0; background: none; padding: 0; color: var(--accent); font: inherit; text-decoration: underline; cursor: pointer; }
  .imp { margin: 10px 0 4px; } .imp textarea { width: 100%; font: 14px/1.4 var(--f-mono, monospace); border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 10px; color: var(--ink); }
  .ia { display: flex; justify-content: flex-end; margin-top: 8px; }

  .bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin: 16px 0 12px; }
  .srch { flex: 1 1 220px; min-width: 0; max-width: 100%; display: flex; align-items: center; gap: 8px; padding: 0 14px; border-radius: var(--r-c); background: var(--sunk); color: var(--muted); }
  .srch input { flex: 1; min-width: 0; border: 0; background: transparent; padding: 11px 0; font-size: 15px; outline: none; color: var(--ink); }
  .pr { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 16px; }
  .pr > span:first-child { display: grid; flex: 1; min-width: 0; } .in i:nth-of-type(2) { min-width: 30px; }
  /* a phone: the name has the whole line, the numbers stand under each other on the next */
  @media (max-width: 560px) { .pr { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; padding: 10px 0; } .pr > span:first-child { display: contents; } .pr b { grid-column: 1 / -1; } .pr small { align-self: center; } }
  .pr b { font-weight: 500; font-size: 15px; } .pr small { font-size: 12px; color: var(--muted); }
  .in { display: flex; align-items: center; gap: 6px; flex: none; } .in i { font-style: normal; font-size: 13px; color: var(--muted); }
  .in input.pk { width: 64px; padding: 9px 8px; font-size: 14px; appearance: textfield; }
  .in input.pk::-webkit-inner-spin-button { display: none; }
  .in input { width: 88px; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 9px 10px; font-size: 16px; text-align: right; outline: none; font-variant-numeric: tabular-nums; }
  .in input:focus { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
</style>
