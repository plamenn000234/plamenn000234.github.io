<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Leaderboards (#leaders): my kitchens (members only) and everyone (only cooks who chose a nickname). Needs an account.
  import { untrack } from "svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import { cloud, api, errText, saveProfile, refresh } from "../core/cloud.svelte";
  import { isoWeek, RANKS, syncScore, G } from "../core/game.svelte";
  import { toast } from "../core/ui.svelte";
  type K = { uid: string; name: string; role: string; xp: number | null; rank: number | null; ws: number | null; wn: number | null };
  type P = { nick: string; ws?: number; wn?: number; xp?: number; rank: number };
  const week = isoWeek();
  let tab = $state<string>(""), list = $state<K[]>([]), pub = $state<{ week: P[]; xp: P[]; me: { ws: number; wn: number; place: number } | null } | null>(null);
  let err = $state(""), loading = $state(false), mode = $state<"week" | "xp">("week");
  let nick = $state(cloud.a.profile.nick), on = $state(cloud.a.profile.pub);
  const signed = $derived(cloud.signed);
  $effect(() => { if (signed) untrack(() => { syncScore(); refresh().then(() => { nick = cloud.a.profile.nick; on = cloud.a.profile.pub; if (!tab) tab = cloud.a.kitchens[0]?.id || "all"; }).catch(() => { if (!tab) tab = "all"; }); }); });
  async function load(t: string) {
    if (!t) return; loading = true; err = "";
    await new Promise((ok) => setTimeout(ok, 1400)); // the score from this device goes first
    try { if (t === "all") pub = await api("GET", "/leaders?week=" + week); else list = (await api("GET", `/kitchens/${t}/scores?week=${week}`)).list; }
    catch (e) { err = errText(e); }
    loading = false;
  }
  $effect(() => { const t = tab; untrack(() => load(t)); });
  async function saveNick() {
    if (on && nick.trim().length < 2) { toast.show(tx("Choose a nickname, at least 2 letters")); return; }
    try { await saveProfile({ nick: nick.trim(), pub: on }); toast.show(on ? "You are on the public board" : "You are hidden from the public board"); load("all"); } catch (e) { toast.show(errText(e)); }
  }
  const short = (i: number | null) => (i == null ? "" : RANKS[i]?.[1] || "");
</script>
<div class="page">
  <a class="back" href="#learn"><Icon name="back" size={16} />{tx("Learn")}</a>
  <div class="head"><p class="eyebrow">{tx("Week")} {week.slice(6)}</p><h1>{tx("Leaderboard")}</h1></div>
  {#if !cloud.signed}
    <Empty title={tx("Sign in to see the leaderboard")}>{tx("Your kitchen's table and the public board need a free account. Learning itself works without one.")}<div class="ea"><Button href="#account">{tx("Account")}</Button></div></Empty>
  {:else}
    <div class="tabs" role="tablist">
      {#each cloud.a.kitchens as k (k.id)}<button role="tab" aria-selected={tab === k.id} onclick={() => (tab = k.id)}>{k.name}</button>{/each}
      <button role="tab" aria-selected={tab === "all"} onclick={() => (tab = "all")}>{tx("Everyone")}</button>
    </div>
    {#if err}<p class="note">{err}</p>{/if}
    {#if tab && tab !== "all"}
      <p class="note">{tx("Everyone in this kitchen: this week's challenge and XP.")}</p>
      {#if list.length}<ol class="board">{#each list as r, i (r.uid)}<li class:me={r.uid === cloud.a.user?.id}><span class="pos">{r.ws != null ? i + 1 : "·"}</span><span class="nm">{r.name}<small>{short(r.rank)}{r.xp != null ? " · " + r.xp.toLocaleString("en") + " XP" : " · no score yet"}</small></span><b class="num">{r.ws != null ? r.ws + "/" + r.wn : "–"}</b></li>{/each}</ol>
      {:else if !loading}<p class="note">{tx("No scores yet.")}</p>{/if}
      {#if !G().week[week]}<div class="acts"><Button kind="pri" href="#challenge">{tx("Take this week's challenge")}</Button></div>{/if}
    {:else if tab === "all"}
      <div class="seg"><button aria-pressed={mode === "week"} onclick={() => (mode = "week")}>{tx("This week")}</button><button aria-pressed={mode === "xp"} onclick={() => (mode = "xp")}>{tx("All-time XP")}</button></div>
      {#if pub}
        {#if pub.me && mode === "week"}<p class="mine card">{tx("Your place:")} <b class="num">{pub.me.place}</b> · {pub.me.ws}/{pub.me.wn}</p>{/if}
        {@const rows = mode === "week" ? pub.week : pub.xp}
        {#if rows.length}<ol class="board">{#each rows as r, i}<li class:me={on && r.nick === cloud.a.profile.nick}><span class="pos">{i + 1}</span><span class="nm">{r.nick}<small>{short(r.rank)}</small></span><b class="num">{mode === "week" ? r.ws + "/" + r.wn : (r.xp || 0).toLocaleString("en")}</b></li>{/each}</ol>
        {:else}<p class="note">{tx("Nobody on the public board yet. Be the first.")}</p>{/if}
      {/if}
      <section class="card pad st">
        <b>{tx("Show me on the public board")}</b>
        <p class="note">{tx("Only your nickname, rank and scores are shown. Not your name or email.")}</p>
        <label class="tf"><span>{tx("Nickname")}</span><input bind:value={nick} maxlength="24" placeholder={tx("e.g. SauceBoss")} /></label>
        <label class="sw"><input type="checkbox" bind:checked={on} /><span>{tx("Show me on the public board")}</span></label>
        <div><Button kind="pri" onclick={saveNick}>{tx("Save")}</Button></div>
      </section>
    {/if}
  {/if}
</div>
<style>
  .back { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; color: var(--ink-2); margin: 16px 0 4px; padding: 6px 12px 6px 8px; border-radius: 999px; background: var(--surface); box-shadow: var(--sh-1); }
  .head { margin: 14px 0 14px; display: grid; gap: 6px; }
  .ea { margin-top: 10px; }
  .tabs { display: flex; gap: 6px; overflow-x: auto; margin-bottom: 12px; scrollbar-width: none; }
  .tabs button { flex: none; border: 0; padding: 9px 16px; border-radius: 999px; background: var(--sunk); color: var(--ink-2); font-weight: 600; font-size: 14px; }
  .tabs button[aria-selected="true"] { background: var(--ink); color: var(--bg); }
  .seg { display: inline-flex; background: var(--sunk); border-radius: 999px; padding: 3px; margin-bottom: 12px; }
  .seg button { border: 0; background: none; padding: 7px 14px; border-radius: 999px; font-size: 13.5px; font-weight: 600; color: var(--ink-2); }
  .seg button[aria-pressed="true"] { background: var(--surface); color: var(--ink); box-shadow: var(--sh-1); }
  .mine { padding: 12px 16px; margin-bottom: 10px; font-size: 14px; } .mine b { font: 800 20px var(--f-display); color: var(--accent); }
  .board { list-style: none; margin: 4px 0 0; padding: 0; display: grid; max-width: 760px; }
  .board li { display: flex; align-items: center; gap: 12px; padding: 11px 4px; box-shadow: inset 0 -1px 0 var(--hair); }
  .board li.me { background: var(--accent-soft); padding: 11px 10px; border-radius: var(--r-s); box-shadow: none; }
  .board li:nth-child(-n+3) .pos { color: var(--accent); }
  .pos { width: 24px; font: 700 16px var(--f-display); color: var(--muted); text-align: center; }
  .nm { flex: 1; font-weight: 600; display: grid; } .nm small { font-size: 12px; color: var(--muted); font-weight: 500; }
  .board b { font: 700 16px var(--f-display); }
  .acts { margin-top: 16px; }
  .st { display: grid; gap: 10px; margin-top: 22px; max-width: 760px; }
  .tf { display: grid; gap: 4px; max-width: 360px; } .tf span { font-size: 12px; color: var(--muted); }
  .tf input { padding: 10px 12px; border-radius: var(--r-s); border: 1px solid var(--line); background: var(--surface); font-size: 15px; }
  .sw { display: flex; gap: 10px; align-items: center; font-size: 14px; } .sw input { width: 20px; height: 20px; accent-color: var(--accent); }
</style>
