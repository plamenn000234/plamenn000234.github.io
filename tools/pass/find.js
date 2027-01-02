// One matcher for every search box: the header, the home page and /search/. The word table and the rows come from q.json (tools/site_find.py).
(function () {
  var lang = document.documentElement.lang, T = [], V = null;
  var SAY = { en: ["Nothing has all of these words.", "Results for", "The closest:"], es: ["Nada tiene todas estas palabras.", "Resultados para", "Lo más parecido:"], de: ["Kein Treffer mit allen Wörtern.", "Ergebnisse für", "Am nächsten:"] }[lang] || [];
  var STOP = /^(and|with|the|of|an?|in|for|to|my|is|are|do|does|can|i|what|con|de|del|la|el|los|las|y|un|una|para|en|und|mit|der|die|das|ein|eine|fur|por|pro|tonight|today|hoy|heute)$/;
  // no card has "easy" or "air fryer" in it, and a question is more than its subject: with no answer the search runs again without such words
  var FILL = / (air ?fryer|slow ?cooker|crock ?pot|instant ?pot|sheet ?pan|one ?pot|one ?pan|easy|quick|fast|simple|healthy|cheap|best|homemade|leftovers?|recipes?|dinners?|lunch(es)?|meals?|weeknight|ideas?|how|long|much|many|when|which|make|cook(ed|ing)?|keep|people|guests|for two|freidora( de aire)?|olla lenta|al horno|facil(es)?|rapid[oa]s?|san[oa]s?|saludables?|barat[oa]s?|caser[oa]s?|recetas?|cenas?|comidas?|como|cuant[oa]s?|hacer|cocinar|rezepte?|einfach(e|es)?|schnell(e|es)?|gesund(e|es)?|wie|viel|lange|kochen|machen)(?= )/g;

  function norm(t) {
    t = String(t).toLowerCase();
    if (/[^\x00-\x7f]/.test(t)) t = t.normalize("NFD").replace(/[\u0300-\u036f\u2019]/g, "").replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/ø/g, "o");
    return t.replace(/'/g, "").replace(/[^a-z0-9%]+/g, " ").trim();
  }
  function own(w) {  // "tomatoes" also finds "tomato", "berries" finds "berry"
    return w.length < 5 || !/s$/.test(w) || /(ss|us|is)$/.test(w) ? [w] : /ies$/.test(w) ? [w, w.slice(0, -3) + "y"] : /(oes|ches|shes)$/.test(w) ? [w, w.slice(0, -2)] : [w, w.slice(0, -1)];
  }
  // the query as groups of words, one word of each group is enough: "ground beef" = minced beef or beef mince
  function groups(q) {
    var g = [], w, b;
    q = " " + q + " ";
    T.forEach(function (r) { q = q.replace(r[0], r[3] || function (m) { g.push(r[4] || own(m.trim()).concat(r[1])); return ""; }); });
    w = q.split(" ").filter(Boolean); b = w.filter(function (x) { return !STOP.test(x); });
    (b.length || g.length ? b : w).forEach(function (x) { g.push(own(x)); });
    return g;
  }
  // "ham" must start a word, or it finds champagne, "rice" finds price, "sage" finds sausage; the few short words that end others may stand inside (pancake, cornflour).
  // 5 is a whole word, or it finds week 50
  var IN = /^(cake|fish|nut|berry|dough|bread|sauce|cream|milk|flour|steak|beans|corn|suppe|salat|torte|fisch)s?$/;
  function has(h, a) { return /^\d+$/.test(a) ? h.indexOf(" " + a + " ") >= 0 : h.indexOf((a.length < 6 && !IN.test(a) ? " " : "") + a) >= 0; }
  function any(h, g, start) { for (var i = 0; i < g.length; i++) if (has(h, (start ? " " : "") + g[i])) return true; return false; }
  function all(h, G, start) { for (var i = 0; i < G.length; i++) if (!any(h, G[i], start)) return false; return true; }
  function at(n, a) { var i = n.indexOf(" " + a), w = n.indexOf(" " + a + " "); return w == 0 ? 0 : i == 0 ? 1 : w > 0 ? 2 : i > 0 ? 3 : 9; }  // where the name has it: as the first word, inside, not at all
  function rank(n, q, G) {
    var r = at(n, q);
    if (G.length == 1) G[0].forEach(function (a) { r = Math.min(r, at(n, a)); });
    return r < 9 ? r : all(n, G, 1) ? 4 : all(n, G) ? 5 : any(n, G[0]) ? 6 : 7;
  }
  function pick(list, q, G) {
    var o = [];
    for (var k = 0; k < list.length; k++) if (all(list[k][1], G)) o.push([rank(list[k][2], q, G), k]);
    o.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    // "chicken soup": with soups of that name to show, a week or an article that only mentions one stays out
    if (o.length && o[0][0] < 6) o = o.filter(function (z) { return z[0] < 6 || !/^\/(es\/|de\/)?meal-prep\//.test(list[z[1]][0][2]); });
    return o.map(function (z) { return list[z[1]][0]; });
  }
  // one letter wrong, missing, extra or swapped; two in a word of eight letters or more
  function near(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    var p = [], c = [], d, i, j;
    for (j = 0; j <= b.length; j++) c[j] = j;
    for (i = 1; i <= a.length; i++) {
      d = p; p = c; c = [i];
      for (j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1]) c[j] = Math.min(c[j], d[j - 2] + 1);
      }
    }
    return c[b.length];
  }
  function spell(q, lists) {
    if (!V) {
      V = {};
      lists.forEach(function (l) { l.forEach(function (x) { x[2].split(" ").forEach(function (w) { if (w.length > 3) V[w] = (V[w] || 0) + 1; }); }); });
      T.forEach(function (r) { r[2].split(/[| ]/).forEach(function (w) { if (w.length > 3) V[w] = (V[w] || 0) + 1; }); });
    }
    return q.split(" ").map(function (w) {
      if (w.length < 4 || V[w] || STOP.test(w) || /\d/.test(w) || lists.some(function (l) { return l.some(function (x) { return has(x[1], w); }); })) return w;
      var max = w.length > 7 ? 2 : 1, best = w, bd = 9, v, d;
      for (v in V) if (v[0] == w[0] || v[1] == w[1]) { d = near(w, v, max); if (d <= max && (d < bd || d == bd && V[v] > V[best])) { bd = d; best = v; } }
      return best;
    }).join(" ");
  }
  function some(list, G) {  // the rows with the most of the words, at least half of them
    var o = [], top = Math.max(1, Math.ceil(G.length / 2));
    list.forEach(function (x, k) { var n = 0; G.forEach(function (g) { if (any(x[1], g)) n++; }); if (n > top) { top = n; o = []; } if (n == top) o.push([rank(x[2], "\n", G), k]); });
    return { n: top, o: o.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (z) { return list[z[1]][0]; }) };
  }
  // calculators, lists and home recipes: no kind takes all the places while another one waits
  function mix(l, n) {
    var cap = Math.max(1, n >> 1), seen = {}, a = [], b = [];
    l.forEach(function (x) { seen[x[1]] = (seen[x[1]] || 0) + 1; (seen[x[1]] > cap ? b : a).push(x); });
    return a.concat(b).slice(0, n);
  }
  function quote(q) { return " \u201c" + q + "\u201d"; }

  var F = window.tqFind = function (q, idx, xs, nx, nr) {
    q = norm(q);
    var said = "", ex = [], hit = [], G;
    function run(t) { var g = groups(t); if (!g.length) return; var h = pick(idx, t, g), e = pick(xs, t, g); if (h.length) hit = h; if (!ex.length) ex = e; return h.length + e.length; }
    if (q) run(q);
    if (q && !hit.length) {
      var was = ex.length, less = (" " + q + " ").replace(FILL, "").trim();
      if (less.length > 1 && less != q && run(less)) said = SAY[0] + " " + SAY[1] + quote(less);
      if (!hit.length && !ex.length) {
        var fix = spell(q, [idx, xs]);
        if (fix != q) { if (!run(fix)) { less = (" " + fix + " ").replace(FILL, "").trim(); if (less.length > 1 && run(less)) fix = less; } if (hit.length + ex.length) said = SAY[1] + quote(fix); }
      }
      if (!hit.length && !ex.length && less.length > 1 && (G = groups(less)).length > 1) {
        var a = some(idx, G), b = some(xs, G);
        if (a.n >= b.n) hit = a.o; if (b.n >= a.n) ex = b.o;
        if (hit.length + ex.length) said = SAY[0] + " " + SAY[2];
      }
      if (was) said = "";
    }
    return { ex: mix(ex, nx), hit: hit.slice(0, nr), tot: hit.length, said: said };
  };
  F.row = function (x, text, name) { return [x, " " + norm(text) + " ", " " + norm(name) + " "]; };
  F.table = function (j) {
    j.r.forEach(function (x) { x.i = j.d[x.pop()]; if (x[2][0] == "-") x[2] = F.slug(x[0]) + x[2]; });
    (j.x || []).concat(j.de || []).forEach(function (x) { if (x.length > 4) x.i = j.d[x[4]]; });
    T = (j.s[lang] || j.s.en || []).map(function (r) { return [new RegExp(" (?:" + r[0] + ")(?:e?s)?(?= )", "g"), r[1].split("|"), r[0], r[1][0] == "=" && " " + r[1].slice(1), r[1][0] == "!" && r[1].slice(1).split("|").map(function (w) { return w + " "; })]; }); V = null;
  };
  // the small drawing of a row
  F.pic = function (x) { return x.i ? '<img src="/img/' + (x.i.indexOf("t-") ? "dish/" + x.i : "tool/" + x.i.slice(2)) + '.webp" alt="" width="48" height="48" loading="lazy" decoding="async">' : ""; };
  F.slug = function (t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  // q.json as two lists: the tech cards, and everything else (home recipes, weeks, calculators, pages)
  F.load = function (j) {
    F.table(j);
    return [j.r.map(function (x) { x[2] = j.p + x[2] + "/"; x[3] = j.c[x[3]]; return F.row(x, x[0] + " " + x[1] + " " + x[3] + " " + x[5], x[0]); }),
      (j[lang] || []).concat(j.x || []).map(function (x) { return F.row(x, x[0] + " " + x[1] + " " + (x[3] || ""), x[0]); })];
  };
})();
