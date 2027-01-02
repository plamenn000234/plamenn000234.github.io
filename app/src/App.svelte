<script lang="ts">
  import { t as tx } from "./core/i18n.svelte";
  import TopBar from "./ui/TopBar.svelte";
  import TimerBar from "./ui/TimerBar.svelte";
  import PickBar from "./ui/PickBar.svelte";
  import TabBar from "./ui/TabBar.svelte";
  import Toast from "./ui/Toast.svelte";
  import Fuego from "./ui/Fuego.svelte";
  import LoadBar from "./ui/LoadBar.svelte";
  import RankUp from "./ui/RankUp.svelte";
  import { fuegoSet } from "./core/fuego.svelte";
  import Search from "./ui/Search.svelte";
  import Today from "./screens/Today.svelte";
  import Tools from "./screens/Tools.svelte";
  import Tool from "./screens/Tool.svelte";
  import Kitchen from "./screens/Kitchen.svelte";
  import Recipes from "./screens/Recipes.svelte";
  import Recipe from "./screens/Recipe.svelte";
  import Tour from "./ui/Tour.svelte";
  import { tour } from "./core/tour.svelte";
  import Lazy, { warm, rest } from "./ui/Lazy.svelte";
  import { router } from "./core/router.svelte";
  import { arrived } from "./core/arrive";
  import { who } from "./core/who.svelte";
  const L = {
    Prep: () => import("./screens/Prep.svelte"),
    Week: () => import("./screens/Week.svelte"),
    Sets: () => import("./screens/Sets.svelte"),
    Year: () => import("./screens/Year.svelte"),
    Diary: () => import("./screens/Diary.svelte"),
    Dinners: () => import("./screens/Dinners.svelte"),
    SetPage: () => import("./screens/SetPage.svelte"),
    HomeDish: () => import("./screens/HomeDish.svelte"),
    Session: () => import("./screens/Session.svelte"),
    HomeToday: () => import("./screens/HomeToday.svelte"),
    SharedList: () => import("./screens/SharedList.svelte"),
    MenuIdea: () => import("./screens/MenuIdea.svelte"),
    Suppliers: () => import("./screens/Suppliers.svelte"),
    Haccp: () => import("./screens/Haccp.svelte"),
    Stock: () => import("./screens/Stock.svelte"),
    Account: () => import("./screens/Account.svelte"),
    Team: () => import("./screens/Team.svelte"),
    Board: () => import("./screens/Board.svelte"),
    Shared: () => import("./screens/Shared.svelte"),
    Compare: () => import("./screens/Compare.svelte"),
    Prices: () => import("./screens/Prices.svelte"),
    Editor: () => import("./screens/Editor.svelte"),
    Import: () => import("./screens/Import.svelte"),
    Station: () => import("./screens/Station.svelte"),
    ChefPage: () => import("./screens/ChefPage.svelte"),
    Class: () => import("./screens/Class.svelte"),
    Book: () => import("./screens/Book.svelte"),
    Cook: () => import("./screens/Cook.svelte"),
    Module: () => import("./screens/Module.svelte"),
    Lesson: () => import("./screens/Lesson.svelte"),
    Quiz: () => import("./screens/Quiz.svelte"),
    Exam: () => import("./screens/Exam.svelte"),
    Syllabus: () => import("./screens/Syllabus.svelte"),
    Review: () => import("./screens/Review.svelte"),
    Settings: () => import("./screens/Settings.svelte"),
    Guest: () => import("./screens/Guest.svelte"),
    Onboard: () => import("./screens/Onboard.svelte"),
    Welcome: () => import("./screens/Welcome.svelte"),
    Learn: () => import("./screens/Learn.svelte"),
    Season: () => import("./screens/Season.svelte"),
    Play: () => import("./screens/Play.svelte"),
    Admin: () => import("./screens/Admin.svelte"),
  };
  import { load, warmSearch } from "./core/catalog";
  import { moveMerged } from "./core/moved";
  import { day, watchDay } from "./core/day.svelte";
  import { autoOffline } from "./core/offline";
  import { maybeAskReview } from "./core/review";
  import { keepStorage } from "./core/keep";
  import { track, cloud } from "./core/cloud.svelte";
  let ready = $state(false), err = $state(""), searching = $state(false);
  load().then(() => { moveMerged(); ready = true; setTimeout(() => warm(who.home ? [L.Week, L.HomeDish, L.Dinners, L.SetPage, L.Session, L.HomeToday] : [L.Learn, L.Cook, L.Prep, L.Lesson]).then(() => warmSearch(rest)), 1500); setTimeout(autoOffline, 20e3); if (window.ChefsheetApp?.widget) import("./core/widgetSend").then((m) => m.startWidget()).catch(() => {}); setTimeout(() => import("./core/data").then((d) => d.refreshData()), 15e3); maybeAskReview(); keepStorage(); }).catch((e) => (err = String(e?.message || e)));
  const rt = $derived(router.route);
  arrived({ first: true, home: router.route.view === "today" });
  // A screen that reads the part after "?" once, when it opens, is opened again when that part changes: a link to a dish that is
  // already on the screen, for 6 people instead of 3, used to do nothing. Week, Cook and a set follow the address by themselves.
  const full = $derived(rt.arg + "?" + rt.q.toString());
  watchDay();
  // Screens that do not need the recipe library open at once; the rest wait for index.json (cached after the first start).
  const NOCAT = new Set(["tools", "learn", "module", "lesson", "quiz", "exam", "syllabus", "review", "game", "account", "class", "chefpage", "slist"]);
  // First start from a link (a shared tech card, a guest QR, a lesson): that page first, the welcome tour later on Today
  let tourHold = $state(router.route.view !== "today");
  $effect(() => { if (rt.view === "today") tourHold = false; });
  const early = $derived(NOCAT.has(rt.view) || (rt.view === "tool" && rt.arg !== "menu"));
  $effect(() => { const v = rt.view; track(v === "tool" ? "tool:" + rt.arg : "view:" + v); });
  // a change that could not be saved on this device: say so (storage full), never lose it silently
  let noRoom = $state(false);
  addEventListener("cs-save-failed", () => (noRoom = true)); addEventListener("cs-save-ok", () => (noRoom = false));
  // the Android app (2.8+) waits for this: no call within a few seconds means a broken start, and it resets the saved copy
  try { (window as any).ChefsheetApp?.ready?.(); } catch {}
  // phone keyboard open (the Android app shrinks the page above it): hide the bottom tabs, so search results and
  // form fields keep the little height that is left; they come back when the keyboard closes
  let fullH = innerHeight;
  const kbCheck = () => {
    const h = Math.min(innerHeight, visualViewport?.height ?? innerHeight), el = document.activeElement as HTMLElement | null;
    const typing = !!el?.matches?.("input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=file]),textarea,[contenteditable=true]");
    if (!typing && h > fullH * 0.85) fullH = Math.max(h, innerHeight);
    document.documentElement.classList.toggle("kb", typing && h < fullH * 0.8 && innerWidth < 700);
  };
  addEventListener("resize", kbCheck); visualViewport?.addEventListener("resize", kbCheck);
  addEventListener("focusin", () => setTimeout(kbCheck, 350)); addEventListener("focusout", () => setTimeout(kbCheck, 50));
  addEventListener("keydown", (e) => { if ((e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey))) && !(e.target as HTMLElement)?.closest("input,textarea,select")) { e.preventDefault(); searching = true; } });
  /** Amounts, guests and prices are never below zero: a minus typed by mistake is dropped before any screen counts with it. HACCP temperatures have no min and keep theirs. */
  function noMinus(e: Event) { const t = e.target; if (t instanceof HTMLInputElement && t.type === "number" && t.min !== "" && +t.min >= 0 && t.value.startsWith("-")) t.value = t.value.slice(1); }
</script>
<svelte:window oninputcapture={noMinus} />
{#if rt.view !== "guest" && rt.view !== "station"}<TopBar onsearch={() => (searching = true)} />{/if}
<main style="view-transition-name: main">
  {#if err}
    <div class="page boot"><h2>{tx("Could not load the recipe library")}</h2><p class="note">{tx("Check your connection and reload. (")}{err})</p></div>
  {:else if !ready && !early}
    <div class="page boot sk" aria-busy="true" aria-label={tx("Loading the recipe library")}><i class="b w30"></i><i class="b w60 h"></i>{#if fuegoSet.v.on}<div class="bf"><Fuego size={56} /><LoadBar w={180} /><span>{tx("Lighting the burner…")}</span></div>{:else}<i class="blk hero"></i>{/if}<div class="g"><i class="blk"></i><i class="blk"></i><i class="blk"></i><i class="blk"></i></div><i class="blk tall"></i></div>
  {:else if rt.view === "guest"}{#key full}<Lazy load={L.Guest} />{/key}
  {:else if rt.view === "today"}{#key day.v}{#if who.home}<Lazy load={L.HomeToday} />{:else}<Today />{/if}{/key}
  {:else if rt.view === "tools"}<Tools />
  {:else if rt.view === "tool"}{#key rt.arg}<Tool id={rt.arg} />{/key}
  {:else if rt.view === "kitchen"}<Kitchen />
  {:else if rt.view === "recipes"}{#key rt.arg + "?" + (rt.q.get("q") ?? "") + router.again}<Recipes />{/key}
  {:else if rt.view === "recipe"}{#key rt.q.get("p")}<Recipe id={rt.arg} />{/key}
  {:else if rt.view === "learn"}<Lazy load={L.Learn} />
  {:else if rt.view === "cook"}{#key rt.arg}<Lazy load={L.Cook} id={rt.arg} />{/key}
  {:else if rt.view === "module"}{#key rt.arg}<Lazy load={L.Module} id={rt.arg} />{/key}
  {:else if rt.view === "lesson"}{#key full}<Lazy load={L.Lesson} id={rt.arg} />{/key}
  {:else if rt.view === "quiz"}{#key full}<Lazy load={L.Quiz} id={rt.arg} />{/key}
  {:else if rt.view === "syllabus"}<Lazy load={L.Syllabus} />
  {:else if rt.view === "exam"}{#key rt.arg}<Lazy load={L.Exam} id={rt.arg} />{/key}
  {:else if rt.view === "season"}{#key rt.arg}<Lazy load={L.Season} id={rt.arg} />{/key}
  {:else if rt.view === "admin"}<Lazy load={L.Admin} />
  {:else if rt.view === "game"}{#key full}<Lazy load={L.Play} id={rt.arg} />{/key}
  {:else if rt.view === "review"}<Lazy load={L.Review} />
  {:else if rt.view === "onboard"}<Lazy load={L.Onboard} />
  {:else if rt.view === "welcome"}{#key full}<Lazy load={L.Welcome} />{/key}
  {:else if rt.view === "settings"}{#key rt.arg}<Lazy load={L.Settings} sec={rt.arg} />{/key}
  {:else if rt.view === "prep"}<Lazy load={L.Prep} />
  {:else if rt.view === "week"}{#key day.v}<Lazy load={L.Week} />{/key}
  {:else if rt.view === "slist"}{#key rt.arg}<Lazy load={L.SharedList} id={rt.arg} />{/key}
  {:else if rt.view === "sets"}<Lazy load={L.Sets} />
  {:else if rt.view === "year"}{#key day.v}<Lazy load={L.Year} />{/key}
  {:else if rt.view === "diary"}<Lazy load={L.Diary} />
  {:else if rt.view === "dinners"}{#key full}<Lazy load={L.Dinners} />{/key}
  {:else if rt.view === "set"}{#key rt.arg + day.v}<Lazy load={L.SetPage} id={rt.arg} />{/key}
  {:else if rt.view === "homedish"}{#key full}<Lazy load={L.HomeDish} id={rt.arg} />{/key}
  {:else if rt.view === "session"}{#key full}<Lazy load={L.Session} id={rt.arg} />{/key}
  {:else if rt.view === "menuidea"}<Lazy load={L.MenuIdea} />
  {:else if rt.view === "suppliers"}<Lazy load={L.Suppliers} />
  {:else if rt.view === "haccp"}<Lazy load={L.Haccp} />
  {:else if rt.view === "stock"}{#key full}<Lazy load={L.Stock} />{/key}
  {:else if rt.view === "account"}<Lazy load={L.Account} />
  {:else if rt.view === "team"}{#key rt.arg}<Lazy load={L.Team} id={rt.arg} />{/key}
  {:else if rt.view === "board"}{#key rt.arg}<Lazy load={L.Board} id={rt.arg} />{/key}
  {:else if rt.view === "shared"}{#key rt.arg}<Lazy load={L.Shared} id={rt.arg} />{/key}
  {:else if rt.view === "import"}{#key rt.q.toString()}<Lazy load={L.Import} />{/key}
  {:else if rt.view === "station"}<Lazy load={L.Station} />
  {:else if rt.view === "chefpage"}<Lazy load={L.ChefPage} />
  {:else if rt.view === "book"}{#key full}<Lazy load={L.Book} src={rt.arg} />{/key}
  {:else if rt.view === "class"}{#key rt.arg}<Lazy load={L.Class} id={rt.arg} />{/key}
  {:else if rt.view === "editor"}{#key full}<Lazy load={L.Editor} id={rt.arg.startsWith("+") ? "" : rt.arg} semi={rt.arg === "+semi"} />{/key}
  {:else if rt.view === "compare"}<Lazy load={L.Compare} ids={rt.arg} />
  {:else if rt.view === "prices"}{#key rt.arg}<Lazy load={L.Prices} rid={rt.arg} />{/key}
  {/if}
</main>
{#if noRoom}<div class="fresh" role="alert"><span>{tx("Not saved: this device's storage is full. Make a backup in Settings and delete old orders or logs.")}</span><a href="#settings-data">{tx("Your data")}</a></div>{:else if cloud.fresh}<div class="fresh" role="status"><span>{tx("Changes from your other device are in.")}</span><button onclick={() => location.reload()}>{tx("Show them")}</button></div>{/if}
{#if rt.view !== "guest" && rt.view !== "station"}<TabBar place="bottom" />{/if}
{#if rt.view !== "station" && rt.view !== "session"}<TimerBar />{/if}
<PickBar />
<Toast />
{#if ready}<RankUp />{/if}
<Search bind:open={searching} />
{#if ready && tour.on && !tourHold && rt.view !== "cook" && rt.view !== "guest" && rt.view !== "station"}<Tour />{/if}
<style>
  .fresh { position: fixed; left: 16px; right: 16px; width: fit-content; margin: 0 auto; bottom: calc(84px + env(safe-area-inset-bottom)); z-index: 60; display: flex; gap: 12px; align-items: center; padding: 10px 10px 10px 16px; border-radius: var(--r-c); background: var(--ink); color: var(--bg); font-size: 14px; box-shadow: var(--sh-3, 0 8px 24px rgba(0,0,0,.25)); max-width: 560px; }
  .fresh a { flex: none; text-decoration: none; }
  .fresh button, .fresh a { border: 0; border-radius: var(--r-c); padding: 8px 14px; background: var(--accent); color: var(--accent-ink); font-weight: 700; font-size: 13.5px; }
  .boot { display: grid; justify-items: center; gap: 14px; padding-top: 30vh; text-align: center; }
  .boot.sk { justify-items: stretch; padding-top: 30px; gap: 12px; text-align: left; }
  .sk i { display: block; border-radius: var(--r-c); background: linear-gradient(90deg, var(--sunk) 0%, var(--surface) 50%, var(--sunk) 100%); background-size: 200% 100%; animation: sk 1.3s ease-in-out infinite; }
  .sk .b { height: 12px; } .sk .w30 { width: 30%; } .sk .w60 { width: 62%; } .sk .h { height: 34px; margin-bottom: 8px; }
  .sk .blk { height: 64px; border-radius: var(--r); } .sk .hero { height: 200px; border-radius: var(--r); } .sk .tall { height: 150px; }
  /* first start: Fuego lights up while the recipe library loads (shown only if it takes a moment) */
  .bf { height: 200px; display: grid; place-items: center; align-content: center; gap: 4px; border-radius: var(--r); background: var(--sunk); animation: bfin .4s .6s both; }
  .bf span { font-size: 13px; color: var(--muted); }
  @keyframes bfin { from { opacity: 0; } }
  .sk .g { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  @keyframes sk { from { background-position: 100% 0; } to { background-position: -100% 0; } }
  @media (prefers-reduced-motion: reduce) { .sk i { animation: none; } }
</style>
