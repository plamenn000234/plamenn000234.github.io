// Home recipes and weeks in English for a kitchen in the US: cups, ounces, pounds, inches, °F first, and the names a US shop uses.
// The page is written in grams and British English; this file only changes what is shown. WORDS comes from the app (app/src/core/usWords.ts)
// at build time, the rules for numbers follow app/src/core/region.ts and home.ts. cook.js asks tqUS.amt() for every amount it paints.
(function () {
  var D = document, WORDS = /*WORDS*/[], on = false, KEY = "tq-us", kept = [];
  var FR = [[0, ""], [.25, "¼"], [1 / 3, "⅓"], [.5, "½"], [2 / 3, "⅔"], [.75, "¾"], [1, ""]], VAL = { "½": .5, "¼": .25, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3 };
  function frac(v, step) {  // step .5: halves only; without it quarters and thirds, as measuring cups have them
    if (step) v = Math.max(step, Math.round(v / step) * step);
    var w = Math.floor(v + 1e-6), r = v - w, f = FR.reduce(function (a, b) { return Math.abs(b[0] - r) < Math.abs(a[0] - r) ? b : a; });
    if (f[0] == 1) w++; if (!w && !f[1]) return "¼";
    return (w || !f[1] ? w : "") + f[1];
  }
  function inch(cm) { var q = Math.max(1, Math.round(cm / 2.54 * 4)), w = Math.floor(q / 4); return (w || !(q % 4) ? w : "") + ["", "¼", "½", "¾"][q % 4]; }
  function weight(g, up) {
    if (g >= 453.6) return Math.round(g / 453.592 * 10 + (up ? .4 : 0)) / 10 + " lb";
    var oz = g / 28.3495;
    return g >= 28 ? frac(up ? Math.ceil(oz * 2 - .2) / 2 : oz, .5) + " oz" : g >= 6 ? frac(Math.round(oz * 4) / 4) + " oz" : "";
  }
  function volume(ml) {
    var a = ml < 55 ? [frac(ml / 15, .5), "tbsp"] : ml < 1900 ? [frac(ml / 240), "cup"] : [frac(ml / 946, .5), "quart"];
    return a[0] + " " + a[1] + (a[1] == "tbsp" || /^(1|½|¼|¾|⅓|⅔)$/.test(a[0]) ? "" : "s");
  }
  function num(s) { return parseFloat(s.replace(/,(?=\d{3})/g, "").replace(",", ".")); }
  function conv(v, u, up) { return u == "g" ? weight(v, up) : u == "kg" ? weight(v * 1000, up) : u == "cm" ? inch(v) + " in" : volume(u == "l" ? v * 1000 : v); }
  // "600 g" becomes ["1.3 lb", "600 g"], "10 tbsp" with "150 g" ["⅔ cup", "5½ oz"], "3 (390 g)" ["3 (14 oz)", ""]
  function amt(m, g, buy) {
    var x = m.replace(/\u00a0/g, " ").trim(), a, w = g && (a = g.match(/^([\d.,]+)\s(k?g)$/)) ? num(a[1]) * (a[2] == "kg" ? 1000 : 1) : 0;
    if ((a = x.match(/^([\d.,]+) (g|kg|ml|l|cm)$/))) { var c = conv(num(a[1]), a[2], buy); return c ? [c, g || (buy ? "" : x)] : [x, g]; }
    if ((a = x.match(/^(.*\()([\d.,]+) (k?g)\)$/))) { var d = conv(num(a[2]), a[3], 1); return [d ? a[1] + d + ")" : x, g]; }
    if ((a = x.match(/^(\d+)([½¼¾⅓⅔])? tbsp$/)) && +a[1] + (VAL[a[2]] || 0) > 8) x = volume((+a[1] + (VAL[a[2]] || 0)) * 15);
    return [x, w >= 28 ? weight(w) : g];
  }
  var KNOWN = { 75: 165, 5: 40 };  // the two numbers a US cook has on the thermometer and on the fridge
  function f(c) { if (KNOWN[c]) return KNOWN[c]; return Math.round(num(c.replace("−", "-")) * 9 / 5 + 32); }
  function text(t, step) {
    var s = t.replace(/\u00a0/g, " ").replace(/−(?=\d)/g, "-").replace(/\bsoup and chilli\b/g, "soup and chili");
    s = WORDS.reduce(function (a, w) {
      return a.replace(w[0], function (m) {
        var g = arguments, r = w[1].replace(/\$(\d)/g, function (_, i) { return g[+i] || ""; }).replace(/^(ground|strained) (Beef|Turkey|Lamb|Pork|Chicken)/, function (_, x, y) { return x + " " + y.toLowerCase(); });
        return /^[A-Z]/.test(m) ? r[0].toUpperCase() + r.slice(1) : r;
      });
    }, s);
    s = s.replace(/(-?\d+)(?:( ?(?:–|to) ?)(-?\d+))? ?°C(?! ?[(/])/g, function (m, a, j, b) {  // oven dials go in steps of 25 °F
      var h = function (c) { return +c >= 140 ? Math.round(f(c) / 25) * 25 : f(c); };
      return h(a) + (b ? (/to/.test(j) ? " to " : "–") + h(b) : "") + " °F (" + m + ")";
    });
    s = s.replace(/(\d+) × (\d+) cm\b/g, function (m, a, b) { return Math.round(a / 2.54) + " × " + Math.round(b / 2.54) + " in (" + m + ")"; })
      .replace(/(^|[^\d×] |[(])(\d+(?:[.,]\d+)?)(?:( to |–)(\d+))? cm\b/g, function (m, p, a, j, b) { return p + inch(num(a)) + (b ? j + inch(+b) : "") + " in (" + m.slice(p.length) + ")"; })
      .replace(/(?:(\d+)–)?(\d+) mm\b/g, function (m, a, b) { return (+b < 5 ? "⅛" : inch(b / 10)) + " in (" + m + ")"; });
    if (step) s = s.replace(/(\d+(?:[.,]\d+)?)(?:–(\d+(?:[.,]\d+)?))? (g|kg|ml|l)\b(?! (?:of )?(?:protein|fat|carb))/g, function (m, a, b, u) { var y = conv(num(b || a), u), x = b && conv(num(a), u); return y ? (x && x != y ? x + " to " : "") + y + " (" + m + ")" : m; });
    return s.replace(/\b([Aa]) (?=(?:8|11|18)\b)/g, "$1n ").replace(/-(?=\d+ ?°)/g, "−").replace(/([\d¼½¾⅓⅔⅛]) (?=°[CF]|(?:g|kg|ml|cm|mm|in|oz|lb|cups?|tbsp|tsp|min|h)\b)/g, "$1\u00a0");
  }
  function beside(t) {  // "75 °C" becomes "75 °C (165 °F)", "0–4 °C" "0–4 °C (32–39 °F)"
    return t.replace(/([-−]?\d+(?:[.,]\d+)?)(?:(\s*(?:–|to)\s*)([-−]?\d+(?:[.,]\d+)?))?\s*°C(?!\s*\(\s*[-−]?\d+[^)]*°F)/g, function (m, a, j, b) { return m + " (" + (f(a) + (b ? (/to/.test(j) ? " to " : "–") + f(b) : "") + " °F)").replace(/-(?=\d)/g, "−"); });
  }
  function nodes() {
    var main = D.querySelector("main"), w = D.createTreeWalker(main, 4), n;
    while ((n = w.nextNode())) {
      var p = n.parentElement;
      if (!n.nodeValue.trim() || p.closest("script,style,.seg,.segr,.ponly,.hi b,.buy li b")) continue;
      var step = !!p.closest(".hone ol,.hdish ol,.mins,[data-eve]"), t = text(n.nodeValue, step);
      if (t.replace(/\u00a0/g, " ") != n.nodeValue.replace(/\u00a0/g, " ")) kept.push([n, n.nodeValue, t]);
    }
  }
  function show() { kept.forEach(function (k) { k[0].nodeValue = k[on ? 2 : 1]; }); if (U.paint) U.paint(); all(function (b) { b.setAttribute("aria-pressed", (b.value == "us") == on); }); }
  function all(fn) { [].forEach.call(D.querySelectorAll(".nu button"), fn); }
  /*ISUS*/
  var U = window.tqUS = { amt: amt, text: text, on: function () { return on; }, paint: null };
  // a tech card stays in grams: ounces and °F stand beside them. cook.js loads this file there only for a reader in the US
  var card = D.querySelector("#ing table.ing");
  if (card) {
    var px = D.getElementById("px"), note = D.createElement("p"), btn = D.createElement("button"), lines = [];
    var w = D.createTreeWalker(D.getElementById("met"), 4), n;
    while ((n = w.nextNode())) if (/°C/.test(n.nodeValue)) lines.push([n, n.nodeValue, beside(n.nodeValue)]);
    var oz = function (g) { return g < 28 ? "" : (g >= 453.6 ? (Math.round(g / 45.3592) / 10).toLocaleString("en") + " lb" : Math.round(g / 2.83495) / 10 + " oz"); };
    var put = function () {
      window.tqOz = on ? oz : null;
      lines.forEach(function (l) { l[0].nodeValue = l[on ? 2 : 1]; });
      [].forEach.call(D.querySelectorAll("[data-g]"), function (c) { if (on) c.dataset.oz = oz(+c.dataset.g * px.value / px.dataset.n); else delete c.dataset.oz; });
      btn.textContent = on ? "Show grams and °C only" : "Show ounces and °F too";
    };
    note.className = "np usn"; btn.type = "button"; btn.className = "btn"; note.appendChild(btn);
    [].slice.call(D.querySelectorAll("#ing table.ing")).pop().after(note);
    btn.addEventListener("click", function () { on = !on; try { localStorage.setItem(KEY, on ? 1 : 0); } catch (e) {} put(); if (window.tq1) tq1("site:us"); });
    on = true; try { on = localStorage.getItem(KEY) != "0"; } catch (e) {}
    put(); return;
  }
  if (!D.querySelector(".nu")) return;
  all(function (b) { b.addEventListener("click", function () { on = b.value == "us"; try { localStorage.setItem(KEY, on ? 1 : 0); } catch (e) {} show(); if (window.tq1) tq1("site:us"); }); });
  var was = null; try { was = localStorage.getItem(KEY); } catch (e) {}
  on = was == null ? isUS() : was == "1"; nodes(); U.start = show;
})();
