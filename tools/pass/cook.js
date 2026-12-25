// Recipe and week pages: tick what is on the board, amounts for another number of people, and cook mode:
// one step in large letters, timers read from the text of the step, the screen stays on.
(function () {
  var D = document, H = D.documentElement, es = H.lang == "es", all = function (q, r) { return [].slice.call((r || D).querySelectorAll(q)); };
  var W = es
    ? { cook: "Modo cocina", step: "Paso {a} de {b}", next: "Siguiente", back: "Atrás", end: "Terminar", close: "Salir del modo cocina", ing: "Ingredientes", start: "Temporizador: {t}", stop: "Quitar el temporizador del paso {n}", over: "Listo", done: "Hecho. Que aproveche.", run: "Paso {n}", back2: "Volver a la receta", again: "Seguir en el paso {n}" }
    : { cook: "Cook mode", step: "Step {a} of {b}", next: "Next step", back: "Back", end: "Finish", close: "Leave cook mode", ing: "Ingredients", start: "Start {t} timer", stop: "Remove the timer of step {n}", over: "Time is up", done: "Done. Enjoy it.", run: "Step {n}", back2: "Back to the recipe", again: "Go on at step {n}" };
  var say = function (k, o) { return W[k].replace(/\{(\w)\}/g, function (_, x) { return o[x]; }); };
  function el(tag, cls, text) { var x = D.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; }

  /* 1. tick the ingredients: the whole row is the target */
  all("table.ing tr:not(.y), .hi:not(.alt) li, .buy li").forEach(function (r) {
    var c = r.firstElementChild, l = el("label", "tick"), i = el("input"), s = el("span"); i.type = "checkbox";
    while (c.firstChild) s.appendChild(c.firstChild);
    l.append(i, s); c.appendChild(l); i.addEventListener("change", function () { r.classList.toggle("got", i.checked); });
    r.addEventListener("click", function (e) { if (!e.target.closest("label,a")) i.click(); });
  });

  /* 2. amounts in spoons, pieces and grams for another number of people */
  var FR = { "½": .5, "¼": .25, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3 };
  var ONE = es ? { cdtas: "cdta", cdas: "cda", dientes: "diente", latas: "lata", manojos: "manojo", pizcas: "pizca", grandes: "grande", "pequeñas": "pequeña", "pequeños": "pequeño", ramas: "rama", ramitas: "ramita", botellas: "botella", rebanadas: "rebanada", hojas: "hoja", onzas: "onza" }
    : { cloves: "clove", cans: "can", sticks: "stick", sprigs: "sprig", slices: "slice", bottles: "bottle", bunches: "bunch", pinches: "pinch", leaves: "leaf", "small squares": "small square" }, MANY = {};
  Object.keys(ONE).forEach(function (k) { MANY[ONE[k]] = k; });
  function num(v) { return v.toLocaleString(H.lang || "en"); }
  function frac(v) {
    var w = Math.floor(v + .02), r = v - w, f = "", best = .1;
    if (r > .05) Object.keys(FR).forEach(function (k) { if (Math.abs(FR[k] - r) < best) { best = Math.abs(FR[k] - r); f = k; } });
    return (w || !f ? w : "") + f;
  }
  function weigh(g, u) {
    if (g >= 1000) return num(Math.round(g / 50) / 20) + (u == "ml" ? " l" : " kg");
    return (g >= 100 ? Math.round(g / 5) * 5 : g >= 10 ? Math.round(g) : Math.max(1, Math.round(g))) + " " + u;
  }
  function amount(t, k, whole) {
    var m = t.trim().match(/^(\d+(?:[.,]\d+)?)?\s?([½¼¾⅓⅔])?\s*(.*)$/), v = (m[1] ? +m[1].replace(",", ".") : 0) + (m[2] ? FR[m[2]] : 0), u = m[3], b = "";
    if (!v || k == 1) return t;
    u = u.replace(/\s*\((\d+(?:[.,]\d+)?) (k?g)\)$/, function (_, g, x) { b = " (" + weigh(+g.replace(",", ".") * (x == "kg" ? 1000 : 1) * k, "g") + ")"; return ""; });
    v *= k;
    if (u == "g" || u == "ml") return weigh(v, u);
    if (u == "kg" || u == "l") return weigh(v * 1000, u == "l" ? "ml" : "g");
    if (/^(tsp|cdtas?)$/.test(u) && v >= 3) {  // 4 tsp = 1 tbsp + 1 tsp
      var w = Math.floor(v / 3 + .01), r = Math.round((v - w * 3) * 2) / 2, one = es ? "cda" : "tbsp", t2 = es ? "cdta" : "tsp";
      if (r && r != 1.5) return w + " " + (w > 1 ? MANY[one] || one : one) + " + " + frac(r) + " " + (r > 1 ? MANY[t2] || t2 : t2);
      v = w + (r ? .5 : 0); u = one;
    }
    else if (/^(tbsp|cdas?)$/.test(u) && v < 1 && v != .5) { v *= 3; u = es ? "cdta" : "tsp"; }
    var spoon = /^(tsp|tbsp|cdtas?|cdas?)$/.test(u);
    v = spoon ? (Math.abs(v * 3 - Math.round(v * 3)) < .02 && v < 2 ? v : Math.max(.25, Math.round(v * (v < 2 ? 4 : 2)) / (v < 2 ? 4 : 2)))
      : /^(pinch|pizca)/.test(u) ? Math.max(1, Math.round(v)) : whole ? Math.ceil(v) : Math.max(.5, Math.ceil(v * 2 - .2) / 2);
    u = v > 1 ? MANY[u] || u : ONE[u] || u;
    return frac(v) + (u ? " " + u : "") + b;
  }
  var bs = all(".hi:not(.alt) li b, .buy li b").map(function (b) { var s = b.querySelector("small"); return { b: b, s: s, t: b.firstChild ? b.firstChild.nodeValue || "" : "", w: s ? parseFloat(s.textContent) * (/kg/.test(s.textContent) ? 1000 : 1) : 0, buy: !!b.closest(".buy"), whole: /bay lea|laurel|^eggs?\b|^huevos?\b/i.test(b.parentNode.textContent) }; });
  var US = window.tqUS, K = 1;  // us.js on the English home pages
  function paint() {
    bs.forEach(function (x) {
      if (!x.b.firstChild) return;
      var m = amount(x.t, K, x.whole), g = x.w ? weigh(x.w * K, "g") : "";
      if (US && US.on()) { var r = US.amt(m, g, x.buy); m = r[0]; g = r[1]; }
      if (g && !x.s) x.b.appendChild(x.s = el("small"));
      x.b.firstChild.nodeValue = m; if (x.s) { x.s.textContent = g; x.s.hidden = !g; }
    });
  }
  if (US && US.start) { US.paint = paint; US.start(); }
  all(".seg[data-base]").forEach(function (g) {
    var base = +g.dataset.base, btn = all("button", g), keep = g.hasAttribute("data-keep");
    function set(v, quiet) {
      K = v / base; paint();
      btn.forEach(function (b) { b.setAttribute("aria-pressed", +b.value == v); });
      all("[data-x]").forEach(function (x) { x.textContent = v * +x.dataset.x; });
      all(".segn").forEach(function (x) { x.hidden = v < 6; });
      if (!quiet) { if (keep) try { localStorage.setItem("tq-n", v); } catch (e) {} if (window.tq1) tq1("site:scale"); }
    }
    btn.forEach(function (b) { b.addEventListener("click", function () { set(+b.value); }); });
    var was = 0; if (keep) try { was = +localStorage.getItem("tq-n"); } catch (e) {}
    if (was && was != base && btn.some(function (b) { return +b.value == was; })) set(was, true);
  });

  /* 3. the ingredients stay beside the method; a list longer than the screen sticks by its lower edge */
  var side = D.querySelector(".two>#ing,.hone>.ingp");
  if (side) { var place = function () { side.style.setProperty("--st", Math.min(80, innerHeight - side.offsetHeight - 16) + "px"); }; place(); addEventListener("resize", place); if (window.ResizeObserver) new ResizeObserver(place).observe(side); }

  /* on a tech card a reader in the US gets ounces and °F beside the grams */
  /*ISUS*/
  if (!US && !es && D.querySelector("#ing table.ing") && D.getElementById("px")) {
    var asked = null; try { asked = localStorage.getItem("tq-us"); } catch (e) {}
    if (asked || isUS()) { var sc = el("script"); sc.src = "/us.js?v=/*US*/"; D.head.appendChild(sc); }
  }

  /* 4. cook mode */
  var open = all("[data-cook]"); if (!open.length || !window.HTMLDialogElement) { open.forEach(function (b) { b.hidden = true; }); return; }
  var steps = [], lists = [], at = 0, timers = [], wake = null, ac = null, tick = 0, dlg, U = {};
  function rows(box) { return all("tr:not(.y),li", box).map(function (r) { var n = r.querySelector(".tick span"), b = r.lastElementChild; return { r: r, n: n ? n.textContent : r.firstElementChild.textContent, b: b }; }); }
  function head(x) { var p = x.previousElementSibling; return p && /^H[23]$/.test(p.tagName) ? p.textContent : ""; }
  function read() {
    steps = []; lists = [];
    all("#ing table.ing, .hone .hi:not(.alt)").forEach(function (t) { lists.push({ h: t.tagName == "TABLE" ? head(t) : "", x: rows(t) }); });
    all("#met ol.steps, .hone ol").forEach(function (o) { var h = o.closest("#met") ? head(o) : ""; all("li", o).forEach(function (l) { steps.push({ h: h, t: l.textContent }); }); });
    all(".mins li").forEach(function (l) { var d = l.lastElementChild, h = d.querySelector("b"), n = d.querySelector("small"); steps.push({ h: h.textContent, t: d.textContent.replace(h.textContent, "").replace(n ? n.textContent : "", "").trim() }); });
    all(".hdish").forEach(function (x) { lists.push({ h: x.querySelector("h2").textContent, x: rows(x.querySelector(".hi")) }); });
    all(".hone [data-eve]").forEach(function (p) { steps.push({ h: head(p), t: p.textContent }); });
  }
  read();
  // "2½–3 h", "8 to 10 minutes", "1 h 30 min": the shorter time, so the cook looks in early. "within 2 hours" is a limit, not a timer
  var N = "(\\d+(?:[.,]\\d+)?\\s?[½¼¾⅓⅔]?|[½¼¾⅓⅔])", RT = new RegExp(N + "(?:\\s?(?:–|-|to|a|or|o)\\s?" + N + ")?\\s?(hours?|horas?|h|minutes?|minutos?|mins?|seconds?|segundos?|s)(?![\\wáéíóú])(?:\\s(\\d+)\\s?min)?", "gi");
  function val(s) { var m = s.match(/^(\d+(?:[.,]\d+)?)?\s?([½¼¾⅓⅔])?$/); return (m[1] ? +m[1].replace(",", ".") : 0) + (m[2] ? FR[m[2]] : 0); }
  function times(t) {
    var out = [], m; RT.lastIndex = 0;
    while ((m = RT.exec(t)) && out.length < 3) {
      if (/(within|under|up to|less than|every|en menos de|hasta|menos de|cada)\s*$/i.test(t.slice(0, m.index))) continue;
      var u = m[3][0].toLowerCase(), s = val(m[1]) * (u == "h" ? 3600 : u == "m" ? 60 : 1) + (m[4] ? m[4] * 60 : 0);
      if (s >= 20 && s <= 43200 && !out.some(function (x) { return x.s == s; })) out.push({ s: s, l: (m[1].trim() + " " + (u == "h" ? "h" : u == "m" ? "min" : "s") + (m[4] ? " " + m[4] + " min" : "")).replace(/\s([½¼¾⅓⅔])/, "$1") });
    }
    return out;
  }
  function clock(s) { s = Math.max(0, Math.ceil(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (x < 10 ? "0" : "") + x; }
  function bell() {
    if (!ac) return; var t = ac.currentTime;
    [0, .22, .44, 1.2, 1.42, 1.64].forEach(function (d) { var o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.value = 1568; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.5, t + d + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d + .5); o.connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + .55); });
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  function run() {
    var now = Date.now(), live = 0;
    timers.forEach(function (x) { var left = (x.end - now) / 1000; if (left > 0) live = 1; else if (!x.rung) { x.rung = 1; bell(); x.li.classList.add("up"); U.live.textContent = say("run", { n: x.n }) + ": " + W.over; } x.b.textContent = left > 0 ? clock(left) : W.over; });
    if (!live) { clearInterval(tick); tick = 0; }
    chip();
  }
  function chip() {  // timers go on while the cook reads the page
    var on = timers.length && !dlg.open; U.chip.hidden = !on; if (!on) return;
    var x = timers.slice().sort(function (a, b) { return a.end - b.end; })[0]; U.chip.textContent = say("run", { n: x.n }) + ": " + x.b.textContent;
  }
  function start(s, n) {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {}
    var x = { end: Date.now() + s * 1000, n: n, li: el("li"), b: el("b") }, go = el("button", "", say("run", { n: n })), del = el("button", "cx", "×");
    go.type = del.type = "button"; del.setAttribute("aria-label", say("stop", { n: n }));
    go.onclick = function () { show(n - 1); }; del.onclick = function () { timers.splice(timers.indexOf(x), 1); x.li.remove(); U.tm.hidden = !timers.length; };
    x.li.append(go, x.b, del); U.tm.appendChild(x.li); U.tm.hidden = false; timers.push(x); if (!tick) tick = setInterval(run, 500); run(); if (window.tq1) tq1("site:timer");
  }
  function show(i, dir) {
    at = Math.max(0, Math.min(steps.length, i)); var s = steps[at], end = !s;
    U.no.textContent = end ? "" : say("step", { a: at + 1, b: steps.length }); U.bar.style.transform = "scaleX(" + (end ? 1 : (at + 1) / steps.length) + ")";
    U.h.textContent = end ? "" : s.h; U.t.textContent = end ? W.done : s.t; U.t.className = "ckt" + (!end && s.t.length > 210 ? " long" : "");
    U.go.replaceChildren(); if (s) times(s.t).forEach(function (x) { var b = el("button", "", say("start", { t: x.l })); b.type = "button"; b.onclick = function () { start(x.s, at + 1); }; U.go.appendChild(b); });
    U.back.disabled = !at; U.next.textContent = end ? W.back2 : at == steps.length - 1 ? W.end : W.next;
    var L = lists.filter(function (l) { return s && s.h && l.h == s.h; }); if (!L.length) L = lists;
    U.li.replaceChildren(); L.forEach(function (l) { l.x.forEach(function (r) { var o = el("li", r.r.classList.contains("got") ? "got" : ""); o.append(el("span", "", r.n), el("b", "", (function (s) { return s ? r.b.firstChild.nodeValue + " (" + s.textContent + ")" : r.b.textContent + (r.b.dataset.oz ? " / " + r.b.dataset.oz : ""); })(r.b.querySelector("small:not([hidden])")))); U.li.appendChild(o); }); });
    U.main.scrollTop = 0; if (dir && U.t.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) U.t.animate([{ opacity: 0, transform: "translateX(" + dir * 28 + "px)" }, { opacity: 1, transform: "none" }], { duration: 170, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  function move(d) { if (d > 0 && at >= steps.length) { shut(); return; } show(at + d, d); }
  function awake() { if (navigator.wakeLock && dlg.open && D.visibilityState == "visible") navigator.wakeLock.request("screen").then(function (w) { wake = w; }).catch(function () {}); }
  function shut() { if (dlg.open) dlg.close(); }
  function build() {
    dlg = el("dialog", "ck"); dlg.setAttribute("aria-label", W.cook);
    var top = el("div", "ckh"), x = el("button", "cx", "×"), main = el("div", "ckm"), side = el("details", "cki"), foot = el("div", "ckf"), b = el("div", "ckb");
    U.no = el("p", "ckn"); U.h = el("p", "ckp"); U.t = el("p", "ckt"); U.t.setAttribute("aria-live", "polite"); U.go = el("div", "ckg"); U.tm = el("ul", "ckc"); U.tm.hidden = true; U.li = el("ul"); U.bar = el("i"); U.live = el("p", "vh"); U.live.setAttribute("role", "status");
    U.back = el("button", "btn", W.back); U.next = el("button", "btn p", W.next); x.setAttribute("aria-label", W.close); [x, U.back, U.next].forEach(function (z) { z.type = "button"; });
    top.append(el("b", "", (D.querySelector("h1") || {}).textContent || ""), U.no, x); b.appendChild(U.bar);
    side.append(el("summary", "", W.ing), U.li); side.open = innerWidth > 860;
    var mid = el("div", "ckx"); mid.append(U.h, U.t, U.go); main.append(side, mid); foot.append(U.back, U.next);
    dlg.append(top, b, U.tm, main, foot, U.live); U.main = main; D.body.appendChild(dlg);
    U.chip = el("button", "ckq"); U.chip.type = "button"; U.chip.hidden = true; U.chip.onclick = enter; D.body.appendChild(U.chip);
    x.onclick = shut; U.back.onclick = function () { move(-1); }; U.next.onclick = function () { move(1); };
    dlg.addEventListener("keydown", function (e) { if (e.key == "ArrowRight") move(1); if (e.key == "ArrowLeft" && at) move(-1); });
    var sx = 0, sy = 0; mid.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    mid.addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && (dx < 0 ? at < steps.length : at)) move(dx < 0 ? 1 : -1); }, { passive: true });
    dlg.addEventListener("close", function () { H.classList.remove("dl"); if (wake) { wake.release().catch(function () {}); wake = null; } if (history.state && history.state.cook) history.back(); open.forEach(function (o) { o.textContent = at && at < steps.length ? say("again", { n: at + 1 }) : W.cook; }); if (at >= steps.length) at = 0; chip(); });
    addEventListener("popstate", shut); D.addEventListener("visibilitychange", awake);
  }
  function enter() { if (window.tqUS) read(); if (!dlg) build(); show(at); dlg.showModal(); H.classList.add("dl"); history.pushState({ cook: 1 }, ""); U.next.focus({ preventScroll: true }); awake(); chip(); if (window.tq1) tq1("site:cook"); }
  if (!steps.length) open.forEach(function (b) { b.hidden = true; });
  open.forEach(function (b) { b.addEventListener("click", enter); });

  // a week is long: the bar with its parts stays under the header and marks the part on screen
  var bar = D.querySelector(".wbar"), raf = 0, on = null; if (!bar) return;
  var parts = [].map.call(bar.children, function (a) { return { a: a, x: D.getElementById(a.hash.slice(1)) }; });
  function mark() {
    raf = 0; var k = null; parts.forEach(function (p) { if (p.x && p.x.getBoundingClientRect().top < 170) k = p; });
    if (k == on) return; on = k;
    parts.forEach(function (p) { if (p == k) p.a.setAttribute("aria-current", "true"); else p.a.removeAttribute("aria-current"); });
    if (k) bar.scrollTo({ left: k.a.offsetLeft - 24, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(mark); }, { passive: true }); mark();
})();
