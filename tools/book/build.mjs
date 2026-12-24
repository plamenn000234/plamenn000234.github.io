// "52 Weeks of Dinners" as a PDF, English and Spanish, made from the same recipes as the app.
//   node tools/book/build.mjs [--lang en|es] [--short 4] [--weeks 1,2] [--out dir] [--shots dir]
// Source: tools/sets/*.txt -> python3 tools/build_sets.py -> app/src/core/sets.json, and tools/sets/year.json (which set in which week).
// --short N: the free book with the first N weeks. --weeks: only these weeks and no other pages, for a quick look. --shots: PNG of every page.
// Needs app/node_modules (esbuild) and Playwright with Chromium. The script stops when a text does not fit its page.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { load } from "./data.mjs";
import { TEXT } from "./text.mjs";

const root = new URL("../../", import.meta.url).pathname; process.chdir(root);
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i < 0 ? d : process.argv[i + 1]; };
const langs = arg("lang") ? [arg("lang")] : ["en", "es"], short = Number(arg("short", 0)), some = arg("weeks")?.split(",").map(Number), out = arg("out", "/tmp/book"), shots = arg("shots");
const e = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const f = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const b64 = (p, t) => `data:${t};base64,${readFileSync(p).toString("base64")}`;
// One file per cut, made by tools/book/fonts.py from the app's variable fonts: Chromium writes those into a PDF as real fonts, a variable one becomes loose outlines.
const LATIN = "unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122,U+2212", EXT = "unicode-range:U+0100-0130,U+0132-0151,U+0154-024F,U+1E00-1EFF";
const face = (name, file, w, st, x = "") => `@font-face{font-family:"${name}";src:url(${b64(`tools/book/fonts/${file}.woff2`, "font/woff2")}) format("woff2");font-weight:${w};font-stretch:${st}%;${x}}`;
const FONTS = [[100, 400], [100, 600], [100, 700], [75, 600], [75, 700], [85, 400]].map(([st, w]) => face("Plex", `plex-${st}-${w}`, w, st, LATIN) + face("Plex", `plex-${st}-${w}-ext`, w, st, EXT)).join("") + face("Mark", "archivo-cond-800", 800, 100);
const MARK = '<p class="mk">Toquebook</p>', FRONT = short ? 5 : 7, PER_WEEK = 6, sidePage = (i) => (i < 4 ? 0 : 1 + Math.floor((i - 4) / 6)); // sides: four under the heading, then six on a page

function html(B, lang) {
  const T = TEXT[lang], year = B.weeks, cut = !!short, li = lang === "es" ? 1 : 0;
  const artOf = (k) => { const p = `tools/book/art/${k}.webp`; if (!existsSync(p)) throw new Error("no drawing " + p); arts.add(k); return `<img class="i-${k}" alt="">`; }, arts = new Set();
  const time = (m) => { const r = m < 60 ? Math.round(m) : 5 * Math.round(m / 5), h = Math.floor(r / 60), n = r % 60; return [h ? `${h} ${T.h}` : "", n || !h ? `${n} ${T.min}` : ""].filter(Boolean).join(" ").replace(/ /g, "\u00a0"); };
  const date = (d, o = { day: "numeric", month: "long" }) => d.toLocaleDateString(T.locale, { ...o, timeZone: "UTC" });
  const low = (s) => (li ? s.toLowerCase() : s), cap = (s) => s[0].toUpperCase() + s.slice(1);
  const and = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + ` ${T.and} ` + a.at(-1));
  const pageOf = (w) => FRONT + 1 + (w - 1) * PER_WEEK, first = pageOf(year.length + 1);
  const sideAt = new Map(B.sides.map((s, i) => [s.k, first + sidePage(i)]));
  const P = []; let no = 0;
  const page = (cls, body, foot, id) => { no = P.length + 1; P.push(`<section class="pg ${no % 2 ? "r" : "l"} ${cls}" id="${id || "p" + no}"><div class="in">${body}</div>${foot === null ? "" : `<div class="foot"><span>${foot}</span><b>${no}</b></div>`}</section>`); };
  const go = (n, x) => `<a href="#p${n}">${x}</a>`, pg = (n) => go(n, f(T.page, { n }).replace(" ", "\u00a0"));
  const dot = (d) => `<span class="dot d${d}">${T.day[d].slice(0, li ? 2 : d === 2 || d === 4 ? 2 : 1)}</span>`;

  /* ---------- one week, six pages ---------- */
  const ZIG = `<svg class="z" viewBox="0 0 48 2" preserveAspectRatio="none"><path fill="#fff" d="M0 0H48${Array.from({ length: 24 }, (_, i) => `L${47 - i * 2} 2L${46 - i * 2} 0`).join("")}Z"/></svg>`;
  // "Greek baked pasta with beef" is "Greek baked pasta" in narrow places, unless two dishes of the week would get one name
  const list = /^[^,]+, (?:(?!with |con )\S+ ){1,3}(?:and|y|e) /, short1 = (n) => {   // "Chickpea, squash and apricot tagine" is no "Chickpea"
    for (const m of n.matchAll(/,? \(|, | (?:with|in|con|en|al|a la) /g)) { const s = n.slice(0, m.index); if (/^,? ?\(|^, /.test(m[0]) ? !list.test(n) && s.length > 5 : s.includes(" ")) return s.replace(/ baked$/, ""); }
    return n;
  };
  const brief = (n, w) => (n.length > 24 && w.dishes.filter((x) => short1(x.name) === short1(n)).length === 1 ? short1(n) : n);
  const week = (w) => {
    const at = pageOf(w.w), foot = `${f(T.week, { n: w.w })}, ${e(w.name)}`;
    const cookDay = `${li ? "domingo " : "Sunday "}${date(w.date)}`;
    // 1: what and when
    const ev = [1, 2, 3, 4, 5].map((day) => {
      const hits = w.dishes.flatMap((d, i) => d.box.filter((b) => b.day === day).map((b) => ({ d, b, i }))).sort((a, b) => a.b.lunch - b.b.lunch);
      return `<li class="d${day}"><div class="dh">${dot(day)}<span class="cond">${T.day[day]}</span></div>${hits.map(({ d, b }) => `<div${b.lunch ? ' class="lu"' : ""}>${b.lunch ? `<small>${T.lunch}</small>` : ""}<b class="cond">${e(brief(d.name, w))}</b><small>${T[b.how]}</small></div>`).join("")}</li>`;
    }).join("");
    page("wk", `<div class="wtop"><div><h1>${e(w.name)}</h1><p class="cook">${w.why && w.why.toLowerCase() !== w.name.toLowerCase() ? `<span class="why">${e(w.why)}.</span> ` : ""}${f(T.cook, { d: cookDay })}. ${f(T.kitchen, { t: time(w.total) })}, ${f(T.hands, { t: time(w.hands) })}.</p></div><p class="wno"><small>${f(T.week, { n: "" }).trim()}</small><b>${w.w}</b></p></div>
      <div class="rail"></div><div class="tks">${w.dishes.map((d, i) => `<a class="tk" href="#p${at + 3 + i}">${artOf(d.art)}<h2>${e(d.name)}</h2><p class="t">${f(T.kitchen, { t: time(d.total) })}<br>${f(T.handsOn, { t: time(d.hands) })}<br>${d.nu[3]} ${T.kcal}, ${d.nu[0]} g ${T.prot}</p>${ZIG}</a>`).join("")}</div>
      <div class="even"><h2>${T.evenings}</h2><ul class="days">${ev}</ul></div>
      <div class="aft"><h2>${T.after}</h2><p>${T.afterP[0]}</p><p>${T.afterP[1]}</p></div>`, foot);
    P[P.length - 1] = P.at(-1).replace('<div class="in">', '<div class="pass"></div><div class="in">');
    // 2: the shopping list
    const rows = (a) => `<ul>${a.map((r) => `<li><span>${e(r.name)}</span><b>${e(r.buy)}</b></li>`).join("")}</ul>`;
    const left = w.left.map((x) => f(x.u === "can" ? T.half.can[Math.abs(x.left - 0.5) < 0.08 ? 0 : 1] : T.half.bunch, { x: x.name.toLowerCase() }));
    page("fit", `<h1>${T.shop}</h1><p class="lead">${T.shopP}</p><div class="lst">${w.shop.map((s, i) => (s.length ? `<section><h3>${T.sec[i]}</h3>${rows(s)}${i === 7 && w.stocks ? `<p class="p">${T.stocks}</p>` : ""}</section>` : "")).join("")}
      ${w.table.length ? `<section><h3>${T.table}</h3><p class="p">${f(T.tableP, { x: e(and(w.tableFor.map((x) => x.toLowerCase()))), p: pg(first) })}</p>${rows(w.table)}</section>` : ""}</div>
      <div class="hm"><h3>${T.home}</h3><p class="p">${T.homeP}</p>${rows(w.home)}</div>${left.length ? `<p class="leftn">${f(T.leftP, { x: e(and(left)) })}</p>` : ""}`, foot);
    // 3: the cooking plan
    // the first sentence of the step on one line; a long one stops at a comma or an "and"
    const cue = (s) => {
      const p = s.split(/(?<=[.!?])\s+(?=\p{Lu}|¿)/u), a = p[1] && /^(?:(?:pre)?heat|turn|calienta|precalienta|pon|enciende)\b[^,]* (?:oven|horno)\b/i.test(p[0]) ? p[1] : p[0], max = 50; if (a.length <= max + 3) return a;
      const cuts = [...a.matchAll(/, | (?:and|until|y|hasta) /g)].map((m) => m.index).filter((i) => i >= 16 && i <= max); return a.slice(0, cuts.length ? cuts.at(-1) : a.lastIndexOf(" ", max)) + "\u2026";
    };
    let oven = 0, busy = 0; const list = w.jobs.map((j) => {
      const d = w.dishes[j.dish], on = Math.min(j.at + j.act, Math.max(0, busy > j.at && busy <= j.at + 2 ? j.at : busy, j.at + j.act - 15)); let pre = "";   // 15 minutes to heat up, but not while another dish still bakes (its last two minutes do not count)
      if (j.oven) busy = Math.max(busy, j.at + j.act + j.wait);
      if (j.oven && j.oven !== oven) { oven = j.oven; pre = `<li class="ov"><time>${B.clock(on)}</time><span>${f(T.ovenOn, { t: oven })}</span></li>`; }
      return [[on, 0, pre], [j.at, 1, `<li><time>${B.clock(j.at)}</time><i>${j.step + 1}</i><a class="dn" href="#p${at + 3 + j.dish}">${e(brief(d.name, w))}</a><span class="q">${e(cue(j.text))}</span><b>${time(j.act)}</b><small>${j.wait ? time(j.wait) : ""}</small></li>`]];
    }).flat().filter((x) => x[2]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]).join("");
    page("fit pl", `<h1>${T.plan}</h1><p class="lead">${T.planP}</p><div class="gan">${gantt(w)}<p class="leg"><span><i class="a"></i>${cap(T.you)}</span><span><i class="w"></i>${cap(T.alone)}</span>${w.jobs.some((j) => j.oven) ? `<span><i class="o"></i>${cap(T.oven)}</span>` : ""}</p></div>
      <ol class="mins"><li class="hd"><span></span><span></span><span></span><span></span><b>${T.colYou}</b><small>${T.colAlone}</small></li>${list}<li class="end"><time>${B.clock(w.total)}</time><span>${T.done}</span></li></ol>`, foot);
    // 4-6: the recipes
    for (const d of w.dishes) {
      const nofz = d.fz ? f(T.keeps, { m: d.fz < 45 ? T.month[0] : f(T.month[1], { n: Math.round(d.fz / 30) }) }) : T.nofz;
      const side = d.side.map((k) => B.sides.find((s) => s.k === k)).filter(Boolean);
      page("fit rec", `<div class="rh"><div><h1>${e(d.name)}</h1><p class="m">${time(d.total)}, ${f(T.hands, { t: time(d.hands) })}<br>${d.nu[3]} ${T.kcal}, ${d.nu[0]} g ${T.prot} ${T.per}</p></div>${artOf(d.art)}</div>
        <div class="rb"><div class="ing"><h2>${T.ing}</h2><ul>${d.ing.map((x) => `<li><b>${e(x.a[0])}</b><span>${e(x.name)}${x.a[1] ? ` <small>${e(x.a[1])}</small>` : ""}${x.eve ? `<i>${T.eve}</i>` : ""}</span></li>`).join("")}</ul></div>
        <div class="met"><h2>${T.method}</h2><ol>${d.steps.map((s, i) => `<li><b>${i + 1}</b><p>${e(s)}</p></li>`).join("")}</ol></div></div>
        <div class="eve"><div><ul class="bx">${d.box.map((b) => `<li>${dot(b.day)}<span>${T.day[b.day]}, ${b.lunch ? T.lunch.toLowerCase() : T.dinner}<small>${T[b.how]}</small></span></li>`).join("")}</ul><p class="small">${nofz}</p></div>
        <div><h2>${T.tonight}</h2><p>${e(d.eve)}</p>${d.serve ? `<p><b>${T.serve}:</b> ${e(d.serve[0].toLowerCase() + d.serve.slice(1))}.${side.length ? ` ${side.map((s) => f(T.sideAt, { x: e(s.name), p: pg(sideAt.get(s.k)) })).join("; ")}.` : ""}</p>` : ""}<p><b>${T.contains}:</b> ${d.al.length ? e(and(d.al.map((a) => T.al[a - 1].toLowerCase()))) : T.none}.${d.note ? " " + e(d.note) : ""}</p></div></div>`, foot);
    }
  };
  /** The afternoon to scale: a lane for each dish, dark = hands busy, light = the pot works alone, orange = oven. */
  const gantt = (w) => {
    const W = 168, L = 0, lane = 10.8, top = 6, k = (W - L) / w.total, H = top + lane * 3 + 1, x = (m) => (L + m * k).toFixed(2);
    const ticks = Array.from({ length: Math.floor(w.total / 30) + 1 }, (_, i) => i * 30).filter((m) => (w.total - m) * k > 10 || m === 0);
    let s = ticks.map((m) => `<path d="M${x(m)} ${top - 1}V${H}" stroke="#C6CBD1" stroke-width=".2"/><text x="${m ? x(m) : 0}" y="3.6" font-size="2.9" fill="#565B62"${m ? ' text-anchor="middle"' : ""}>${B.clock(m)}</text>`).join("") + `<text x="${W}" y="3.6" font-size="2.9" font-weight="700" text-anchor="end">${B.clock(w.total)}</text>`;
    w.dishes.forEach((d, i) => {
      const y = top + i * lane + 4.4, J = w.jobs.filter((j) => j.dish === i), h = 5;
      s += `<text x="0" y="${y - 1.1}" font-size="3.3" font-weight="600" font-stretch="75%" style="font-stretch:75%">${e(d.name)}</text>`;
      for (const j of [...J].sort((a, b) => !!a.oven - !!b.oven)) if (j.wait) s += j.oven ? `<rect x="${x(j.at + j.act)}" y="${y}" width="${(j.wait * k).toFixed(2)}" height="${h}" fill="#FBD9C5"/><rect x="${x(j.at + j.act)}" y="${y + h - .7}" width="${(j.wait * k).toFixed(2)}" height=".7" fill="#F47A3C"/>${j.wait * k > 11 ? `<text x="${x(j.at + j.act + j.wait / 2)}" y="${y + 3.2}" font-size="2.7" fill="#8A2D07" text-anchor="middle">${j.oven} °C</text>` : ""}` : `<rect x="${x(j.at + j.act)}" y="${y}" width="${(j.wait * k).toFixed(2)}" height="${h}" fill="#D5DADF"/>`;
      for (const j of J) { const wd = Math.max(.9, j.act * k - .25); s += `<rect x="${x(j.at)}" y="${y}" width="${wd.toFixed(2)}" height="${h}" fill="#1C1F23"/>${wd > 2.1 ? `<text x="${(L + j.at * k + wd / 2).toFixed(2)}" y="${y + 3.55}" font-size="3" font-weight="700" fill="#fff" text-anchor="middle">${j.step + 1}</text>` : ""}`; }
    });
    return `<svg viewBox="0 0 ${W} ${H}" font-family="Plex">${s}</svg>`;
  };

  if (some) { for (const w of year) if (some.includes(w.w)) { if (P.length % 2 === 0) P.length || P.push('<section class="pg r" id="p1"></section>'); week(w); } return wrap(P, arts, T.title, lang); }

  /* ---------- front ---------- */
  // a different drawing for every week: the rarest of its three dishes that is still free, then any food drawing left
  const count = {}, taken = new Set(); for (const w of year) for (const d of w.dishes) count[d.art] = (count[d.art] || 0) + 1;
  const spare = "bread cheese egg tagine noodle leaf rice pot burger porcini skewer bones baguette taco boule fish dumpling chili steamer meat olive grill quenelle roast vegplate gravlax soup sardines sauce wok knife bowlfood chickpea herb pizza pickle gyuvech smoker semi robata terrine tahdig empanada pan pineplate tapas aubergine pasta hotpot potjie seedloaf puree crawfish benedict toast chicken handi cloche burrata khachapuri board pheasant flatware".split(" ").filter((k) => existsSync(`tools/book/art/${k}.webp`));
  const pick = new Map([...year].sort((a, b) => Math.max(...b.dishes.map((d) => count[d.art])) - Math.max(...a.dishes.map((d) => count[d.art]))).reverse().map((w) => {
    const k = w.dishes.map((d) => d.art).sort((a, b) => count[a] - count[b]).find((a) => !taken.has(a)) || spare.find((a) => !taken.has(a)) || w.dishes[0].art; taken.add(k); return [w.w, k]; }));
  const TW = 7, TH = 4, X0 = 0, Y0 = 3; let n = 0, cells = "";
  for (let y = 0; y < 10; y++) for (let x = 0; x < 8; x++) {
    if (x === X0 && y === Y0) cells += `<div class="ti" style="grid-area:${Y0 + 1}/${X0 + 1}/span ${TH}/span ${TW}"><h1>${(cut ? T.coverShort : T.cover).join("<br>")}</h1><p>${cut ? T.subShort : T.sub}</p>${MARK}</div>`;
    if (x >= X0 && x < X0 + TW && y >= Y0 && y < Y0 + TH) continue;
    n++; const k = pick.get(n) || spare.find((a) => !taken.has(a)) || spare[n % spare.length]; taken.add(k);
    cells += `<div class="c${(x + y) % 2 ? " x" : ""}" style="grid-area:${y + 1}/${x + 1}">${artOf(k)}</div>`;
  }
  P.push(`<section class="pg cov" id="p1">${cells}</section>`);
  const title = cut ? T.titleShort : T.title;
  page("", `<div class="in imp">${T.imprint.map((x) => `<p>${f(x, { t: title, y: B.year })}</p>`).join("")}${B.final ? "" : `<p class="dr">${T.draft}</p>`}</div>`, null);
  page("", `<h1>${T.how}</h1><p class="lead">${T.howLead}</p><ol class="steps">${T.howS.map(([a, b], i) => `<li><b>${i + 1}</b><div><h2>${a}</h2><p>${b}</p></div></li>`).join("")}</ol><div class="two"><div><h2>${T.kit}</h2><ul>${T.kitL.map((x) => `<li>${x}</li>`).join("")}</ul></div><div><h2>${T.people}</h2>${T.peopleP.map((x) => `<p>${x}</p>`).join("")}</div></div>`, T.how);
  if (cut) page("four", `<h1>${T.four}</h1><p class="lead">${f(T.fourP, { y: B.year })}</p>${year.map((w) => `<section><p class="n">${w.w}</p><div><h2>${go(pageOf(w.w), e(w.name))}</h2><p class="small">${T.day[0]}, ${date(w.date)}. ${f(T.kitchen, { t: time(w.total) })}. ${cap(f(T.page, { n: pageOf(w.w) }))}</p><ul>${w.dishes.map((d, i) => `<li>${artOf(d.art)}<a href="#p${pageOf(w.w) + 3 + i}">${e(d.name)}</a></li>`).join("")}</ul></div></section>`).join("")}`, T.four);
  const half = 26, S = B.south.length;
  const yr = (a) => `<table class="yr"><thead><tr>${T.yearC.slice(0, S ? 5 : 4).map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${a.map((w, i) => `<tr${i && a[i - 1].date.getUTCMonth() !== w.date.getUTCMonth() ? ' class="q"' : ""}><td>${date(w.date, { day: "numeric", month: "short" })}</td><td>${w.w}</td><td><b>${go(pageOf(w.w), e(w.name))}</b><small>${e(w.what)}</small></td><td>${pageOf(w.w)}</td>${S ? `<td>${B.south[w.w - 1]}</td>` : ""}</tr>`).join("")}</tbody></table>`;
  if (!cut) page("yrp", `<h1>${T.year}</h1><p class="lead">${f(T.yearP, { y: B.year })}</p>${yr(year.slice(0, half))}`, T.year);
  if (!cut) page("yrp", `${yr(year.slice(half))}${S ? `<div style="margin-top:auto"><h2>${T.southH}</h2><p class="lead">${T.southP}</p></div>` : ""}`, T.year);
  page("", `<h1>${T.keep}</h1><p class="lead">${T.keepLead}</p><ul class="krow">${T.keepS.map(([a, b]) => `<li><h2>${a}</h2>${b}</li>`).join("")}</ul><div style="margin-top:auto"><table><thead><tr>${T.keepT.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${T.keepR.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table><p class="small" style="margin-top:2.5mm">${T.keepSrc}</p></div>`, T.keep);
  if (!cut) page("", measures(), T.measure);
  if (P.length !== FRONT) throw new Error(`front has ${P.length} pages, not ${FRONT}`);
  function measures() { return `<h1>${T.measure}</h1><p class="lead">${T.measureP}</p><div class="cols2"><table><tbody>${T.mT.map((r) => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join("")}</tbody></table><table><thead><tr>${T.ovenT.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${T.ovenR.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div><div style="margin-top:9mm"><h2>${T.words}</h2><div class="cols2" style="margin-top:2mm">${[0, 1].map((c) => `<table><tbody>${T.wordsL.filter((_, i) => i % 2 === c).map((r) => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td></tr>`).join("")}</tbody></table>`).join("")}</div></div>`; }

  year.forEach(week);

  /* ---------- back ---------- */
  for (let i = 0; i < B.sides.length; i += i ? 6 : 4) page("sides", `${i ? "" : `<h1>${T.sides}</h1><p class="lead" style="margin-bottom:5mm">${T.sidesP}</p>`}<ul class="sd">${B.sides.slice(i, i + (i ? 6 : 4)).map((s) => `<li><div class="sh"><div><h2>${e(s.name)}</h2><p class="small">${time(s.total)}, ${s.nu[3]} ${T.kcal} ${T.per}</p></div>${artOf(s.art)}</div><p class="i">${s.ing.map((x) => `${e(x.name)} ${e(x.a[0])}${x.a[1] ? ` (${e(x.a[1])})` : ""}`).join(", ")}</p><ol>${s.steps.map((x) => `<li>${e(x)}</li>`).join("")}</ol>${s.al.length ? `<p class="small">${T.contains}: ${e(and(s.al.map((a) => T.al[a - 1].toLowerCase())))}.</p>` : ""}</li>`).join("")}</ul>`, T.sides);
  if (cut) page("", measures(), T.measure); else flow("idx", T.dishes, T.marksP, lists());
  flow("idx", T.index, T.indexP, products());
  function all() { const by = new Map(); for (const w of year) w.dishes.forEach((d, i) => by.set(d.id, { d, p: pageOf(w.w) + 3 + i })); return [...by.values()].sort((a, b) => a.d.name.localeCompare(b.d.name, lang)); }
  function lists() {
    const row = ({ d, p }) => { const m = [d.dt === 2 ? T.mk.v : d.dt === 1 ? T.mk.m : "", d.al.includes(1) ? "" : T.mk.g, d.al.includes(7) ? "" : d.dt === 2 ? "" : T.mk.d].filter(Boolean).join(", "); return `<p><span>${go(p, e(d.name))}${m ? ` <span class="k">${m}</span>` : ""}</span><b>${p}</b></p>`; };
    let c = ""; return all().map((x) => { const q = x.d.name[0].normalize("NFD")[0].toUpperCase(), h = q !== c ? `<h3>${(c = q)}</h3>` : ""; return `<section>${h}${row(x)}</section>`; });
  }
  function products() {
    const M = new Map(); for (const { d, p } of all()) for (const x of d.ing) { if (x.home || x.sec > (cut ? 3 : 5)) continue; const k = x.key, o = M.get(k) || M.set(k, { name: x.name.replace(/, .*$| \(.*\)$/, ""), at: new Map() }).get(k); if (x.name.length < o.name.length) o.name = x.name.replace(/, .*$| \(.*\)$/, ""); o.at.set(d.id, [d.name, p]); }
    // two products can share one name in Spanish: one heading, dishes in the order of the book
    const N = new Map(); for (const o of M.values()) { const n = N.get(o.name); if (n) n.at = new Map([...n.at, ...o.at].sort((x, y) => x[1][1] - y[1][1])); else N.set(o.name, o); }
    return [...N.values()].filter((o) => o.at.size <= (cut ? 5 : 24)).sort((a, b) => a.name.localeCompare(b.name, lang)).map((o) => `<section><h3>${e(o.name)}</h3>${[...o.at.values()].map(([a, p]) => `<p><span>${go(p, e(a))}</span><b>${p}</b></p>`).join("")}</section>`);
  }
  /** Lists longer than a page: the browser moves what does not fit to the next one (see fit()). */
  function flow(cls, h, p, items) { page("flow", `<h1>${h}</h1><p class="lead">${p}</p><div class="${cls}">${items.join("")}</div>`, h); }
  if (cut) page("end", `<h1>${T.shortEnd}</h1><p class="lead">${T.shortEndP}</p><p class="lead" style="margin-top:8mm">${T.appP}</p><p class="u">${T.appU}</p><p class="lead">${T.appM}</p><div class="g">${["tagine", "leaf", "grill", "pasta", "porcini", "fish", "herb", "hotpot"].map((k) => `<div>${artOf(k)}</div>`).join("")}</div>${MARK}`, null);
  else page("end", `<h1>${T.app}</h1><p class="lead">${T.appP}</p><p class="u">${T.appU}</p><p class="lead">${T.appM}</p><div class="g">${["tagine", "leaf", "grill", "pasta", "porcini", "fish", "herb", "hotpot"].map((k) => `<div>${artOf(k)}</div>`).join("")}</div>${MARK}`, null);
  return wrap(P, arts, title, lang);
}
const wrap = (P, arts, title, lang) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${title}</title><style>${FONTS}${readFileSync("tools/book/book.css", "utf8")}</style></head><body>${P.join("\n")}<script type="application/json" id="arts">${JSON.stringify(Object.fromEntries([...arts].map((k) => [k, b64(`tools/book/art/${k}.webp`, "image/webp")])))}</script></body></html>`;

/** In the page: pictures in, long lists over pages, the biggest type that fits, then a report of everything that sticks out. */
async function fit(N) {
  const A = JSON.parse(document.getElementById("arts").textContent), bad = [];
  // drawings go in as small JPEGs on white, which keeps the file a third of the size; on tinted squares they are multiplied (book.css)
  for (const k in A) { const i = new Image(), c = document.createElement("canvas"); i.src = A[k]; await i.decode(); c.width = c.height = Math.min(500, i.width); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 500, 500); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height); A[k] = c.toDataURL("image/jpeg", .86); }
  await Promise.all([...document.querySelectorAll("img[class^=i-]")].map((i) => { i.src = A[i.className.slice(2)]; return i.decode(); })); await document.fonts.ready;
  const over = (el) => el.scrollHeight - el.clientHeight > 1 || (!el.closest(".wk") && el.scrollWidth - el.clientWidth > 1);
  // index pages: move whole entries on until the columns fit
  for (const p of [...document.querySelectorAll(".pg.flow")]) {
    let cur = p; for (;;) {
      const box = cur.querySelector(".idx"); if (!over(box)) break;
      const nx = cur.cloneNode(true); nx.querySelector("h1")?.remove(); nx.querySelector(".lead")?.remove(); const nb = nx.querySelector(".idx"); nb.innerHTML = ""; nb.style.marginTop = 0;
      const r = box.getBoundingClientRect(), S = [...box.children]; let i = S.findIndex((s) => s.getBoundingClientRect().right > r.right + 2 || [...s.children].some((c) => c.getBoundingClientRect().left >= r.right)); if (i < 1) { bad.push("index does not move"); break; }
      S.slice(i).forEach((s) => nb.append(s)); cur.after(nx); cur = nx;
    }
  }
  // a printed book has an even number of pages
  const all = document.querySelectorAll(".pg"); if (all.length % 2 && document.querySelector(".cov")) { const n = all[2].cloneNode(true), z = all[all.length - 1]; n.className = "pg notes"; n.querySelector(".in").innerHTML = `<h1>${N}</h1><div class="nt"></div>`; n.querySelector(".foot span").textContent = N; z.before(n); }
  // a back page can now be odd or even: number and side again
  document.querySelectorAll(".pg").forEach((p, i) => { p.id = "p" + (i + 1); p.classList.toggle("r", i % 2 === 0); p.classList.toggle("l", i % 2 === 1); const b = p.querySelector(".foot b"); if (b) b.textContent = i + 1; });
  const ti = document.querySelector(".cov .ti"); if (ti) { const h = ti.querySelector("h1"); for (let s = 104; s > 60; s--) { h.style.fontSize = s + "pt"; if (h.getClientRects()[0].height < s / .75 * .84 * 2.2 && !over(ti)) break; } if (over(ti)) bad.push("cover title"); }
  const sizes = {};
  for (const p of document.querySelectorAll(".pg.fit")) {
    const inn = p.querySelector(".in"), kids = () => over(inn) || [...inn.querySelectorAll(".rb,.lst,.mins")].some(over);
    // a recipe with a long list of ingredients: the list gets up to 1.8 pt smaller than the method
    const rec = p.classList.contains("rec"); let fs = rec ? 11.8 : 11;
    find: for (; fs >= 8.6; fs -= .2) { p.style.setProperty("--fs", fs.toFixed(1) + "pt"); for (const d of rec ? [0, .6, 1.2, 1.8] : [0]) { if (fs - d < 9 && d) break; p.style.setProperty("--fi", (fs - d).toFixed(1) + "pt"); if (!kids()) break find; } }
    if (fs < 8.6) bad.push(`${p.id}: does not fit`); (sizes[fs.toFixed(1)] ||= []).push(p.id);
  }
  // cooking plan: the name column is as wide as its longest name (54 mm at most), and what is still too long loses whole words, never half of one
  const loose = /[\s,;:.(]+$|\s(?:the|a|an|and|or|in|into|on|of|for|to|with|until|about|el|la|los|las|un|una|y|o|en|de|del|al|a|con|para|por|hasta|unos|unas|[\d.,]+)$/i;
  for (const p of document.querySelectorAll(".pg.pl")) {
    const D = [...p.querySelectorAll(".dn")], mm = 96 / 25.4; p.style.setProperty("--dn", "10mm"); const wide = () => Math.max(...D.map((d) => d.scrollWidth)) / mm + .5, set = (w) => p.style.setProperty("--dn", w.toFixed(1) + "mm"); set(Math.min(56, wide()));
    for (const t of [...D, ...p.querySelectorAll(".q")]) { if (t.matches(".q") && !p.dataset.n) { p.dataset.n = 1; set(10); set(Math.min(56, wide())); }
      let s = t.textContent; while (t.scrollWidth > t.clientWidth && s.includes(" ")) { s = s.slice(0, s.lastIndexOf(" ")); while (loose.test(s)) s = s.replace(loose, ""); t.textContent = s + "\u2026"; } }
    if (over(p.querySelector(".mins"))) bad.push(`${p.id}: plan`);
  }
  // a long name on a ticket gets smaller type
  for (const t of document.querySelectorAll(".tk")) { const h = t.querySelector("h2"); for (let s = 13.2; s > 10.6 && t.querySelector(".t").getBoundingClientRect().bottom > t.getBoundingClientRect().bottom - 8; s -= .4) h.style.fontSize = s + "pt"; }
  for (const p of document.querySelectorAll(".pg")) {
    const R = p.getBoundingClientRect(), inn = p.querySelector(".in"); if (inn && over(inn)) bad.push(`${p.id}: too much on the page (${inn.scrollHeight - inn.clientHeight} px down, ${inn.scrollWidth - inn.clientWidth} px across)`);
    for (const t of p.querySelectorAll(".tk")) if (t.scrollHeight - t.clientHeight > 9 || t.querySelector(".t").getBoundingClientRect().bottom > t.getBoundingClientRect().bottom) bad.push(`${p.id}: ticket "${t.querySelector("h2").textContent}"`);
    const w = p.querySelector(".wtop"); if (w && w.firstElementChild.getBoundingClientRect().top < R.top + 30) bad.push(`${p.id}: title too tall`);
    const a = p.querySelector(".days"), z = p.querySelector(".aft"); if (a && z.getBoundingClientRect().top - a.getBoundingClientRect().bottom < 8) bad.push(`${p.id}: evenings touch the text below`);
  }
  // no two texts of one line on top of each other
  for (const b of document.querySelectorAll(".ing b, .lst li b, .hm li b, .mins .q")) { const n = b.matches(".ing b, .q") ? b.nextElementSibling : b.previousElementSibling, B = b.getBoundingClientRect(), N = n.getBoundingClientRect(); if (Math.min(B.right, N.right) - Math.max(B.left, N.left) > 1 || b.scrollWidth - b.clientWidth > 1 && b.clientWidth) bad.push(`${b.closest(".pg").id}: "${b.textContent}" touches "${n.textContent}"`); }
  // links point at pages that exist
  if (document.querySelector(".cov")) for (const a of document.querySelectorAll('a[href^="#"]')) if (!document.getElementById(a.getAttribute("href").slice(1))) bad.push("dead link " + a.getAttribute("href"));
  return { bad, sizes, pages: document.querySelectorAll(".pg").length };
}

const { chromium } = createRequire(existsSync("/opt/node-tools") ? "/opt/node-tools/x.js" : import.meta.url)("playwright");
const br = await chromium.launch(); mkdirSync(out, { recursive: true }); let failed = false;
await Promise.all(langs.map(async (lang) => {
  const T = TEXT[lang], B = await load({ lang, only: short || 0 }), name = short ? `${short}-${T.file.replace(/^52-/, "")}` : T.file + (some ? "-sample" : "");
  const p = await br.newPage({ viewport: { width: 768, height: 960 }, deviceScaleFactor: 1.5 }); await p.setContent(html(B, lang)); await p.emulateMedia({ media: "print" });
  const r = await p.evaluate(fit, T.notes); console.log(`${lang}: ${r.pages} pages; type size: ${Object.entries(r.sizes).sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}pt ×${v.length}${v.length < 4 ? " (" + v.join(" ") + ")" : ""}`).join(", ")}`);
  if (r.bad.length) { failed = true; console.error(r.bad.slice(0, 40).join("\n")); }
  if (shots) { mkdirSync(shots, { recursive: true }); let i = 0; for (const s of await p.locator(".pg").all()) await s.screenshot({ path: `${shots}/${lang}-${String(++i).padStart(3, "0")}.jpg`, type: "jpeg", quality: 85 }); }
  await p.pdf({ path: `${out}/${name}.pdf`, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true }); console.log(`${out}/${name}.pdf`);
}));
await br.close(); if (failed) process.exitCode = 1;
