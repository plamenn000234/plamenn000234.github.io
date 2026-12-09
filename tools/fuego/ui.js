// Rive on toquebook.app besides Fuego himself: the printed ticket on the home page, the holiday countdown and the
// banquet hall on the chef services page. All three are artboards of one small file, /fuego/site.riv (~180 KB).
// The HTML under each one stays in the page: search engines and screen readers read it, and it is what a visitor sees
// without WebGL2, with "reduce motion", with Data Saver or on a slow connection, or if Rive is not ready in 6 s.
(function () {
  var H = document.documentElement, w = window;
  var ok = H.classList.contains("rv");   // set by the inline script in <head> (WebGL2, motion, connection)
  var file = null;
  // on a phone the page shows the still pictures first and loads the Rive runtime (~1 MB) only after the first scroll or tap
  function gate(f) {
    var ph = false; try { ph = matchMedia("(max-width:700px)").matches; } catch (e) {}
    if (!ph || window.__rvgo) return f();
    var ev = ["scroll", "pointerdown", "keydown", "touchstart"], done = 0;
    function g() { if (done) return; done = 1; window.__rvgo = 1; ev.forEach(function (x) { removeEventListener(x, g); }); f(); }
    ev.forEach(function (x) { addEventListener(x, g, { passive: true }); });
  }
  function runtime(f) {   // one runtime for the page, shared with f.js (Fuego)
    var q = w.__rvq = w.__rvq || [];
    if (w.__rvok) return f(w.rive);
    q.push(f); if (q.length > 1) return;
    gate(function () {
      var s = document.createElement("script"); s.src = "/fuego/rive.js"; s.async = true;
      s.onload = function () { var R = w.rive; if (!R) return; R.RuntimeLoader.setWasmUrl("/fuego/rive.wasm"); w.__rvok = 1; q.splice(0).forEach(function (g) { g(R); }); };
      document.head.appendChild(s);
    });
  }
  function riv(f) {   // the file is fetched once, every artboard gets its own copy of the bytes
    if (!file) file = new Promise(function (res, rej) { runtime(function (R) { fetch("/fuego/site.riv").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { res([R, b]); }).catch(rej); }); });
    file.then(function (x) { f(x[0], x[1]); }).catch(function () {});
  }
  function seen(el, f) {   // load nothing for a part of the page nobody scrolls to
    if (!("IntersectionObserver" in w)) return f();
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); f(); } }, { rootMargin: "300px" });
    io.observe(el);
  }
  function txt(el) { return el ? el.textContent.replace(/\s+/g, " ").trim() : ""; }
  function vmset(vm, k, v) { var p = vm && vm.string(k); if (p) p.value = v; }
  function vmnum(vm, k, v) { var p = vm && vm.number(k); if (p) p.value = v; }
  function vmcol(vm, k, hex) { var p = vm && vm.color(k); if (p) p.value = parseInt("FF" + hex.replace("#", ""), 16) | 0; }
  function vmfire(vm, k) { var p = vm && vm.trigger(k); if (p) p.trigger(); }
  function sizer(r, cv) { if ("ResizeObserver" in w) new ResizeObserver(function () { if (r) r.resizeDrawingSurfaceToCanvas(); }).observe(cv); }
  function pause(r, cv) { if ("IntersectionObserver" in w) new IntersectionObserver(function (es) { if (es[0].isIntersecting) r.play(); else r.pause(); }).observe(cv); }

  // 1. Home page: the ticket prints out of a thermal printer, FIRE is stamped, Fuego lands on it; the grams follow the slider.
  (function () {
    var t = document.querySelector(".tkt");
    if (!t || !ok || !H.classList.contains("rv-tk")) return;   // a phone keeps the HTML ticket
    var give = setTimeout(function () { H.classList.remove("rv-tk", "rv-print"); }, 6000);
    var r, vm, inp = t.querySelector("#gx");
    function grams(s) { return s.replace(/[  ]/g, " "); }   // the ticket font has no narrow no-break space
    var cv = document.createElement("canvas"); cv.className = "tkr"; cv.setAttribute("aria-hidden", "true"); t.appendChild(cv);
    riv(function (R, buf) {
      r = new R.Rive({
        buffer: buf.slice(0), canvas: cv, artboard: "HeroTicket", stateMachines: "Hero", autoplay: false, autoBind: true, useOffscreenRenderer: true,
        layout: new R.Layout({ fit: R.Fit.Layout, layoutScaleFactor: 1 }),
        onLoad: function () {
          vm = r.viewModelInstance; if (!vm) return;
          var sr = t.querySelectorAll(".sr span"), rows = t.querySelectorAll("tbody tr");
          vmset(vm, "code", txt(sr[0])); vmset(vm, "base", txt(sr[1])); vmset(vm, "dish", txt(t.querySelector("h2")));
          vmset(vm, "guestsLabel", txt(t.querySelector("label").firstChild)); vmset(vm, "note", txt(t.querySelector(".note")));
          for (var i = 0; i < 9; i++) { var c = rows[i] ? rows[i].children : null; vmset(vm, "n" + (i + 1), c ? txt(c[0]) : ""); vmset(vm, "g" + (i + 1), c ? grams(txt(c[1])) : ""); }
          vmnum(vm, "guests", +inp.value);
          r.resizeDrawingSurfaceToCanvas();
          clearTimeout(give);
          H.classList.add("rv-on");
          r.play("Hero");
          setTimeout(function () { H.classList.remove("rv-print"); }, 1650);   // Fuego lands when the stamp hits (1.73 s)
        }
      });
      sizer(r, cv);
    });
    inp.addEventListener("input", function () {
      requestAnimationFrame(function () {   // s.js writes the new grams into the table first
        if (!vm) return;
        var rows = t.querySelectorAll("tbody tr");
        for (var i = 0; i < 9 && i < rows.length; i++) vmset(vm, "g" + (i + 1), grams(txt(rows[i].children[1])));
        vmnum(vm, "guests", +inp.value);
        vmfire(vm, "scaled");
      });
    });
  })();

  // 2. Holiday countdown: the next holiday of the app's holiday packs, days / hours / minutes on split-flap cards.
  (function () {
    var box = document.querySelector(".hcd");
    if (!box) return;
    var list = JSON.parse(box.dataset.s || "[]"), lab = (box.dataset.l || "DAYS HOURS MIN").split(" ");
    function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    // [key, url, name, from, to, [holiday days]]: the open pack whose next holiday day is nearest
    var t0 = today(), pick = null, at = null;
    list.forEach(function (s) {
      if (!(s[3] <= t0 && t0 <= s[4])) return;
      var d = s[5].filter(function (x) { return x > t0; })[0];   // counts to the start of that day
      if (d && (!at || d < at)) { pick = s; at = d; }
    });
    if (!pick) return;
    var end = new Date(at + "T00:00:00").getTime();
    box.querySelector("a").href = pick[1];
    box.querySelector(".hn").textContent = pick[2];
    try { box.querySelector(".he").textContent = new Date(at + "T12:00:00").toLocaleDateString(H.lang || "en", { weekday: "long", day: "numeric", month: "long" }); } catch (e) {}
    box.hidden = false;
    var cells = box.querySelectorAll(".cdh b"), cur = null, r = null, vm = null, flipped = 0, onScreen = false, still = 0;
    // a flip takes about a second: after 2.5 s the cards rest on their finished picture (nothing moves for minutes)
    function rest() { clearTimeout(still); still = setTimeout(function () { if (r) r.pause(); }, 2500); }
    function parts() {
      var m = Math.max(0, Math.floor((end - Date.now()) / 60000));
      return [String(Math.floor(m / 1440)), ("0" + Math.floor(m % 1440 / 60)).slice(-2), ("0" + m % 60).slice(-2)];
    }
    function tick() {
      var p = parts();
      p.forEach(function (v, i) { cells[i].textContent = v; });
      if (vm && cur) ["d", "h", "m"].forEach(function (k, i) {
        if (p[i] === cur[i]) return;
        vmset(vm, k + "Prev", cur[i]); vmset(vm, k, p[i]); vmfire(vm, "flip" + k.toUpperCase()); flipped = 1;
      });
      cur = p;
      if (flipped && r && onScreen) { r.play(); rest(); }
      flipped = 0;
      setTimeout(tick, 60000 - Date.now() % 60000 + 50);
    }
    tick();
    if (!ok) return;
    seen(box, function () {
      var cv = box.querySelector(".cdr");
      riv(function (R, buf) {
        r = new R.Rive({
          buffer: buf.slice(0), canvas: cv, artboard: "Countdown", stateMachines: "Countdown", autoplay: true, autoBind: true, useOffscreenRenderer: true,
          layout: new R.Layout({ fit: R.Fit.Contain, alignment: R.Alignment.Center }),
          onLoad: function () {
            vm = r.viewModelInstance; if (!vm) return;
            r.resizeDrawingSurfaceToCanvas();
            var dark = matchMedia("(prefers-color-scheme: dark)").matches || box.closest(".hero");
            vmcol(vm, "accent", "#FF7A33"); vmcol(vm, "label", dark ? "#8A929C" : "#5B636D");
            vmset(vm, "lD", lab[0]); vmset(vm, "lH", lab[1]); vmset(vm, "lM", lab[2]);
            ["d", "h", "m"].forEach(function (k, i) { vmset(vm, k + "Prev", cur[i]); vmset(vm, k, cur[i]); });
            box.classList.add("on");
            rest();
          }
        });
        sizer(r, cv);
        if ("IntersectionObserver" in w) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) { r.play(); rest(); } else { clearTimeout(still); r.pause(); } }).observe(cv);
        else onScreen = true;
      });
    });
  })();

  // 3. Chef services: a banquet hall laid table by table for 10 to 350 guests; the order for the sample dish follows.
  (function () {
    var b = document.querySelector(".bq");
    if (!b) return;
    var inp = b.querySelector("input"), out = b.querySelector("output"), L = H.lang || "en", r = null, vm = null;
    // liquids (wine) are weighed on the card, ~1 g = 1 ml, so the order shows them in litres like a chef would write it
    function kg(g, l) { return g >= 1000 ? (Math.round(g / 100) / 10).toLocaleString(L) + (l ? " l" : " kg") : Math.round(g) + (l ? " ml" : " g"); }
    function go() {
      var n = +inp.value;
      out.textContent = n;
      b.querySelectorAll("[data-pp]").forEach(function (c) { c.textContent = kg(+c.dataset.pp * n, c.dataset.u == "l"); });
      b.querySelectorAll("[data-per]").forEach(function (c) { c.textContent = Math.ceil(n / +c.dataset.per); });
      vmnum(vm, "guests", n);
    }
    inp.addEventListener("input", go); go();
    if (!ok) return;
    seen(b, function () {
      var cv = b.querySelector(".bqr");
      riv(function (R, buf) {
        r = new R.Rive({
          buffer: buf.slice(0), canvas: cv, artboard: "Banquet", stateMachines: "Banquet", autoplay: true, autoBind: true, useOffscreenRenderer: true,
          layout: new R.Layout({ fit: R.Fit.Contain, alignment: R.Alignment.Center }),
          onLoad: function () {
            vm = r.viewModelInstance; if (!vm) return;
            r.resizeDrawingSurfaceToCanvas();
            vmcol(vm, "accent", "#FF7A33"); vmnum(vm, "guests", +inp.value);
            b.classList.add("on");
          }
        });
        sizer(r, cv); pause(r, cv);
      });
    });
    // Fuego next to the guest count: a full house gets a "Hot!", a small party a nod
    var f = b.querySelector(".fgo");
    if (f) inp.addEventListener("change", function () {
      if (!f.fuego) return;
      var n = +inp.value;
      if (n >= +inp.max) f.fuego.fire("hot"); else if (n >= 200) f.fuego.fire("heard"); else f.fuego.fire("nod");
      f.fuego.set("heat", Math.min(3, n / 110));
    });
  })();

  // 4. Chef services, "How it works": when the steps come into view Fuego walks across them, one by one, and reacts to
  // each (heard the brief, hot on the draft, "behind!" in the kitchen test, celebrates the handover). A tap on a step
  // brings him back to it.
  (function () {
    var ol = document.querySelector(".how"), f = ol && ol.querySelector(".fgo");
    if (!f) return;
    var steps = [].slice.call(ol.querySelectorAll("li")), at = -1, walk = 0;
    function to(i, quiet) {
      at = i;
      steps.forEach(function (s, k) { s.classList.toggle("now", k === i); });
      var s = steps[i], rb = ol.getBoundingClientRect(), sb = s.getBoundingClientRect();
      f.style.transform = "translate(" + Math.round(sb.right - rb.left - 72) + "px," + Math.round(sb.top - rb.top - 46) + "px)";
      if (!quiet && f.fuego) setTimeout(function () { f.fuego.fire(s.dataset.cue || "nod"); }, 450);
    }
    to(0, true); steps[0].classList.remove("now");
    var still = false; try { still = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    steps.forEach(function (s, k) { s.addEventListener("click", function () { clearTimeout(walk); to(k); }); });
    addEventListener("resize", function () { if (at >= 0) to(at, true); });
    if (still || !("IntersectionObserver" in w)) return;
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      (function next(i) { to(i); if (i + 1 < steps.length) walk = setTimeout(function () { next(i + 1); }, 2200); })(0);
    }, { threshold: 0.6 });
    io.observe(ol);
  })();
})();
