<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // The chef's public page (global plan item 13): a link a chef can put in a CV, Instagram bio or a menu.
  // Off until turned on. Shows only what the chef picks: a line, a few words, up to 12 own tech cards, Learn certificates.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import { cloud, api, tryApi, API } from "../core/cloud.svelte";
  import { read, KEYS } from "../core/store.svelte";
  import type { Mine } from "../core/catalog";
  import { toast, copyText, shareText } from "../core/ui.svelte";
  import { skillList } from "../core/learnProgress.svelte";
  import { loadLearn } from "../core/learn";
  loadLearn().catch(() => {});

  const MAX = 12;
  const mine = read<Mine[]>(KEYS.mine, []);
  const toSlug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);
  let f = $state({ slug: "", name: "", line: "", bio: "", certs: true, pub: false }), pick = $state<Set<string>>(new Set()), views = $state(0), loaded = $state(false), saved = $state(false), err = $state("");
  async function load() {
    try {
      const j = await api("GET", "/me/page"), pg = j.page;
      if (pg) { f = { slug: pg.slug, name: pg.name, line: pg.line, bio: pg.bio, certs: pg.certs, pub: pg.pub }; views = pg.views; saved = true; pick = new Set(mine.filter((m) => pg.cards.some((c: any) => c.name === m.name)).map((m) => m.id)); }
      else { const n = cloud.a.user?.name || ""; f = { ...f, name: n, slug: toSlug(n) }; }
      loaded = true; err = "";
    } catch (e: any) { err = e?.code || "server"; }
  }
  $effect(() => { if (cloud.signed) load(); });
  const url = $derived(API.replace(/\/+$/, "") + "/chef/" + f.slug);
  function toggle(id: string) { const n = new Set(pick); if (n.has(id)) n.delete(id); else if (n.size >= MAX) { toast.show("Up to " + MAX + " tech cards"); return; } else n.add(id); pick = n; }
  async function save(pub = f.pub) {
    const slug = toSlug(f.slug); if (slug.length < 3) { toast.show(tx("The link needs at least 3 letters or numbers")); return; }
    const cards = mine.filter((m) => pick.has(m.id)).map((m) => ({ name: m.name, N: m.N, ing: m.ing, steps: m.steps }));
    // signed skills from Learn station practice go with the certificates (same switch)
    const skills = f.certs ? skillList().map((x) => ({ t: x.l.pr?.t || x.l.t, by: x.by, d: new Date(x.at).toISOString().slice(0, 10) })) : [];
    try {
      await api("PUT", "/me/page", { ...f, slug, pub, cards, skills }); f.slug = slug; f.pub = pub; saved = true;
      toast.show(pub ? "Your chef page is public" : "Saved. The page is not public");
    } catch (e: any) { toast.show(e?.code === "slug_taken" ? tx("This link is taken. Try another one") : e?.code === "slug" ? tx("Use letters, numbers and dashes in the link") : tx("Could not save. Try again")); }
  }
  async function remove() { if (await tryApi(() => api("DELETE", "/me/page"))) { saved = false; f.pub = false; toast.show(tx("Chef page deleted")); } }
  let arm = $state(false);
</script>
<div class="page">
  <a class="back" href="#account"><Icon name="back" size={16} />{tx("Account")}</a>
  <div class="head"><p class="eyebrow">{tx("Optional")}</p><h1>{tx("Your chef page")}</h1></div>
  {#if !cloud.signed}<Empty title={tx("Sign in first")}>{tx("The chef page is part of the optional account.")}<div class="ea"><Button href="#account">{tx("Account")}</Button></div></Empty>
  {:else if err}<Empty title={tx("Could not open the chef page")}><div class="ea"><Button onclick={load}>{tx("Try again")}</Button></div></Empty>
  {:else if !loaded}<p class="note">{tx("Loading…")}</p>
  {:else}
    <p class="lead">{tx("One link for your CV, Instagram or a client: who you are and the tech cards you choose to show. Nothing is public until you turn it on.")}</p>
    {#if f.pub && saved}<section class="card pad st live">
      <p class="eyebrow">{tx("Public")} · {views} {tx("views")}</p>
      <a class="url" href={url} target="_blank" rel="noopener">{url.replace(/^https?:\/\//, "")}</a>
      <div class="acts"><Button small icon="copy" onclick={() => copyText(url, "Link copied")}>{tx("Copy")}</Button><Button small icon="share" onclick={() => shareText(f.name + " · Chef", url)}>{tx("Share")}</Button></div>
    </section>{/if}
    <section class="card pad st">
      <label class="tf"><span>{tx("Name on the page")}</span><input bind:value={f.name} maxlength="60" /></label>
      <label class="tf"><span>{tx("One line")}</span><input bind:value={f.line} maxlength="80" placeholder={tx("e.g. Sous-chef · banquets and pastry · Lisbon")} /></label>
      <label class="tf"><span>{tx("About you")}</span><textarea bind:value={f.bio} maxlength="600" rows="4" placeholder={tx("Where you cook, what you are good at, what you are looking for.")}></textarea></label>
      <label class="tf"><span>{tx("Link")}</span><span class="slug"><small>/chef/</small><input bind:value={f.slug} maxlength="30" aria-label={tx("Link")} onblur={() => (f.slug = toSlug(f.slug))} /></span></label>
      <label class="sw"><input type="checkbox" bind:checked={f.certs} /><span><b>{tx("Show my certificates and skills")}</b><small>{tx("Certificates from Learn, each with its check link, and skills a chef signed off.")}</small></span></label>
    </section>
    <section class="card pad st">
      <h2>{tx("Tech cards to show")} · {pick.size}/{MAX}</h2>
      {#if mine.length}<ul class="ml">{#each mine as m (m.id)}<li><label><input type="checkbox" checked={pick.has(m.id)} onchange={() => toggle(m.id)} /><span><b>{m.name}</b><small>{m.ing.length} {tx("ingredients")}</small></span></label></li>{/each}</ul>
      {:else}<p class="note"><a href="#new">{tx("Make your own recipe")}</a> {tx("or use “Make it mine” on any library recipe, then pick it here.")}</p>{/if}
      <p class="note">{tx("Only your own tech cards can go on the page. Library cards stay in the app.")}</p>
    </section>
    <div class="acts end">
      {#if f.pub}<Button kind="pri" icon="check" onclick={() => save(true)}>{tx("Save changes")}</Button><Button onclick={() => save(false)}>{tx("Hide the page")}</Button>
      {:else}<Button kind="pri" icon="share" onclick={() => save(true)}>{tx("Make it public")}</Button><Button onclick={() => save(false)}>{tx("Save without publishing")}</Button>{/if}
      {#if saved}<Button icon="trash" onclick={() => { if (!arm) { arm = true; setTimeout(() => (arm = false), 3500); return; } arm = false; remove(); }}>{arm ? tx("Tap again to delete") : tx("Delete the page")}</Button>{/if}
    </div>
  {/if}
</div>
<style>
  .back { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; color: var(--ink-2); margin: 16px 0 4px; padding: 6px 12px 6px 8px; border-radius: 999px; background: var(--surface); box-shadow: var(--sh-1); }
  .head { margin: 14px 0 10px; display: grid; gap: 6px; }
  .lead { max-width: 760px; color: var(--ink-2); margin: 0 0 4px; }
  .ea { display: flex; justify-content: center; margin-top: 12px; }
  .st { display: grid; gap: 12px; margin-top: 14px; max-width: 760px; } .st h2 { font-size: 18px; }
  .live { background: var(--sunk); box-shadow: none; } .url { font: 600 17px var(--f-num); color: var(--accent); word-break: break-all; }
  .slug { display: flex; align-items: center; gap: 4px; } .slug small { color: var(--muted); font-size: 14px; } .slug input { flex: 1; }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; } .end { margin-top: 16px; max-width: 760px; }
  .ml { list-style: none; margin: 0; padding: 0; max-height: 360px; overflow: auto; }
  .ml label { display: flex; align-items: center; gap: 12px; padding: 10px 0; box-shadow: inset 0 -1px 0 var(--hair); cursor: pointer; }
  .ml input { width: 20px; height: 20px; accent-color: var(--accent); flex: none; }
  .ml span { display: grid; min-width: 0; } .ml b { font-weight: 600; font-size: 15px; } .ml small { font-size: 12.5px; color: var(--muted); }
  textarea { font: inherit; }
  .sw { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; cursor: pointer; } .sw input { width: 22px; height: 22px; margin-top: 2px; accent-color: var(--accent); flex: none; }
  .sw span { display: grid; gap: 2px; } .sw b { font-weight: 600; font-size: 15px; } .sw small { font-size: 13px; color: var(--muted); }
</style>
