// Recipe and week pages: tick what is on the board, amounts for another number of people, and cook mode:
// one step in large letters, timers read from the text of the step, the screen stays on.
(function () {
  var D = document, H = D.documentElement, es = H.lang == "es", all = function (q, r) { return [].slice.call((r || D).querySelectorAll(q)); };
  var W = es
    ? { cook: "Modo cocina", step: "Paso {a} de {b}", next: "Siguiente", back: "Atrás", end: "Terminar", close: "Salir del modo cocina", ing: "Ingredientes", start: "Temporizador: {t}", stop: "Quitar el temporizador del paso {n}", over: "Listo", done: "Hecho. Que aproveche.", run: "Paso {n}", back2: "Volver a la receta", again: "Seguir en el paso {n}", mark: "Paso {n} hecho", tm: "Poner un temporizador de {t}", inall: "en total", save: "Guardar", saved: "Guardada", sv: "Guardada en este dispositivo.", svn: "Ver lo guardado", un: "Ya no está guardada.", full: "Este navegador no deja guardar.", copied: "Lista copiada", list: "Lista de la compra" }
    : { cook: "Cook mode", step: "Step {a} of {b}", next: "Next step", back: "Back", end: "Finish", close: "Leave cook mode", ing: "Ingredients", start: "Start {t} timer", stop: "Remove the timer of step {n}", over: "Time is up", done: "Done. Enjoy it.", run: "Step {n}", back2: "Back to the recipe", again: "Go on at step {n}", mark: "Step {n} is done", tm: "Start a timer for {t}", inall: "in all", save: "Save", saved: "Saved", sv: "Saved on this device.", svn: "See what you saved", un: "No longer saved.", full: "This browser does not allow saving.", copied: "List copied", list: "Shopping list" };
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
  var bs = all(".hi:not(.alt) li b, .buy li b").map(function (b) { var s = b.querySelector("small"); return { b: b, s: s, t: b.firstChild ? (b.firstChild.nodeValue || "").trim() : "", w: s ? parseFloat(s.textContent.slice(1)) * (/kg/.test(s.textContent) ? 1000 : 1) : 0, buy: !!b.closest(".buy"), whole: /bay lea|laurel|^eggs?\b|^huevos?\b/i.test(b.parentNode.textContent) }; });
  var US = window.tqUS, K = 1;  // us.js on the English home pages
  function paint() {
    bs.forEach(function (x) {
      if (!x.b.firstChild) return;
      var m = amount(x.t, K, x.whole), g = x.w ? weigh(x.w * K, "g") : "";
      if (US && US.on()) { var r = US.amt(m, g, x.buy); m = r[0]; g = r[1]; }
      if (g && !x.s) x.b.appendChild(x.s = el("small"));
      x.b.firstChild.nodeValue = m + (g ? " " : ""); if (x.s) { x.s.textContent = g && "(" + g + ")"; x.s.hidden = !g; }
    });
  }
  if (US && US.start) { US.paint = paint; US.start(); }
  // ?p=7 in the address of a home recipe (the app shares it so): the page opens with that number of portions
  var ask = Math.round(+new URLSearchParams(location.search).get("p")) || 0, toApp = all('.cta a[href*="#h-"]');
  all(".seg[data-base]").forEach(function (g) {
    var base = +g.dataset.base, one = g.closest(".hone"), want = one && ask >= 1 && ask <= 60 ? ask : 0;
    if (want && !g.querySelector('button[value="' + want + '"]')) {
      var nb = el("button", "", want); nb.type = "button"; nb.value = want; nb.setAttribute("aria-pressed", "false");
      g.insertBefore(nb, all("button", g).filter(function (b) { return +b.value > want; })[0] || null);
    }
    var btn = all("button", g), keep = g.hasAttribute("data-keep");
    function set(v, quiet) {
      K = v / base; paint();
      btn.forEach(function (b) { b.setAttribute("aria-pressed", +b.value == v); });
      all("[data-x]").forEach(function (x) { x.textContent = v * +x.dataset.x; });
      all(".segn").forEach(function (x) { x.hidden = v < 6; });
      if (one) toApp.forEach(function (x) { x.href = x.href.replace(/(#h-[^?]*).*/, "$1" + (v == base ? "" : "?p=" + v)); });
      if (!quiet) { if (keep) try { localStorage.setItem("tq-n", v); } catch (e) {} if (window.tq1) tq1("site:scale"); }
    }
    btn.forEach(function (b) { b.addEventListener("click", function () { set(+b.value); }); });
    var was = 0; if (keep) try { was = +localStorage.getItem("tq-n"); } catch (e) {}
    if (was && was != base && btn.some(function (b) { return +b.value == was; })) set(was, true);
    if (want && want != base) set(want, true);
  });

  // a week folds the recipe of each dish: a link to the dish opens it, and paper gets all of them
  function unfold(id) { var x = id && D.getElementById(id), d = x && x.querySelector("details.hrec"); if (d) d.open = true; }
  all('a[href^="#"]').forEach(function (a) { a.addEventListener("click", function () { unfold(a.hash.slice(1)); }); }); unfold(location.hash.slice(1));
  var folded = []; addEventListener("beforeprint", function () { folded = all("details.hrec:not([open])"); folded.forEach(function (d) { d.open = true; }); }); addEventListener("afterprint", function () { folded.forEach(function (d) { d.open = false; }); });

  /* 3. the ingredients stay beside the method; a list longer than the screen sticks by its lower edge */
  var side = D.querySelector(".two>#ing,.hone>.ingp");
  if (side) { var place = function () { side.style.setProperty("--st", Math.min(80, innerHeight - side.offsetHeight - 16) + "px"); }; place(); addEventListener("resize", place); if (window.ResizeObserver) new ResizeObserver(place).observe(side); }

  /* keep the page: a list on this device (/saved/) and a copy that opens without internet */
  var note = null;
  function toast(t, href) { if (note) note.remove(); note = el("div", "toast", t); note.setAttribute("role", "status"); if (href) { var a = el("a", "", W.svn); a.href = href; note.append(" ", a); } D.body.appendChild(note); var me = note; setTimeout(function () { me.remove(); }, 5000); }
  all("[data-save]").forEach(function (b) {
    var KEY = "tq-saved", me = location.pathname, t = b.querySelector("span") || b;
    function read() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
    function look() { var on = read().some(function (x) { return x.u == me; }); b.setAttribute("aria-pressed", on); t.textContent = on ? W.saved : W.save; return on; }
    look();
    b.addEventListener("click", function () {
      var l = read(), on = l.some(function (x) { return x.u == me; }), d = JSON.parse(b.dataset.save); l = l.filter(function (x) { return x.u != me; });
      if (!on) l.unshift({ u: me, n: D.querySelector("h1").textContent, i: d.i, m: d.m, k: d.k });
      try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 300))); } catch (e) { toast(W.full); return; }
      look(); toast(on ? W.un : W.sv, on ? "" : es ? "/es/guardados/" : "/saved/");
      if (on) { if (window.caches) caches.open("tq-saved-v1").then(function (c) { c.delete(me); }).catch(function () {}); return; }
      if (window.tq1) tq1("site:save");
      if ("serviceWorker" in navigator && window.caches) navigator.serviceWorker.register("/sw.js").then(function () { return caches.open("tq-saved-v1"); }).then(function (c) {
        var sv = es ? "/es/guardados/" : "/saved/", u = [me, sv, "/img/dish/" + d.i + ".webp", "/img/big/pot.webp"]; all("link[rel=stylesheet],script[src],main img").forEach(function (x) { var h = x.href || x.currentSrc || x.src; if (h && h.indexOf(location.origin) == 0 && u.indexOf(h) < 0) u.push(h); });
        performance.getEntriesByType("resource").forEach(function (x) { if (/\.woff2$/.test(x.name) && x.name.indexOf(location.origin) == 0) u.push(x.name); });
        // the list page has a script of its own
        fetch(sv).then(function (r) { return r.text(); }).then(function (t) { return Promise.all((t.match(/\/saved\.js\?v=\w+/g) || []).map(function (x) { return c.add(x); })); }).catch(function () {});
        return Promise.all(u.map(function (x) { return c.add(x).catch(function () {}); }));
      }).catch(function () {});
    });
  });
  /* what is not ticked yet, as text: into a messenger on a phone, to the clipboard on a computer */
  all("[data-list]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = all(b.dataset.list + " li:not(.got)").map(function (r) { return r.lastElementChild.textContent.trim() + " " + r.firstElementChild.textContent.trim(); });
      var s = D.querySelector("h1").textContent + "\n" + t.join("\n");
      if (window.tq1) tq1("site:list");
      if (navigator.share && matchMedia("(pointer:coarse)").matches) navigator.share({ title: W.list, text: s + "\n" + location.href.split(/[?#]/)[0] }).catch(function () {});
      else tqCopy(s, function () { toast(W.copied); });
    });
  });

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
  function own(l) { return [].filter.call(l.childNodes, function (n) { return !/^(sdn|us)$/.test(n.className || ""); }).map(function (n) { return n.textContent; }).join(""); }
  function head(x) { var p = x.previousElementSibling; return p && /^H[23]$/.test(p.tagName) ? p.textContent : ""; }
  function read() {
    steps = []; lists = [];
    all("#ing table.ing, .hone .hi:not(.alt)").forEach(function (t) { lists.push({ h: t.tagName == "TABLE" ? head(t) : "", x: rows(t) }); });
    all("#met ol.steps, .hone ol").forEach(function (o) { var h = o.closest("#met") ? head(o) : ""; all("li", o).forEach(function (l) { steps.push({ h: h, t: own(l), l: l }); }); });
    all(".mins li").forEach(function (l) { var d = l.lastElementChild, h = d.querySelector("b"), n = d.querySelector("small"); steps.push({ h: h.textContent, t: own(d).replace(h.textContent, "").replace(n ? n.textContent : "", "").trim(), l: l }); });
    all(".hdish").forEach(function (x) { lists.push({ h: x.querySelector("h2").textContent, x: rows(x.querySelector(".hi")) }); });
    all(".hone [data-eve]").forEach(function (p) { steps.push({ h: head(p), t: own(p), l: p }); });
  }
  read();
  // "2½–3 h", "8 to 10 minutes", "1 h 30 min": the shorter time, so the cook looks in early. "within 2 hours" is a limit, not a timer
  var N = "(\\d+(?:[.,]\\d+)?\\s?[½¼¾⅓⅔]?|[½¼¾⅓⅔])", RT = new RegExp(N + "(?:\\s?(?:–|-|to|a|or|o)\\s?" + N + ")?\\s?(hours?|horas?|h|minutes?|minutos?|mins?|seconds?|segundos?|s)(?![\\wáéíóú])(?:\\s(?:and |y )?(\\d+)\\s?min)?", "gi");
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
    U.us.replaceChildren(); var use = s && s.l ? uses(s.l) : []; U.us.hidden = !use.length;
    use.forEach(function (r) { var o = el("li"); o.append(el("span", "", r.n.split(/[,(]/)[0].trim()), el("b", "", qty(r))); if (r.k > 1) o.append(el("small", "", W.inall)); U.us.appendChild(o); });
    U.back.disabled = !at; U.next.textContent = end ? W.back2 : at == steps.length - 1 ? W.end : W.next;
    var L = lists.filter(function (l) { return s && s.h && l.h == s.h; }); if (!L.length) L = lists;
    U.li.replaceChildren(); L.forEach(function (l) { l.x.forEach(function (r) { var o = el("li", r.r.classList.contains("got") ? "got" : ""); o.append(el("span", "", r.n), el("b", "", r.b.textContent + (r.b.dataset.oz ? " / " + r.b.dataset.oz : ""))); U.li.appendChild(o); }); });
    U.main.scrollTop = 0; if (dir && U.t.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) U.t.animate([{ opacity: 0, transform: "translateX(" + dir * 28 + "px)" }, { opacity: 1, transform: "none" }], { duration: 170, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  function move(d) { if (d > 0 && at >= steps.length) { shut(); return; } show(at + d, d); }
  function awake() { if (navigator.wakeLock && dlg.open && D.visibilityState == "visible") navigator.wakeLock.request("screen").then(function (w) { wake = w; }).catch(function () {}); }
  function shut() { if (dlg.open) dlg.close(); }
  function build() {
    dlg = el("dialog", "ck"); dlg.setAttribute("aria-label", W.cook);
    var top = el("div", "ckh"), x = el("button", "cx", "×"), main = el("div", "ckm"), side = el("details", "cki"), foot = el("div", "ckf"), b = el("div", "ckb");
    U.no = el("p", "ckn"); U.h = el("p", "ckp"); U.t = el("p", "ckt"); U.t.setAttribute("aria-live", "polite"); U.go = el("div", "ckg"); U.us = el("ul", "cku"); U.tm = el("ul", "ckc"); U.tm.hidden = true; U.li = el("ul"); U.bar = el("i"); U.live = el("p", "vh"); U.live.setAttribute("role", "status");
    U.back = el("button", "btn", W.back); U.next = el("button", "btn p", W.next); x.setAttribute("aria-label", W.close); [x, U.back, U.next].forEach(function (z) { z.type = "button"; });
    top.append(el("b", "", (D.querySelector("h1") || {}).textContent || ""), U.no, x); b.appendChild(U.bar);
    side.append(el("summary", "", W.ing), U.li); side.open = innerWidth > 860;
    var mid = el("div", "ckx"); mid.append(U.h, U.t, U.us, U.go); main.append(side, mid); foot.append(U.back, U.next);
    dlg.append(top, b, U.tm, main, foot, U.live); U.main = main; D.body.appendChild(dlg);
    U.chip = el("button", "ckq"); U.chip.type = "button"; U.chip.hidden = true; U.chip.onclick = function () { var x = timers.slice().sort(function (a, b) { return a.end - b.end; })[0]; enter(); if (x) show(x.n - 1); }; D.body.appendChild(U.chip);
    x.onclick = shut; U.back.onclick = function () { move(-1); }; U.next.onclick = function () { move(1); };
    dlg.addEventListener("keydown", function (e) { if (e.key == "ArrowRight") move(1); if (e.key == "ArrowLeft" && at) move(-1); });
    var sx = 0, sy = 0; mid.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    mid.addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && (dx < 0 ? at < steps.length : at)) move(dx < 0 ? 1 : -1); }, { passive: true });
    dlg.addEventListener("close", function () { H.classList.remove("dl"); if (wake) { wake.release().catch(function () {}); wake = null; } if (history.state && history.state.cook) history.back(); open.forEach(function (o) { o.textContent = at && at < steps.length ? say("again", { n: at + 1 }) : W.cook; }); if (at >= steps.length) at = 0; chip(); });
    addEventListener("popstate", shut); D.addEventListener("visibilitychange", awake);
  }
  function enter() { if (window.tqUS) read(); if (!dlg) build(); show(at); dlg.showModal(); H.classList.add("dl"); history.pushState({ cook: 1 }, ""); U.next.focus({ preventScroll: true }); awake(); chip(); if (window.tq1) tq1("site:cook"); }
  if (!steps.length) open.forEach(function (b) { b.hidden = true; });
  open.forEach(function (b) { b.addEventListener("click", function () { enter(); }); });

  /* 5. on the page itself: the amounts under each step (phones, where the list is a screen away), a step to tick, a time to tap */
  var marks = [], paints = [];
  function under(box, u) { if (u.length) { var p = el("p", "us"); box.appendChild(p); paints.push(function () { p.replaceChildren(); u.forEach(function (r) { var x = el("span", "", r.n.split(/[,(]/)[0].trim() + " "); x.appendChild(el("b", "", qty(r))); p.append(x, " "); }); }); } }
  function dress(ls, first) {
    var seen = [];
    ls.forEach(function (l, i) {
      var box = l.closest(".mins") ? l.lastElementChild : l, b = el("button", "sdn", l.closest(".mins") ? l.firstElementChild.textContent : i + 1), t = b.firstChild;
      b.type = "button"; b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-label", (box == l ? "" : t.data + ". ") + say("mark", { n: i + 1 }));
      b.onclick = function () { b.setAttribute("aria-pressed", l.classList.toggle("dn")); keep(); };
      if (box == l) { l.classList.add("hb"); l.insertBefore(b, l.firstChild); } else { l.firstElementChild.replaceChildren(b); }
      marks.push(l);
      var u = uses(l).filter(function (r) { return seen.indexOf(r.r) < 0; }); u.forEach(function (r) { seen.push(r.r); });
      under(box, u);
      if (first < 0) return;
      all("b", box).forEach(function (x) {
        if (x.closest(".us")) return; var pre = "", y = x; while ((y = y.previousSibling)) pre = y.textContent + pre;
        var m = times(pre.slice(-24) + x.textContent).pop(); if (!m || m.s < 60 || !times(x.textContent).length) return;
        var g = el("button", "tmb"); g.type = "button"; while (x.firstChild) g.appendChild(x.firstChild); g.title = say("tm", { t: m.l }); x.replaceWith(g); var q = g.nextSibling, c = q && q.nodeType == 3 && /^[,.;:)]+/.exec(q.data); if (c) { var w = el("span", "nw"); g.replaceWith(w); w.append(g, c[0]); q.data = q.data.slice(c[0].length); }  // the comma after a time never starts a line
        g.onclick = function () { if (!dlg) build(); start(m.s, first + i + 1); };
      });
    });
  }
  function uses(l) {
    var u = l.dataset.u; if (!u) return [];
    var home = l.closest(".hdish"), L = home ? rows(home.querySelector(".hi")) : l.dataset.d ? lists[+l.dataset.d].x : [].concat.apply([], lists.map(function (x) { return x.x; }));
    return u.split(",").map(function (i) { var r = L[+i]; return r && { r: r.r, n: r.n, b: r.b, k: many(l, i) }; }).filter(Boolean);
  }
  function many(l, i) { var k = l.dataset.d, n = 0; all("[data-u]", l.parentNode.closest("#met,.hone,.hdish") || l.parentNode).forEach(function (x) { if (x.dataset.d == k && ("," + x.dataset.u + ",").indexOf("," + i + ",") >= 0) n++; }); return n; }
  function qty(r) { return r.b.textContent.trim() + (r.b.dataset.oz ? " / " + r.b.dataset.oz : ""); }
  var main = all("#met ol.steps li, .hone ol li"); dress(main, main.length ? 0 : -1); dress(all(".mins li"), 0); all(".hdish").forEach(function (x) { dress(all("ol li", x), -1); });
  all(".hone [data-eve]").forEach(function (p) { var done = []; main.forEach(function (l) { uses(l).forEach(function (r) { done.push(r.r); }); }); under(p, uses(p).filter(function (r) { return done.indexOf(r.r) < 0; })); });
  var soon = 0; function again() { if (!soon) soon = requestAnimationFrame(function () { soon = 0; paints.forEach(function (f) { f(); }); }); }
  paints.forEach(function (f) { f(); });
  if (window.MutationObserver) all("#ing table.ing,.hi:not(.alt)").forEach(function (x) { new MutationObserver(again).observe(x, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["data-oz"] }); });

  /* 6. a phone that reloads the page in the middle of cooking gives the ticks and the portions back (12 hours) */
  var KEEP = "tq-bench", ticks = all(".tick input");
  function keep() {
    try { localStorage.setItem(KEEP, JSON.stringify({ u: location.pathname, t: Date.now(), g: ticks.map(function (i) { return +i.checked; }).join(""), s: marks.map(function (l) { return +l.classList.contains("dn"); }).join(""), p: (D.querySelector(".hone .seg[data-base] [aria-pressed=true]") || {}).value })); } catch (e) {}
  }
  try {
    var old = JSON.parse(localStorage.getItem(KEEP) || "null");
    if (old && old.u == location.pathname && Date.now() - old.t < 432e5 && old.g.length == ticks.length && old.s.length == marks.length) {
      ticks.forEach(function (i, k) { if (old.g[k] == "1") { i.checked = true; i.closest("tr,li").classList.add("got"); } });
      marks.forEach(function (l, k) { if (old.s[k] == "1") { l.classList.add("dn"); l.querySelector(".sdn").setAttribute("aria-pressed", "true"); } });
      var pb = !ask && old.p && D.querySelector('.hone .seg[data-base] button[value="' + old.p + '"]'); if (pb && pb.getAttribute("aria-pressed") != "true") pb.click();
    }
  } catch (e) {}
  D.addEventListener("change", function (e) { if (e.target.closest(".tick")) keep(); });
  all(".hone .seg[data-base] button").forEach(function (b) { b.addEventListener("click", keep); });
})();
