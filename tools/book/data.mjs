// The data of the book for one language: the app's own recipes (app/src/core/sets.json) run through the app's own code (core/home.ts),
// so the amounts, the shopping list and the order of work are the same as in the app and on the site.
import { build } from "../../app/node_modules/esbuild/lib/main.js";
import { existsSync, readFileSync } from "node:fs";

const stub = { name: "stub", setup(b) { b.onResolve({ filter: /\.svelte$/ }, () => ({ path: "x", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const lang={v:'en'}, t=(s)=>s, read=()=>'eu', write=()=>{}, KEYS={region:'r'};", loader: "js" })); } };
const core = async (file) => import("data:text/javascript;base64," + Buffer.from((await build({ entryPoints: [file], bundle: true, write: false, format: "esm", platform: "node", plugins: [stub], logLevel: "error" })).outputFiles[0].text).toString("base64"));

const DAY = 864e5, nb = (s) => s.replace(/ /g, "\u00a0");
/** ISO week 1 of a year starts on the Monday of the week with 4 January in it; people cook on the Sunday before. */
const sunday = (year, w) => { const t = new Date(Date.UTC(year, 0, 4)); return new Date(+t - ((t.getUTCDay() + 6) % 7) * DAY - DAY + (w - 1) * 7 * DAY); };

/** `only` = how many weeks to keep (the free short book). Without tools/sets/year.json the sets stand in their own order: good enough for a sample. */
// the amount already says "1 bunch" or "2 (230 g)"
const plain = (s) => s.replace(/, (?:small bunch|medium|manojo pequeño)$| medianas?$/, "");
export async function load({ lang, only }) {
  const H = await core("app/src/core/home.ts"), D = await H.loadHome(), l = lang, li = l === "es" ? 1 : 0, P = H.BASE;
  const file = "tools/sets/year.json", Y = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
  const byId = new Map(D.sets.map((s) => [s.id, s])), north = Y ? Y.north : D.sets.map((s) => s.id), south = Y ? Y.south : [], year = Y?.year || 2027;
  for (const id of [...north, ...south]) if (!byId.has(id)) throw new Error(`year.json: no set ${id} in sets.json, run python3 tools/build_sets.py first`);
  if (Y && (north.length !== 52 || new Set(north).size !== 52)) throw new Error(`year.json: ${new Set(north).size} different sets in the north, the book needs 52`);
  const dish = (id, i) => {
    const x = D.r[id], T = H.homeTime(x), days = H.SET_DAYS[i];
    const box = days.map((day, n) => ({ day, how: day * 24 <= H.HOME_KEEP ? "fridge" : "freezer", lunch: i === 2 && n === 1 }));
    if (box.some((b) => b.how === "freezer") && !x.fz) throw new Error(`${x.k}: has a freezer evening and no freezer time`);
    return { id, k: x.k, art: x.art, name: H.loc(x.n, l), en: x.n[0], total: T.total, hands: T.active, nu: x.nu, al: x.al, dt: x.dt, fz: x.fz, box,
      ing: x.i.map((r) => ({ name: plain(H.loc([r[5], r[6]], l)), a: H.ingText(r, 1, l).map(nb), eve: r[3].includes("e"), home: r[3].includes("p"), sec: r[4], key: H.prodKey(r[5]), raw: r })),
      steps: x.s.map((s) => H.fill(H.loc([s[5], s[6]], l), 1, l)), eve: H.fill(H.loc(x.e, l), 1, l), serve: H.loc(x.d, l), note: H.loc(x.l, l), side: x.sd || [] };
  };
  const az = (a) => a.sort((x, y) => x.name.localeCompare(y.name, l));
  // a bunch of chard or spring onions is not the 30 g bunch of herbs that buyText() counts with
  const row = (from) => (e) => {
    const R = e.u === "bunch" ? from.flatMap((d) => d.i).filter((i) => H.prodKey(i[5]) === e.k && i[2] === "bunch") : [], one = R.reduce((a, i) => a + i[0], 0) / R.reduce((a, i) => a + i[1], 0);
    return { name: H.prodName(e, l), buy: nb(one > 40 ? H.amount(Math.max(1, Math.ceil(e.g / one - 0.25)), "bunch", l) : H.buyText(e, l)) };
  };
  // the cupboard in kitchen words: spoons of several dishes added up, never "5 g" for one bay leaf
  const spoons = (x, raw) => {
    const R = raw.flatMap((d) => d.i).filter((i) => H.prodKey(i[5]) === x.k), tsp = R.reduce((a, i) => a + i[1] * ({ tsp: 1, tbsp: 3, pinch: 0.125 }[i[2]] ?? NaN), 0);
    const one = new Set(R.map((i) => i[2])).size === 1, buy = tsp && tsp <= 24 ? H.amount(Math.max(0.25, tsp), "tsp", l) : one && x.q && !["g", "ml", "cm"].includes(R[0][2]) ? H.amount(x.q, R[0][2], l) : H.buyText(x, l);
    return { name: H.prodName(x, l), buy: buy.replace(/ /g, "\u00a0") };
  };
  const weeks = north.slice(0, only || north.length).map((id, n) => {
    const s = byId.get(id), raw = s.r.map((r) => D.r[r]), S = H.session(raw), shop = H.shopping(raw.map((d) => ({ dish: d, p: P })));
    const sides = raw.flatMap((d) => (d.sd?.length ? [D.sd[d.sd[0]]] : [])), table = H.shopping(sides.map((d) => ({ dish: d, p: P })));
    return { w: n + 1, date: sunday(year, n + 1), id, name: H.loc(s.n, l), what: H.loc(s.x, l), why: [Y?.whyNorth, Y?.why].map((x) => x?.[n + 1]?.[li]).filter(Boolean).join(". "), total: S.total, hands: S.hands, dishes: s.r.map(dish),
      shop: shop.secs.map((x) => az(x.map(row(raw)))), home: az(shop.home.map((x) => spoons(x, raw))), table: az(table.secs.flat().map(row(sides))), tableFor: [...new Set(sides.map((d) => H.loc(d.n, l)))],
      left: H.leftovers(shop.secs).map((x) => ({ name: H.prodName(x.e, l), u: x.e.u, left: x.left })), stocks: H.manyStocks(shop.secs),
      jobs: S.jobs.map((j) => ({ ...j, text: H.fill(H.loc([raw[j.dish].s[j.step][5], raw[j.dish].s[j.step][6]], l), 1, l) })) };
  });
  const used = new Set(weeks.flatMap((w) => w.dishes.flatMap((d) => d.side)));
  const sides = Object.entries(D.sd).filter(([k]) => used.has(k)).map(([k, x]) => ({ k, art: x.art, name: H.loc(x.n, l), nu: x.nu, al: x.al, total: H.homeTime(x).total,
    ing: x.i.map((r) => ({ name: plain(H.loc([r[5], r[6]], l)), a: H.ingText(r, 1, l).map(nb) })), steps: x.s.map((s) => H.fill(H.loc([s[5], s[6]], l), 1, l)) }));
  return { lang, year, weeks, sides, south: south.map((id) => north.indexOf(id) + 1), final: !!Y, clock: H.clock };
}
