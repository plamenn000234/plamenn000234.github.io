<script lang="ts">
  import { guessAlgs } from "../core/allergenWords";
  import { t as tx, tf, pn } from "../core/i18n.svelte";
  // Own recipe or semi-finished product, saved in bb-mine (same format as 2.x).
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Seg from "../ui/Seg.svelte";
  import Empty from "../ui/Empty.svelte";
  import { libName, D, MINE_SLUG, OTHER_SEC, mineList, mineSave, mineRemove, mineDraft, mineSync, byId, detail, type Mine } from "../core/catalog";
  import { setNote, noteOf } from "../core/notes.svelte";
  import { photoDel, photoGet, photoPut } from "../core/photos";
  import { folders, foldersOf, putIn } from "../core/folders.svelte";
  import { ALG } from "../core/constants";
  import { fold } from "../core/util";
  import { favs, recent, ord } from "../core/kitchen.svelte";
  import { toast } from "../core/ui.svelte";
  import { undoable } from "../core/undo";
  import { KEYS } from "../core/store.svelte";
  import { router } from "../core/router.svelte";
  let { id = "", semi = false }: { id?: string; semi?: boolean } = $props();
  // svelte-ignore state_referenced_locally
  const u = id ? mineList().find((x) => x.id === id) : undefined;
  // svelte-ignore state_referenced_locally
  const missing = !!id && !u;
  type Row = { n: string; q: string | number };
  // svelte-ignore state_referenced_locally
  const x = $state({
    name: u?.name || "", N: u?.N || 10, pg: u?.pg || "", kcal: u?.kcal || "", diet: Number(u?.diet) || 0, algs: [...(u?.algs || [])] as number[],
    semi: u ? !!u.semi : semi, y: u?.y || "", st: u?.st || "", steps: (u?.steps || []).join("\n"),
    ing: (u?.ing.length ? u.ing.map((i) => ({ n: pn(String(i[0])), q: i[1] })) : [{ n: "", q: "" }, { n: "", q: "" }, { n: "", q: "" }]) as Row[],
  });
  // "Make it mine": #new?from=<library recipe id> starts from a copy of that recipe.
  // svelte-ignore state_referenced_locally
  const src = !id ? byId.get(router.route.q.get("from") || "") : undefined;
  let fromName = $state(""), fromId = $state(""), copied = $state.raw(new Set<string>());
  if (src && !src.mine) detail(src).then((dd) => {
    if (!dd?.c?.length) return; const m = mineDraft(src, dd);
    Object.assign(x, { name: m.name, N: m.N, pg: m.pg || "", kcal: m.kcal || "", diet: m.diet || 0, algs: m.algs, st: m.st || "", steps: m.steps.join("\n"),
      ing: m.ing.length ? m.ing.map((i) => ({ n: pn(String(i[0])), q: i[1] })) : x.ing });
    fromName = src.t; fromId = src.id; copied = new Set(x.ing.map((i) => k(i.n))); // the allergens of a library card are checked: its own lines are not asked about
  }).catch(() => toast.show(tx("Could not load the recipe to copy")));
  const k = (s: string) => fold(s).replace(/\s+/g, " ").trim();
  const usedIn = u ? mineList().filter((v) => v.id !== u.id && v.ing.some((i) => k(String(i[0])) === k(u.name))).length : 0;
  const semis = mineList().filter((v) => v.semi && v.id !== id);
  const prods = [...new Set(D.products.filter((p) => p[5] !== "My product").map((p) => pn(p[0])))];
  const back = u ? "#r-" + u.id : src ? "#r-" + src.id : "#c-" + MINE_SLUG;

  function save() {
    const name = x.name.trim(); if (!name) { toast.show(tx("Add a dish name")); (document.getElementById("ed-name") as HTMLInputElement)?.focus(); return; }
    const nid = id || "u" + Date.now().toString(36);
    const num = (v: unknown) => { const q = parseFloat(String(v).replace(",", ".")); return isFinite(q) && q > 0 ? Math.round(q * 100) / 100 : ""; };
    const r: Mine = { id: nid, name, N: Math.max(1, Math.round(Number(x.N) || 1)), pg: Number(x.pg) || 0, kcal: Number(x.kcal) || 0, diet: x.diet, algs: [...x.algs].sort((a, b) => a - b),
      ing: x.ing.map((i) => [i.n.trim(), num(i.q)] as [string, number | string]).filter((i) => i[0]),
      steps: x.steps.split("\n").map((s) => s.trim()).filter(Boolean), st: x.st.trim() };
    const from = u?.from || fromId; if (from) r.from = from; if (u?.src) r.src = u.src;
    if (x.semi) { r.semi = true; const y = num(x.y); if (y) r.y = y as number; }
    if (r.semi && mineList().some((v) => v.id !== nid && v.semi && k(v.name) === k(name))) { toast.show(tx("Another semi-finished recipe has this name")); return; }
    mineSave(r); if (fromId && !id && noteOf(fromId) && !noteOf(nid)) setNote(nid, noteOf(fromId)); toast.show("Recipe saved", "nod"); router.go("#r-" + nid);
  }
  function del() {
    if (!u) return;
    const id = u.id, ph = "dish:" + id, img = photoGet(ph);
    undoable("Recipe deleted", [KEYS.mine, favs, folders, ord], () => {
    mineRemove(u.id); favs.set(favs.v.filter((i) => i !== u.id)); recent.set(recent.v.filter((i) => i !== u.id)); for (const f of foldersOf(u.id)) putIn(f.id, u.id);
      ord.v.lines = ord.v.lines.filter((l) => l.id !== u.id); ord.save();
    }, { cue: "eightysix", back: () => { mineSync(); img.then((x) => x && photoPut(ph, x)).catch(() => {}); } });
    img.then(() => photoDel(ph)).catch(() => {});
    router.go("#c-" + MINE_SLUG);
  }
  /** Allergens the ingredient names speak of and the cook has not ticked; a sub-recipe brings its own. */
  const untold = $derived([...new Set(x.ing.filter((i) => i.n.trim() && !copied.has(k(i.n))).flatMap((i) => semis.find((v) => k(v.name) === k(i.n))?.algs ?? guessAlgs([libName(i.n) ?? i.n])))].filter((a) => !x.algs.includes(a)).sort((a, b) => a - b));
  function toggleAlg(n: number) { x.algs = x.algs.includes(n) ? x.algs.filter((a) => a !== n) : [...x.algs, n]; }
</script>
<div class="page">
  <a class="back" href={back}><Icon name="back" size={16} />{u ? u.name : src ? src.t : tx("My recipes")}</a>
  {#if missing}
    <Empty art="search" title={tx("Recipe not found")}>{tx("It may have been deleted on this device.")}<div class="ea"><Button href="#c-{MINE_SLUG}">{tx("My recipes")}</Button></div></Empty>
  {:else}
    <div class="sub-h"><div><h1>{tx(u ? "Edit recipe" : fromName ? "Make it mine" : x.semi ? "New semi-finished" : "New recipe")}</h1></div></div>
    {#if !u && !fromName}<p class="note imp">{tx("Is the recipe on a web page or in Excel?")} <a href="#import">{tx("Import it")}</a></p>{/if}
    {#if fromName}<p class="note from">{tx("A copy of")} <a href="#r-{fromId}">{fromName}</a>{tx(". Change grams, steps and serving as you work. The library recipe stays as it is.")}</p>{/if}
    <p class="note">{tx("Saved on this device only. Your recipe works with scaling, orders, prep lists, labels, allergens and food cost.")}</p>

    <section class="card pad ed">
      <label class="tf"><span>{tx("Dish name")}</span><input id="ed-name" bind:value={x.name} placeholder={tx("e.g. Chicken liver pâté")} maxlength="120" /></label>
      <div class="tf"><span>{tx("Type")}</span><Seg options={["Dish", "Sub-recipe"]} value={x.semi ? 1 : 0} onchange={(i) => (x.semi = !!i)} /></div>
      {#if x.semi}
        <p class="note">{tx("A sauce, stock, dough or marinade you make in a batch. Type its name as an ingredient in another recipe and Toquebook counts its products, cost and allergens there.")}{usedIn ? " " + tf("Used in {0} of your recipes, so keep the name.", usedIn) : ""}</p>
        <label class="tf"><span>{tx("Batch yield, g or ml")}</span><input type="number" inputmode="decimal" min="0" step="any" bind:value={x.y} placeholder={tx("empty = sum of the ingredients")} /></label>
      {/if}
      <div class="g3">
        <label class="tf"><span>{tx("Portions in this batch")}</span><input type="number" inputmode="numeric" min="1" bind:value={x.N} /></label>
        <label class="tf"><span>{tx("Portion, g")}</span><input type="number" inputmode="numeric" min="0" bind:value={x.pg} placeholder={tx("optional")} /></label>
        <label class="tf"><span>{tx("kcal per portion")}</span><input type="number" inputmode="numeric" min="0" bind:value={x.kcal} placeholder={tx("optional")} /></label>
      </div>
    </section>

    <section class="card pad ed">
      <h2>{tx("Ingredients")}</h2><p class="note">{tx("For the whole batch, net, in g or ml.")}</p>
      <div class="ing">
        {#each x.ing as row, i}
          <div class="ir"><input class="n" list="prodlist" bind:value={row.n} placeholder={tx(i ? "Ingredient" : "e.g. Butter")} autocomplete="off" aria-label={tf("Ingredient {0}", i + 1)} /><input class="q" type="number" inputmode="decimal" step="any" min="0" bind:value={row.q} placeholder={tx("g / ml")} aria-label={tf("Amount {0}", i + 1)} />
            <button class="x" aria-label={tf("Remove ingredient {0}", i + 1)} onclick={() => x.ing.splice(i, 1)}><Icon name="close" size={16} /></button></div>
        {/each}
      </div>
      <div><Button small icon="plus" onclick={() => x.ing.push({ n: "", q: "" })}>{tx("Add ingredient")}</Button></div>
      <p class="note">{tx("Pick a name from the list to link it to the product catalogue and its prices. Your semi-finished recipes are in the list too. A new name goes to “")}{OTHER_SEC}{tx("” in the order list.")}</p>
      <datalist id="prodlist">{#each semis as v}<option value={v.name} label={tx("Sub-recipe")}></option>{/each}{#each prods as p}<option value={p}></option>{/each}</datalist>
    </section>

    <section class="card pad ed">
      <label class="tf"><span>{tx("Method, one step per line")}</span><textarea rows="6" bind:value={x.steps} placeholder={tx("Melt the butter.") + "\n" + tx("Add the onions and cook for 10 min.")}></textarea></label>
      <label class="tf"><span>{tx("Storage")}</span><input bind:value={x.st} placeholder={tx("e.g. 0–4 °C 3 days")} /></label>
      <div class="tf"><span>{tx("Diet")}</span><Seg options={["None", "Vegetarian", "Vegan"]} value={x.diet} onchange={(i) => (x.diet = i)} /></div>
      <div class="tf"><span>{tx("Allergens it contains")}</span>
        <div class="al">{#each Object.entries(ALG) as [n, a]}<button class="chip" class:on={x.algs.includes(+n)} aria-pressed={x.algs.includes(+n)} onclick={() => toggleAlg(+n)}><i>{n}</i>{tx(a)}</button>{/each}</div>
        {#if untold.length}<div class="miss"><p>{tx("By the ingredient names also:")} <b>{untold.map((a) => tx((ALG as Record<number, string>)[a])).join(", ")}</b></p><Button small icon="plus" onclick={() => (x.algs = [...x.algs, ...untold])}>{tx(untold.length > 1 ? "Tick them" : "Tick it")}</Button></div>{/if}</div>
    </section>

    <div class="acts end">
      <Button kind="pri" icon="check" onclick={save}>{tx("Save recipe")}</Button>
      <Button href={back}>{tx("Cancel")}</Button>
      {#if u}<button class="delb" onclick={del}><Icon name="trash" size={17} />{tx("Delete")}</button>{/if}
    </div>
  {/if}
</div>
<style>
  .ea { display: flex; justify-content: center; margin-top: 12px; }
  .ed { display: grid; gap: 16px; margin-top: 14px; }
  .ed h2 { font-size: 19px; } .ed > .note { margin-top: -10px; }
  .ing { display: grid; gap: 8px; }
  .ir { display: grid; grid-template-columns: minmax(0, 1fr) 96px 36px; gap: 8px; align-items: center; }
  .ir input { min-width: 0; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 11px 12px; font-size: 16px; outline: none; }
  .ir input:focus { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .ir .q { text-align: right; font-variant-numeric: tabular-nums; }
  .x { width: 44px; height: 44px; border: 0; border-radius: var(--r-c); background: transparent; color: var(--muted); display: grid; place-items: center; }
  .miss { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; margin-top: 10px; } .miss p { font-size: 14.5px; }
  .al { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 7px 12px; border: 0; border-radius: var(--r-c); background: transparent; box-shadow: inset 0 0 0 1px var(--line); color: var(--ink); font-size: 13.5px; }
  .chip i { font-style: normal; font-size: 12px; color: var(--muted); }
  .chip.on { background: var(--ink); color: var(--bg); box-shadow: none; } .chip.on i { color: inherit; opacity: .7; }
  .end { margin: 18px 0 8px; align-items: center; }
  .delb { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; padding: 10px 14px; border: 0; border-radius: var(--r-c); background: transparent; color: var(--warn); font-size: 14px; font-weight: 500; }
  .imp { margin: -4px 0 12px; } .imp a { text-decoration: underline; text-underline-offset: 2px; }
</style>
