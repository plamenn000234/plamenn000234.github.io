<script lang="ts">
  import { t as tx, rt } from "../core/i18n.svelte";
  import { untrack } from "svelte";
  // The kitchen's card book (global plan item 11): one PDF with a cover (title, kitchen, logo), contents and one card per page.
  // Sources: favourites, my recipes, the current order's dishes, or a collection (#book-fav, #book-mine, #book-order, #book-c-<slug>).
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import { R, D, byId, inColl, subOf, mineFolder, type Recipe } from "../core/catalog";
  import { folders } from "../core/folders.svelte";
  import { favs, ord } from "../core/kitchen.svelte";
  import { makePdf, fileBase } from "../core/files";
  import { router } from "../core/router.svelte";
  import { toast } from "../core/ui.svelte";
  let { src: src0 }: { src: string } = $props();
  const src = untrack(() => src0); // the screen is re-created for each book source ({#key} in App)
  const MAX = 300, KEY = "cs-book";
  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } })();
  const fi = src.startsWith("c-") ? D.folders.findIndex((f) => f[1] === src.slice(2)) : -1;
  const own = src.startsWith("f-") ? folders.v.find((f) => f.id === src.slice(2)) : undefined;
  const sub = untrack(() => router.route.q.get("s") || "");
  const list: Recipe[] = (own ? own.ids.map((id) => byId.get(id)) : src === "fav" ? favs.v.map((id) => byId.get(id)) : src === "mine" ? R.filter((r) => r.f === mineFolder()) : src === "order" ? ord.v.lines.map((l) => byId.get(l.id)) : fi >= 0 ? R.filter((r) => inColl(r, fi) && (!sub || (r.f === fi && subOf(r) === sub))) : []).filter(Boolean) as Recipe[];
  const srcName = own ? own.n : src === "fav" ? tx("Favourites") : src === "mine" ? tx("My recipes") : src === "order" ? ord.v.name || tx("Event menu") : fi >= 0 ? tx(D.folders[fi][0]) + (sub ? ": " + tx(sub) : "") : "";
  let title = $state(srcName), kitchen = $state<string>(saved.kitchen || ""), logo = $state<string>(saved.logo || ""), scaled = $state(src === "order"), n = $state<number>(src === "order" ? ord.v.pax || 10 : 10), busy = $state(0);
  let skip = $state<Set<string>>(new Set());
  const chosen = $derived(list.filter((r) => !skip.has(r.id)).slice(0, MAX));
  function keep() { try { localStorage.setItem(KEY, JSON.stringify({ kitchen, logo })); } catch { toast.show(tx("The logo is too big to keep. Try a smaller image")); } }
  function pickLogo(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => { const s = Math.min(1, 480 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); logo = c.toDataURL("image/jpeg", 0.88); URL.revokeObjectURL(url); keep(); };
    img.onerror = () => toast.show(tx("This file is not an image"));
    img.src = url;
  }
  async function make() {
    if (!chosen.length) { toast.show(tx("Nothing to put in the book")); return; } keep();
    const { bookPdf } = await import("../core/pdfs");
    busy = 1; await makePdf("Card_Book_" + fileBase(title || srcName || "Toquebook") + ".pdf", () => bookPdf(chosen, { title: title.trim() || srcName, kitchen: kitchen.trim(), logo, n: scaled ? Math.max(1, +n || 1) : null }, (i) => (busy = i + 1))); busy = 0;
  }
  function toggle(id: string) { const s = new Set(skip); s.has(id) ? s.delete(id) : s.add(id); skip = s; }
</script>
<div class="page">
  <a class="back" href={src === "order" ? "#kitchen" : own ? "#folder-" + own.id : src === "fav" ? "#recipes-fav" : fi >= 0 ? "#c-" + D.folders[fi][1] : "#recipes"}><Icon name="back" size={16} />{tx("Back")}</a>
  <div class="head"><h1>{tx("Card book")}</h1></div>
  {#if !list.length}<Empty art="orders" title={tx("No tech cards here yet")}>{tx("Add favourites, your own recipes or dishes to an order, then make the book.")}</Empty>
  {:else}
    <p class="lead">{tx("One PDF for the pass or the office: a cover with your logo, contents with page numbers and one tech card per page.")}</p>
    <div class="cols">
      <section class="card pad st">
        <label class="tf"><span>{tx("Title")}</span><input bind:value={title} maxlength="80" /></label>
        <label class="tf"><span>{tx("Kitchen or restaurant")}</span><input bind:value={kitchen} maxlength="80" placeholder={tx("Shown on the cover and every page")} onchange={keep} /></label>
        <div class="lg"><span class="lbl">{tx("Logo")}</span>
          {#if logo}<img src={logo} alt={tx("Logo")} /><Button small icon="close" onclick={() => { logo = ""; keep(); }}>{tx("Remove")}</Button>{/if}
          <label class="up"><Icon name="plus" size={16} />{logo ? tx("Change") : tx("Add a logo")}<input type="file" accept="image/*" aria-label={tx("Logo image")} onchange={pickLogo} /></label></div>
        <label class="sw"><input type="checkbox" bind:checked={scaled} /><span><b>{tx("Scale every card")}</b><small>{tx("Off: each card for the portions it is written for.")}</small></span></label>
        {#if scaled}<label class="tf"><span>{tx("Portions per card")}</span><input type="number" inputmode="numeric" min="1" bind:value={n} /></label>{/if}
        <Button kind="pri" icon="pdf" disabled={!!busy} onclick={make}>{busy ? tx("Making") + " " + Math.min(busy, chosen.length) + " / " + chosen.length + "…" : tx("Make the book") + " · " + chosen.length}</Button>
        {#if list.length > MAX}<p class="note">{tx("Up to")} {MAX} {tx("cards in one book. Untick some or make a second book.")}</p>{/if}
      </section>
      <section class="card pad st">
        <h2>{srcName} · {chosen.length}/{list.length}</h2>
        <ul class="ml">{#each list as r (r.id)}<li><label><input type="checkbox" checked={!skip.has(r.id)} onchange={() => toggle(r.id)} /><span>{rt(r)}</span></label></li>{/each}</ul>
      </section>
    </div>
  {/if}
</div>
<style>
  .head { margin: 14px 0 10px; display: grid; gap: 6px; }
  .lead { max-width: 760px; color: var(--ink-2); margin: 0 0 6px; }
  .cols { display: grid; gap: 14px; } @media (min-width: 900px) { .cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; } }
  .st { display: grid; gap: 12px; } .st h2 { font-size: 18px; }
  .lg { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; } .lbl { font-size: 13px; color: var(--muted); width: 100%; }
  .lg img { max-height: 56px; max-width: 160px; border-radius: var(--r-c); background: #fff; box-shadow: var(--sh-1); }
  .up { position: relative; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 14px; border-radius: var(--r-c); background: var(--surface); box-shadow: inset 0 0 0 1px var(--line); font-size: 13.5px; font-weight: 600; } .up input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .sw { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; cursor: pointer; } .sw input { width: 22px; height: 22px; margin-top: 2px; accent-color: var(--accent); flex: none; }
  .sw span { display: grid; gap: 2px; } .sw b { font-weight: 600; font-size: 15px; } .sw small { font-size: 13px; color: var(--muted); }
  .ml { list-style: none; margin: 0; padding: 0; max-height: 520px; overflow: auto; }
  .ml label { display: flex; align-items: center; gap: 12px; padding: 9px 0; box-shadow: inset 0 -1px 0 var(--hair); cursor: pointer; font-size: 14.5px; }
  .ml input { width: 20px; height: 20px; accent-color: var(--accent); flex: none; }
</style>
