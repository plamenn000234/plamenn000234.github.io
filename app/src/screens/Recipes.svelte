<script lang="ts">
  import { onDestroy } from "svelte";
  import { finds } from "../core/finds.svelte";
  import { t as tx, lang, nf, tf, pn, titles } from "../core/i18n.svelte";
  import { enToEs, looseNote } from "../core/plainSearch";
  import RecipeRow from "../ui/RecipeRow.svelte";
  import HomeHits from "../ui/HomeHits.svelte";
  import { who } from "../core/who.svelte";
  import { home } from "../core/weekState.svelte";
  import Seg from "../ui/Seg.svelte";
  import Icon from "../ui/Icon.svelte";
  import Dish from "../ui/Dish.svelte";
  import Empty from "../ui/Empty.svelte";
  import Button from "../ui/Button.svelte";
  import { R, D, filtered, search, byProducts, findProducts, pickSet, pickName, completeWord, folderCount, folderStyle, dishImg, courseCount, subsOf, subOf, mineFolder, libCollections, mineBackup, mineRestore } from "../core/catalog";
  import { saveFile, today } from "../core/files";
  import { undoable } from "../core/undo";
  import { toast } from "../core/ui.svelte";
  import { GROUPS, ALG, COURSES, MAINS, CUISINES, REPORT_TO } from "../core/constants";
  import { track } from "../core/cloud.svelte";
  import { dropFolder, folders, nameFolder } from "../core/folders.svelte";
  import FolderSheet from "../ui/FolderSheet.svelte";
  import { favs } from "../core/kitchen.svelte";
  import { router } from "../core/router.svelte";
  import { Typed } from "../core/typed.svelte";
  import { saveOffline } from "../core/offline";
  import { pantry, avoid } from "../core/have.svelte";
  import { activeSeasons, seasonIds } from "../core/seasons";
  import { latestDrop, type Drop } from "../core/drops";
  const seas = activeSeasons(), lead = new Set(seas.flatMap(seasonIds));
  // the search, the filters and the opened rows are still here after Back from a recipe
  const kept = router.keep;
  const find = new Typed(kept.q ?? router.route.q.get("q") ?? "");
  const q = $derived(find.q);
  const askHref = (s: string) => "mailto:" + REPORT_TO + "?subject=" + encodeURIComponent("Toquebook: missing dish: " + s.slice(0, 60))
    + "&body=" + encodeURIComponent("I searched for: " + s + "\n\nThe dish I need (name, cuisine, portions):\n");
  let diet = $state(kept.diet ?? 0), sort = $state(kept.sort ?? 0), free = $state(new Set<number>(kept.free ?? [])), low = $state(kept.low ?? false), esPick = $state(kept.esOnly ?? false), showF = $state(kept.showF ?? false), shown = $state(kept.shown ?? 40);
  // the cards with a Spanish text, offered only when the app speaks Spanish
  const esIds = $derived(lang.v === "es" && titles.v ? new Set(Object.keys(titles.v)) : null), esOnly = $derived(esPick && !!esIds);
  const arg = $derived(router.route.arg);
  const onlyFav = $derived(arg === "fav");
  // one of the cook's own folders (#folder-…)
  const own = $derived(arg.startsWith("f:") ? folders.v.find((f) => f.id === arg.slice(2)) : undefined), inOwn = $derived(arg.startsWith("f:"));
  let making = $state(false), naming = $state<string | null>(null);
  const saveName = () => { if (own && naming !== null) nameFolder(own.id, naming); naming = null; };
  function drop0() { if (!own) return; const id = own.id; undoable("Folder deleted, the recipes stay in the library", [folders], () => dropFolder(id)); location.replace("#recipes-fav"); }
  const haveMode = $derived(arg === "have");
  const useText = (h: { hit: number; miss: number }) => `${tx("Uses")} ${h.hit} ${tx("of")} ${pantry.v.length}` + (h.miss ? ` · ${h.miss} ${tx("more to get")}` : " · " + tx("nothing else to buy"));
  const onlyNew = $derived(arg === "new");
  let drop = $state<Drop | null>(); // undefined while it loads: its line is kept free
  latestDrop().then((d) => (drop = d));
  const newIds = $derived(drop ? new Set(drop.ids) : new Set<string>());
  let pq = $state("");
  const es = $derived(lang.v === "es"), cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  /** "chicken" is Any chicken, in Spanish Pollo */
  const label = (k: number | string) => (typeof k === "string" && es ? cap(enToEs(k)) : pn(pickName(k)));
  const word = $derived(completeWord(pq, es));
  const wordN = $derived(word.length >= 3 && !pantry.v.includes(word) ? pickSet(word, true).size : 0);
  const sugg = $derived(findProducts(pq, 8, es).filter((i) => !pantry.v.includes(i)));
  // "Without": products the cook does not want (no mushrooms, no pork…).
  let aq = $state("");
  const aword = $derived(completeWord(aq, es));
  const awordN = $derived(aword.length >= 3 && !avoid.v.includes(aword) ? pickSet(aword).size : 0);
  const asugg = $derived(findProducts(aq, 6, es).filter((i) => !avoid.v.includes(i)));
  const notSet = $derived.by(() => { const n = new Set<number>(); for (const k of avoid.v) pickSet(k).forEach((i) => n.add(i)); return n; });
  function avoidPick(i: number | string) { avoid.add(i); aq = ""; }
  function pick(i: number | string) { pantry.add(i); pq = ""; (document.getElementById("pq") as HTMLInputElement)?.focus(); }
  const haves = $derived.by(() => { void rev; return haveMode ? byProducts(pantry.v, filtered({ q: "", coll: -1, diet: [0, 1, 2][diet], free, low, sort: "az", only: esOnly ? esIds : null, not: notSet })) : []; });
  const coll = $derived(arg.startsWith("c:") ? D.folders.findIndex((f) => f[1] === arg.slice(2)) : -1);
  // "What dish" pages (#d-soups …): chips for what it is made of and the cuisine
  const course = $derived(arg.startsWith("d:") ? COURSES.findIndex((c) => c[1] === arg.slice(2)) : -1);
  let main = $state(kept.main ?? -1), cui = $state(kept.cui ?? -2);
  const inCourse = $derived(course >= 0 ? R.filter((r) => r.tg[0] === course) : []);
  const mainN = $derived(MAINS.map((_, i) => inCourse.filter((r) => r.tg[1] === i && (cui < -1 || r.tg[2] === cui)).length));
  const cuiN = $derived([...CUISINES.map((_, i) => inCourse.filter((r) => r.tg[2] === i && (main < 0 || r.tg[1] === main)).length), inCourse.filter((r) => r.tg[2] === -1 && (main < 0 || r.tg[1] === main)).length]);
  // inside a collection: its subsections as chips ("Soups" of French); the choice belongs to that collection only
  const subs = $derived.by(() => { void rev; const l = coll >= 0 && coll !== mineFolder() ? subsOf(coll) : []; return l.length > 1 ? l : []; });
  let subAt = $state<string>(kept.sub ?? "");
  const sub = $derived(subs.find(([n]) => coll + ":" + n === subAt)?.[0] ?? "");
  /** in a collection the row says the subsection: the name of the collection is the title above */
  onDestroy(() => { if (q.trim() && res.list.length) finds.add(q); });
  const place = (r: (typeof R)[number]) => (coll < 0 || r.f !== coll || !r.sub ? undefined : sub ? "" : subOf(r));
  const tiles = COURSES.map((c, i) => [i, courseCount(i)] as [number, number]).filter((x) => x[1] > 0);
  const browsing = $derived(!!q.trim() || coll >= 0 || course >= 0 || onlyFav || inOwn || onlyNew || diet > 0 || free.size > 0 || low || esOnly || avoid.v.length > 0);
  let rev = $state(0);
  function restore(e: Event) {
    const inp = e.target as HTMLInputElement, f = inp.files?.[0]; if (!f) return;
    f.text().then((t) => { const n = mineRestore(t); toast.show(n < 0 ? "This file is not a Toquebook backup" : n + " " + tx("recipes restored")); rev++; inp.value = ""; });
  }
  const res = $derived.by(() => { void rev; return search({ q, coll, diet: [0, 1, 2][diet], free, low, sort: (["rel", "az", "kcal"] as const)[sort], only: inOwn ? new Set(own?.ids) : onlyFav ? new Set(favs.v) : onlyNew ? newIds : esOnly ? esIds : null, not: notSet, course, main, cui, sub, home: who.home, lead: onlyFav || inOwn || coll === mineFolder() ? null : lead }); });
  const list = $derived(res.list);
  let first = true;
  $effect(() => { q; coll; course; main; cui; sub; onlyFav; own; onlyNew; diet; sort; free; low; esOnly; pantry.v; avoid.v; if (first) first = false; else shown = 40; });
  $effect(() => { Object.assign(kept, { q: find.text, diet, sort, free: [...free], low, esOnly: esPick, showF, main, cui, sub: subAt, shown }); });
  const nFilters = $derived((diet ? 1 : 0) + free.size + (low ? 1 : 0) + (esOnly ? 1 : 0) + avoid.v.length);
  function toggleAlg(a: number) { const s = new Set(free); s.has(a) ? s.delete(a) : s.add(a); free = s; }
  // "Courses" collections repeat the dish types at the top of the screen: their cards stay, found by dish type and search
  // at home the plain dishes stand above the cards: wait for them, so the list does not jump down under the finger
  if (who.home) home.load().catch(() => {});
  const hold = $derived(who.home && !!q.trim() && !onlyFav && coll < 0 && !home.ready);
  const groups = GROUPS.filter(([g]) => g !== "Courses").map(([g, names]) => [g, names.map((n) => D.folders.findIndex((f) => f[0] === n)).filter((i) => i >= 0)] as [string, number[]]);
</script>
{#snippet head(name: string, pic: string)}<div class="hp"><h1>{name}</h1><Dish kind={pic} size={96} /></div>{/snippet}
<div class="page">
  <div class="mast">
    {#if coll >= 0}<a class="bk" href="#recipes"><Icon name="back" size={16} />{tx("All recipes")}</a>{@render head(tx(D.folders[coll][0]), folderStyle(coll)[1])}
    {:else if course >= 0}<a class="bk" href="#recipes"><Icon name="back" size={16} />{tx("All recipes")}</a>{@render head(tx(COURSES[course][0]), COURSES[course][2])}
    {:else if onlyFav}<a class="bk" href="#recipes"><Icon name="back" size={16} />{tx("All recipes")}</a><h1>{tx("Favourites")}</h1>
    {:else if inOwn}<a class="bk" href="#recipes-fav"><Icon name="back" size={16} />{tx("Favourites")}</a><h1>{own?.n || tx("Folder")}</h1>
    {:else if haveMode}<a class="bk" href="#recipes"><Icon name="back" size={16} />{tx("All recipes")}</a><h1>{tx("What can I cook?")}</h1>
    {:else}<h1>{tx("Recipes")}</h1>{/if}
    {#if !haveMode}<div class="sbar">
    <label class="sq"><Icon name="search" size={18} /><input type="search" bind:value={find.text} oninput={find.type} onchange={find.now} placeholder={tx("Dish or product")} autocomplete="off" aria-label={tx("Search recipes")} />{#if find.text}<button class="qx" aria-label={tx("Clear")} onclick={find.clear}><Icon name="close" size={16} /></button>{/if}</label>
    <Button small icon="filter" pressed={showF} onclick={() => (showF = !showF)}>{tx("Filters")}{nFilters ? " · " + nFilters : ""}</Button>
  </div>{/if}
  </div>
  {#if haveMode}
    <p class="note loose">{tx("Add the products you have. Recipes that use the most of them come first. Salt, sugar, pepper and oil are taken as in stock.")}</p>
    <div class="sbar"><div class="pk"><label class="sq"><Icon name="plus" size={18} /><input id="pq" type="search" bind:value={pq} placeholder={tx("Add a product")} autocomplete="off" aria-label={tx("Add a product you have")} onkeydown={(e) => { if (e.key === "Enter") { if (wordN > 1) pick(word); else if (sugg.length) pick(sugg[0]); } }} /></label>
      {#if wordN > 1 || sugg.length}<ul class="sg" role="listbox">{#if wordN > 1}<li><button class="any" role="option" aria-selected="false" onclick={() => pick(word)}>{label(word)}<small>{wordN} {tx("products")}</small></button></li>{/if}{#each sugg as i}<li><button role="option" aria-selected="false" onclick={() => pick(i)}>{pn(D.products[i][0])}</button></li>{/each}</ul>{/if}</div>
      <Button small icon="filter" pressed={showF} onclick={() => (showF = !showF)}>{tx("Filters")}{nFilters ? " · " + nFilters : ""}</Button></div>
    {#if pantry.v.length}<div class="have">{#each pantry.v as i}<button class="hc" onclick={() => pantry.del(i)} aria-label="{tx("Remove")} {label(i)}">{label(i)}<Icon name="close" size={14} /></button>{/each}<button class="clr" onclick={() => pantry.set([])}>{tx("Clear")}</button></div>{/if}
  {:else}
  {#if drop && (coll < 0 && course < 0 && !onlyFav && !inOwn && !q.trim() || onlyNew)}<a class="drop" class:on={onlyNew} href={onlyNew ? "#recipes" : "#recipes-new"}><b>{tx("New this month")}</b><span>{drop.ids.length} {tx(who.home ? "new recipes" : "new tech cards")}</span><Icon name={onlyNew ? "close" : "fwd"} size={14} /></a>
  {:else if drop === undefined && coll < 0 && course < 0 && !onlyFav && !inOwn && !q.trim()}<div class="drop" aria-hidden="true" style:visibility="hidden">&nbsp;</div>{/if}
  {#if coll < 0 && course < 0 && !onlyFav && !inOwn && !q.trim()}<div class="chips">
    {#each seas as s (s.id)}<a class="chip sea" href="#season-{s.id}"><Icon name="star" size={14} />{tx(s.name)}</a>{/each}
    <a class="chip" class:on={onlyFav} href={onlyFav ? "#recipes" : "#recipes-fav"}><Icon name="star" size={14} />{tx("Favourites")} {favs.v.length || ""}</a>
    {#if esIds}<button class="chip" class:on={esOnly} aria-pressed={esOnly} onclick={() => (esPick = !esPick)}>{tx("In Spanish")} {nf(esIds.size)}</button>{/if}
    <a class="chip" class:on={coll === mineFolder()} href={coll === mineFolder() ? "#recipes" : "#c-" + D.folders[mineFolder()][1]}>{tx("My recipes")} {folderCount[mineFolder()] || ""}</a>
    <a class="chip" href="#recipes-have"><Icon name="kitchen" size={14} />{tx("What can I cook?")}</a>
    <a class="chip" href="#new"><Icon name="plus" size={14} />{tx("New recipe")}</a>
  </div>{/if}
  {/if}
  {#if (onlyFav || inOwn) && !q.trim()}
    <div class="tags" aria-label={tx("Folders")}>
      <a class="chip" class:on={onlyFav} href="#recipes-fav"><Icon name="star" size={14} />{tx("Favourites")} <small>{favs.v.length}</small></a>
      {#each folders.v as f (f.id)}<a class="chip" class:on={own?.id === f.id} href="#folder-{f.id}">{f.n} <small>{f.ids.length}</small></a>{/each}
      <button class="chip" onclick={() => (making = true)}><Icon name="plus" size={14} />{tx("New folder")}</button>
    </div>
    {#if own}<div class="acts mine" style="margin-top:12px">{#if naming !== null}<form class="rn" onsubmit={(e) => { e.preventDefault(); saveName(); }}><input aria-label={tx("Name")} bind:value={naming} maxlength="40" /><Button small kind="pri" icon="check">{tx("Save")}</Button></form>{:else}<Button small icon="edit" onclick={() => (naming = own.n)}>{tx("Rename")}</Button><Button small icon="trash" onclick={drop0}>{tx("Delete folder")}</Button>{/if}</div>{/if}
  {/if}
  {#if making}<FolderSheet onclose={() => (making = false)} />{/if}
  {#if course >= 0}
    <div class="tags" aria-label={tx("Made of")}>
      <button class="chip" class:on={main < 0} onclick={() => (main = -1)}>{tx("Any")}</button>
      {#each MAINS as m, i}{#if mainN[i]}<button class="chip" class:on={main === i} onclick={() => (main = main === i ? -1 : i)}>{tx(m)} <small>{mainN[i]}</small></button>{/if}{/each}
    </div>
    <div class="tags" aria-label={tx("Cuisine")}>
      <button class="chip" class:on={cui < -1} onclick={() => (cui = -2)}>{tx("All cuisines")}</button>
      {#each CUISINES as k, i}{#if cuiN[i]}<button class="chip" class:on={cui === i} onclick={() => (cui = cui === i ? -2 : i)}>{tx(k)} <small>{cuiN[i]}</small></button>{/if}{/each}
      {#if cuiN[CUISINES.length]}<button class="chip" class:on={cui === -1} onclick={() => (cui = cui === -1 ? -2 : -1)}>{tx("International")} <small>{cuiN[CUISINES.length]}</small></button>{/if}
    </div>
  {/if}
  {#if subs.length}
    <div class="tags" aria-label={tx("Sections")}>
      <button class="chip" class:on={!sub} aria-pressed={!sub} onclick={() => (subAt = "")}>{tx("All")}</button>
      {#each subs as [n, c] (n)}<button class="chip" class:on={sub === n} aria-pressed={sub === n} onclick={() => (subAt = sub === n ? "" : coll + ":" + n)}>{tx(n)} <small>{c}</small></button>{/each}
    </div>
  {/if}
  {#if coll === mineFolder()}
    <div class="acts mine"><Button small icon="share" onclick={() => saveFile("Toquebook_My_Recipes_" + today() + ".json", mineBackup())}>{tx("Back up my recipes")}</Button>
      <Button small icon="plus" href="#import">{tx("Import recipes")}</Button>
      <label class="btnf"><Icon name="plus" size={16} />{tx("Restore from a file")}<input type="file" accept=".json,application/json" onchange={restore} hidden /></label></div>
    <p class="note">{tx("Your recipes live on this device. Back them up to a file to move them to a new phone.")}</p>
  {/if}
  {#if avoid.v.length}<div class="have av">{#each avoid.v as i}<button class="hc" onclick={() => avoid.del(i)} aria-label={tf("Allow {0} again", label(i))}>{tx("Without")} {label(i).replace(/^Any /, "")}<Icon name="close" size={14} /></button>{/each}</div>{/if}
  {#if showF}
    <div class="filters card pad">
      <div><p class="eyebrow">{tx("Diet")}</p><Seg options={["Any", "Vegetarian", "Vegan"]} bind:value={diet} /></div>
      <div><p class="eyebrow">{tx("Free from")}</p><div class="algs">{#each Object.entries(ALG) as [a, n]}<button aria-pressed={free.has(+a)} onclick={() => toggleAlg(+a)}>{tx(n)}</button>{/each}</div></div>
      <div><p class="eyebrow">{tx("Without")}</p>
        <div class="pk"><label class="sq sm"><Icon name="minus" size={16} /><input type="search" bind:value={aq} placeholder={tx("e.g. mushroom, pork, garlic")} autocomplete="off" aria-label={tx("Recipes without this product")} onkeydown={(e) => { if (e.key === "Enter") { if (awordN > 1) avoidPick(aword); else if (asugg.length) avoidPick(asugg[0]); } }} /></label>
          {#if awordN > 1 || asugg.length}<ul class="sg" role="listbox">{#if awordN > 1}<li><button class="any" role="option" aria-selected="false" onclick={() => avoidPick(aword)}>{label(aword)}<small>{awordN} {tx("products")}</small></button></li>{/if}{#each asugg as i}<li><button role="option" aria-selected="false" onclick={() => avoidPick(i)}>{pn(D.products[i][0])}</button></li>{/each}</ul>{/if}</div></div>
      <div class="fr"><label class="ck"><input type="checkbox" bind:checked={low} /> {tx("Up to 400 kcal")}</label>{#if esIds}<label class="ck"><input type="checkbox" bind:checked={esPick} /> {tx("Only cards in Spanish")}</label>{/if}<span><span class="eyebrow">{tx("Sort")}</span> <Seg options={[q.trim() ? "Best match" : "Best known", "A–Z", "Lightest"]} bind:value={sort} /></span></div>
    </div>
  {/if}
  {#if haveMode}
    {#if !pantry.v.length}<Empty art="fridge" title={tx("Start with what is in the fridge")}>{tx("Add two or three products, for example chicken, cream and mushrooms.")}</Empty>
    {:else}
      {#if who.home}<HomeHits picks={pantry.v} note={useText} />{/if}
      <p class="count note">{nf(haves.length)} {tx(haves.length === 1 ? "recipe" : "recipes")} {tx("use your products")}</p>
      {#if haves.length}
        <div class="list group">{#each haves.slice(0, shown) as h (h.r.id)}<RecipeRow dense r={h.r} hint={useText(h)} />{/each}</div>
        {#if haves.length > shown}<div class="more"><Button onclick={() => (shown += 60)}>{tx("Show more (")}{haves.length - shown})</Button></div>{/if}
      {:else}<Empty art="search" title={tx("No recipe uses these")}>{tx("Try fewer filters or another product.")}</Empty>{/if}
    {/if}
  {:else if browsing && hold}<div class="skel" aria-hidden="true"></div>
  {:else if browsing}
    {#if who.home && q.trim() && !onlyFav && coll < 0}<HomeHits {q} alt={res.q} />{/if}
    {#if res.q !== null && list.length}<p class="note loose">{#if res.q}{tx(looseNote(q))} “{res.q}”.{:else}{tx("These dinners can be cooked ahead and keep for days.")}{/if}</p>{/if}
    {#if list.length}<p class="count note">{nf(list.length)} {tx(list.length === 1 ? "recipe" : "recipes")}{#if list.length && (onlyFav || own || coll >= 0) && !q.trim()}{" · "}<a class="bk" href={"#book-" + (own ? "f-" + own.id : onlyFav ? "fav" : coll === mineFolder() ? "mine" : "c-" + D.folders[coll][1] + (sub ? "?s=" + encodeURIComponent(sub) : ""))}>{tx("Card book PDF")}</a>{/if}</p>{/if}
    {#if list.length}
      <div class="list group">{#each list.slice(0, shown) as r (r.id)}<RecipeRow dense {r} place={place(r)} p={res.n} />{/each}</div>
      {#if list.length > shown}<div class="more"><Button onclick={() => (shown += 60)}>{tx("Show more (")}{list.length - shown})</Button></div>{/if}
    {:else if onlyFav && !favs.v.length}
      <Empty art="box" title={tx("No favourites yet")}>{tx("Tap the star on a recipe to keep it here.")}</Empty>
    {:else if inOwn && !own?.ids.length}
      <Empty art="box" title={tx("Nothing in this folder yet")}>{tx("Open a recipe and choose Put in a folder.")}</Empty>
    {:else if arg === "c:__mine" && !q.trim() && !R.some((r) => r.f === mineFolder())}
      <Empty art="box" title={tx("No recipes of your own yet")}>{tx("Write your first tech card, or bring your cards from Excel.")}</Empty>
      <div class="more"><a class="btn pri" href="#new"><Icon name="plus" size={16} /><span>{tx("New recipe")}</span></a></div>
    {:else}
      <Empty art="search" title={tx("Nothing found")}>{tx("Try another word or fewer filters.")}</Empty>
      <!-- a dish the library does not have: one tap writes to the chef with the search already in the mail -->
      {#if q.trim()}<div class="more"><a class="btn ask" href={askHref(q.trim())} onclick={() => track("ask:dish")}><Icon name="edit" size={16} /><span>{tx("Missing a dish? Ask the chef")}</span></a></div>{/if}
    {/if}
  {:else}
    <p class="count note">{nf(R.length)} {tx("recipes in")} {libCollections()} {tx("collections")}</p>
    <section class="sec"><div class="sec-h"><h2>{tx("What dish")}</h2></div>
      <div class="dish">{#each tiles as [i, n]}<a class="dt" href="#d-{COURSES[i][1]}"><img src={dishImg(COURSES[i][2])} alt="" width="88" height="88" loading="lazy" /><span><b>{tx(COURSES[i][0])}</b><small>{nf(n)}</small></span></a>{/each}</div>
    </section>
    {#each groups as [g, ids]}{#if ids.some((i) => folderCount[i])}
      <section class="sec"><div class="sec-h"><h2>{tx(g)}</h2><small class="muted">{ids.length}</small></div>
        <div class="rack">{#each ids as i}<a class="coll" href="#c-{D.folders[i][1]}"><img src={dishImg(folderStyle(i)[1])} alt="" width="72" height="72" loading="lazy" /><span><b>{tx(D.folders[i][0])}</b><small>{folderCount[i]} {tx(folderCount[i] === 1 ? "recipe" : "recipes")}</small></span></a>{/each}</div>
      </section>{/if}
    {/each}
    <section class="sec card pad off"><div><b>{tx("Use it without internet")}</b><p class="note">{tx("Save every recipe collection on this phone, so recipes open in a basement kitchen or on a plane.")}</p></div><Button icon="check" onclick={saveOffline}>{tx("Save all recipes")}</Button></section>
  {/if}
</div>
<style>
  .sbar { display: flex; gap: 10px; align-items: center; }
  .sq { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 16px; border-radius: var(--r-c); background: var(--surface); box-shadow: var(--sh-1); color: var(--muted); transition: box-shadow .2s; }
  .sq:focus-within { box-shadow: var(--sh-2), inset 0 0 0 2px var(--ink); color: var(--ink); }
  .sq input { flex: 1; min-width: 0; border: 0; background: transparent; font-size: 16px; outline: none; color: var(--ink); }
  .pk { flex: 1; min-width: 0; position: relative; }
  .sg { position: absolute; left: 0; right: 0; top: 52px; z-index: 5; list-style: none; margin: 0; padding: 6px; background: var(--surface); border-radius: var(--r-m); box-shadow: var(--sh-3); display: grid; }
  .sg button { width: 100%; text-align: left; border: 0; background: none; padding: 11px 12px; border-radius: var(--r-s); font-size: 15px; color: var(--ink); }
  .sg .any { display: flex; justify-content: space-between; font-weight: 600; } .sg .any small { color: var(--muted); font-weight: 400; }
  .sg button:hover, .sg button:focus-visible { background: var(--sunk); }
  .loose { margin-bottom: 14px; } .skel { height: 320px; margin-top: 16px; border-radius: var(--r); background: var(--sunk); }
  .have { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .hc { display: inline-flex; align-items: center; gap: 6px; border: 0; padding: 8px 10px 8px 14px; border-radius: var(--r-c); background: var(--pri); color: var(--pri-ink); font-size: 13.5px; font-weight: 500; }
  .av .hc { background: var(--accent-soft); color: var(--accent); }
  .qx { flex: none; width: 44px; height: 44px; margin-right: -14px; border: 0; border-radius: var(--r-c); background: transparent; color: var(--muted); display: grid; place-items: center; }
  .sq.sm { height: 42px; box-shadow: none; background: var(--sunk); }
  .clr { border: 0; background: none; color: var(--muted); font-size: 13.5px; padding: 8px; }
  .chips { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 14px calc(-1 * var(--gap)) 4px; padding: 2px var(--gap) 4px; }
  .chips::-webkit-scrollbar { display: none; }
  /* one chip for filters and labels, the same on the site: a ruled tab, filled in ink when on (deep analysis 10.12 item 8) */
  .chip { flex: none; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 7px 12px; border: 0; border-radius: var(--r-c); background: transparent; box-shadow: inset 0 0 0 1px var(--line); color: var(--ink); font-size: 13.5px; font-weight: 500; transition: transform .15s var(--ease), background .15s; }
  .chip:active { transform: scale(.95); }
  .chip.on { background: var(--ink); color: var(--bg); box-shadow: none; }
  .chip.sea { font-weight: 600; } .chip.sea :global(svg) { color: var(--accent); }
  .filters { display: grid; gap: 14px; margin-top: 10px; }
  .filters .eyebrow { margin-bottom: 6px; }
  .algs { display: flex; flex-wrap: wrap; gap: 6px; }
  .algs button { border: 0; background: var(--sunk); border-radius: var(--r-c); padding: 7px 12px; font-size: 13px; }
  .algs button[aria-pressed="true"] { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); text-decoration: line-through; }
  .fr { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
  .ck { display: flex; gap: 6px; align-items: center; font-size: 14px; }
  .count { margin: 16px 0 10px; }
  .hp { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: -14px; } .hp h1 { min-width: 0; }
  .list { display: grid; max-width: 760px; }
  /* wide tablet / desktop: the list fills the page in two columns instead of leaving half the screen empty */
  @media (min-width: 900px) { .list { max-width: none; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 48px; } }
  .more { display: flex; justify-content: center; margin-top: 14px; }
  .ask { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; border-radius: var(--r-c); background: var(--surface); box-shadow: var(--sh-1); color: var(--ink); font-weight: 600; text-decoration: none; }
  .ask :global(svg) { color: var(--accent); }
  .rack { display: flex; gap: 12px; overflow-x: auto; scrollbar-width: none; margin: 0 calc(-1 * var(--gap)); padding: 2px var(--gap) 12px; scroll-snap-type: x mandatory; }
  .rack::-webkit-scrollbar { display: none; }
  .mine { margin: 4px 0 6px; } .rn { display: flex; gap: 8px; flex: 1; max-width: 420px; } .rn input { flex: 1; min-width: 0; height: 44px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font: inherit; font-size: 16px; }
  .tags { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 10px calc(-1 * var(--gap)) 0; padding: 2px var(--gap) 4px; }
  .tags::-webkit-scrollbar { display: none; }
  .tags .chip { border: 0; } .tags small { color: var(--muted); font-weight: 400; } .tags .on small { color: inherit; opacity: .75; }
  /* the dish drawings stand on the steel, no boxes */
  .dish { display: grid; gap: 20px 8px; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); } @media (min-width: 900px) { .dish { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
  .dt { display: grid; justify-items: center; align-content: start; gap: 4px; text-align: center; color: var(--ink); transition: transform .15s var(--ease); }
  .dt:active { transform: scale(.97); }
  .dt img { width: 88px; height: 88px; object-fit: contain;  flex: none; filter: var(--dish-f); }
  .dt span { display: grid; min-width: 0; } .dt b { font: 600 14.5px/1.25 var(--f-display); } .dt small { font-size: 12px; color: var(--muted); }
  .off { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; justify-content: space-between; } .off > div { flex: 1 1 240px; display: grid; gap: 4px; }
  .btnf { position: relative; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; border-radius: var(--r-c); background: var(--surface); box-shadow: var(--sh-1), inset 0 0 0 1px var(--hair); font-size: 13.5px; font-weight: 500; cursor: pointer; }
  .btnf::after { content: ""; position: absolute; inset: -4px 0; }
  .coll { flex: none; width: 150px; display: grid; gap: 10px; padding: 16px 14px 14px; background: var(--surface); border-radius: var(--r); box-shadow: var(--sh-1); color: var(--ink); scroll-snap-align: start; transition: transform .2s var(--ease), box-shadow .2s; }
  .coll:active { transform: scale(.97); }
  @media (hover: hover) { .coll:hover { box-shadow: var(--sh-2); transform: translateY(-2px); } }
  .coll img { width: 72px; height: 72px; object-fit: contain;  filter: var(--dish-f); }
  .coll span { display: grid; gap: 2px; min-width: 0; } .coll b { font: 600 15px/1.25 var(--f-display); } .coll small { font-size: 12px; color: var(--muted); }
  .drop { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; min-height: 36px; padding: 7px 12px; border-radius: var(--r-c); background: transparent; box-shadow: inset 0 0 0 1px var(--line); color: var(--ink); font-size: 13.5px; width: fit-content; max-width: 100%; }
  .drop b { color: var(--accent); font-weight: 700; white-space: nowrap; } .drop span { color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .drop.on { background: var(--accent); box-shadow: none; } .drop.on b, .drop.on span { color: var(--accent-ink); }
</style>
