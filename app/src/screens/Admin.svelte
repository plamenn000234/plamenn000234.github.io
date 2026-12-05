<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // For the Toquebook team only (ADMIN_EMAILS on the server): recipe mistake reports, app errors, usage counts, community moderation.
  import { untrack } from "svelte";
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import { cloud, api, tryApi, errText } from "../core/cloud.svelte";
  import { fmtD } from "../core/files";
  const KIND: Record<string, string> = { qty: "Quantity", step: "Method", allergen: "Allergen", name: "Name", other: "Other" };
  let tab = $state<"fixes" | "errors" | "stats" | "community">("fixes"), err = $state("");
  let fixes = $state<any[]>([]), errors = $state<any[]>([]), stats = $state<any>(null), comm = $state<any[]>([]);
  async function load() {
    err = "";
    try {
      if (tab === "fixes") fixes = (await api("GET", "/admin/fixes")).list;
      else if (tab === "errors") errors = (await api("GET", "/errors")).errors;
      else if (tab === "stats") stats = await api("GET", "/stats?days=90");
      else comm = (await api("GET", "/admin/community")).list;
    } catch (e) { err = errText(e); }
  }
  $effect(() => { void tab; if (cloud.signed) untrack(load); });
  // The funnel and the main number (see core/life.ts): counts of "f:*" and "wau*" events from people with usage counts on.
  const FUNNEL: [string, string][] = [["f:install", "Installed"], ["f:first_card", "Opened a tech card"], ["f:first_order", "Added a dish to an order"], ["f:first_work", "Real work: PDF, label or cook mode"], ["f:d1", "Came back next day"], ["f:d7", "Came back in week 2"], ["f:d30", "Came back after a month"]];
  const cnt = (e: string) => stats?.events?.find((x: any) => x.ev === e)?.n || 0;
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) + "%" : "–");
  const weeks = $derived.by(() => { const m = new Map<string, any>(); for (const r of stats?.weekly || []) { const w = m.get(r.wk) || { wk: r.wk, wau: 0, work: 0, inst: 0 }; if (r.ev === "wau") w.wau = r.n; else if (r.ev === "wau:work") w.work = r.n; else w.inst = r.n; m.set(r.wk, w); } return [...m.values()].reverse(); });
  async function close(id: string, status: string) { if (await tryApi(() => api("PATCH", "/admin/fixes/" + id, { status }))) fixes = fixes.filter((x) => x.id !== id); }
  async function mod(id: string, status: string) { if (await tryApi(() => api("PATCH", "/admin/community/" + id, { status }))) load(); }
</script>
<div class="page">
  <a class="back" href="#account"><Icon name="back" size={16} />{tx("Account")}</a>
  <div class="head"><p class="eyebrow">{tx("Toquebook team")}</p><h1>{tx("Admin")}</h1></div>
  {#if !cloud.a.admin}<Empty title={tx("Only for the Toquebook team")}>{tx("Sign in with an admin account.")}</Empty>
  {:else}
    <div class="tabs" role="tablist">{#each [["fixes", "Recipe reports"], ["errors", "App errors"], ["stats", "Usage"], ["community", "Community"]] as [k, l]}<button role="tab" aria-selected={tab === k} onclick={() => (tab = k as any)}>{l}</button>{/each}</div>
    {#if err}<p class="note">{err}</p>{/if}
    {#if tab === "fixes"}
      {#each fixes as f (f.id)}<div class="card pad it"><div class="h"><a href="#r-{f.rid}"><b>{f.name || f.rid}</b></a><small>{KIND[f.kind] || f.kind} · {fmtD(f.at, true)} · {f.v}</small></div><p>{f.text}</p>
        <div class="ac"><Button kind="pri" icon="check" onclick={() => close(f.id, "done")}>{tx("Fixed")}</Button><Button onclick={() => close(f.id, "no")}>{tx("Not a mistake")}</Button></div></div>
      {:else}<p class="note">{tx("No open reports.")}</p>{/each}
    {:else if tab === "errors"}
      {#each errors as e}<div class="card pad it"><b>{e.msg}</b><small>{e.n}× · {e.src} · {e.route || "–"} · {e.v} {tx("· last")} {e.last}</small></div>{:else}<p class="note">{tx("No errors in the last days.")}</p>{/each}
    {:else if tab === "stats"}
      {#if stats}
        <h2 class="h2">Main number: cooks who did real work</h2>
        <p class="note">Per week: cooks who saved a PDF, CSV or label or finished cook mode, of all weekly active cooks. Only people with usage counts on.</p>
        <table class="tb"><thead><tr><td>Week</td><td class="num">Active</td><td class="num">Did work</td><td class="num">Share</td><td class="num">New</td></tr></thead><tbody>{#each weeks as w (w.wk)}<tr><td>{w.wk}</td><td class="num">{w.wau}</td><td class="num">{w.work}</td><td class="num">{pct(w.work, w.wau)}</td><td class="num">{w.inst}</td></tr>{:else}<tr><td colspan="5">No data yet.</td></tr>{/each}</tbody></table>
        <h2 class="h2">New cooks, last 90 days</h2>
        <table class="tb"><tbody>{#each FUNNEL as [e, l] (e)}<tr><td>{l}</td><td class="num">{cnt(e)}</td><td class="num">{pct(cnt(e), cnt("f:install"))}</td></tr>{/each}</tbody></table>
        <h2 class="h2">All events</h2>
        <p class="note">{stats.users} {tx("accounts.")}</p><table class="tb"><tbody>{#each stats.events as e}<tr><td>{e.ev}</td><td class="num">{e.n}</td></tr>{/each}</tbody></table>{/if}
    {:else}
      {#each comm as c (c.id)}<div class="card pad it"><div class="h"><a href="#community-{c.id}"><b>{c.name}</b></a><small>{c.author} · {c.status} · {c.reports} reports</small></div>
        <div class="ac"><Button onclick={() => mod(c.id, "public")}>{tx("Show")}</Button><Button onclick={() => mod(c.id, "hidden")}>{tx("Hide")}</Button></div></div>
      {:else}<p class="note">{tx("Nothing reported.")}</p>{/each}
    {/if}
  {/if}
</div>
<style>
  .back { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; color: var(--ink-2); margin: 16px 0 4px; padding: 6px 12px 6px 8px; border-radius: 999px; background: var(--surface); box-shadow: var(--sh-1); }
  .head { margin: 14px 0 14px; display: grid; gap: 6px; }
  .tabs { display: flex; gap: 6px; overflow-x: auto; margin-bottom: 12px; }
  .tabs button { flex: none; border: 0; padding: 9px 16px; border-radius: 999px; background: var(--sunk); color: var(--ink-2); font-weight: 600; font-size: 14px; }
  .tabs button[aria-selected="true"] { background: var(--ink); color: var(--bg); }
  .it { display: grid; gap: 6px; margin-bottom: 10px; max-width: 760px; } .it small { color: var(--muted); font-size: 12.5px; } .it p { margin: 0; font-size: 14.5px; }
  .h { display: grid; gap: 2px; } .h a { color: var(--ink); }
  .ac { display: flex; gap: 8px; flex-wrap: wrap; }
  .h2 { font-size: 17px; margin: 18px 0 4px; }
  .tb thead td { color: var(--muted); font-size: 12.5px; }
  .tb { border-collapse: collapse; max-width: 480px; width: 100%; } .tb td { padding: 7px 4px; box-shadow: inset 0 -1px 0 var(--hair); } .tb td.num { text-align: right; font-weight: 600; }
</style>
