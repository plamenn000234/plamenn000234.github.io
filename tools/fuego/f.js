// Fuego on toquebook.app: the same Rive file as in the app. Every <span class="fgo"> shows a still picture first;
// after the page has loaded and the browser is idle, the Rive runtime (~90 KB gz + WASM) replaces it with the live flame.
// No WebGL2, "reduce motion", Data Saver or a 2G/3G connection: the picture stays. data-mood is his resting face (0 calm, 1 unimpressed).
(function () {
  var els = [].slice.call(document.querySelectorAll(".fgo"));
  if (!els.length) return;
  try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) {}
  try { if (!document.createElement("canvas").getContext("webgl2")) return; } catch (e) { return; }
  // Data Saver or a slow connection: the still picture stays (the live flame costs ~1 MB)
  try { var c = navigator.connection; if (c && (c.saveData || /2g|3g/.test(c.effectiveType || ""))) return; } catch (e) {}

  // on a phone the page shows the still pictures first and loads the Rive runtime (~1 MB) only after the first scroll or tap
  function gate(f) {
    var ph = false; try { ph = matchMedia("(max-width:700px)").matches; } catch (e) {}
    if (!ph || window.__rvgo) return f();
    var ev = ["scroll", "pointerdown", "keydown", "touchstart"], done = 0;
    function g() { if (done) return; done = 1; window.__rvgo = 1; ev.forEach(function (x) { removeEventListener(x, g); }); f(); }
    ev.forEach(function (x) { addEventListener(x, g, { passive: true }); });
  }
  function idle(f) { "requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 400); }
  function start() {
    // one runtime for the page: ui.js (the hero ticket, the holiday countdown) may be loading it already
    var w = window, q = w.__rvq = w.__rvq || [];
    function got(R) { fetch("/fuego/fuego.riv").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(function (b) { els.forEach(function (el) { mount(R, el, b); }); }).catch(function () {}); }
    if (w.__rvok) return got(w.rive);
    q.push(got); if (q.length > 1) return;
    var s = document.createElement("script");
    s.src = "/fuego/rive.js"; s.async = true;
    s.onload = function () {
      var R = window.rive; if (!R) return;
      R.RuntimeLoader.setWasmUrl("/fuego/rive.wasm"); w.__rvok = 1;
      q.splice(0).forEach(function (f) { f(R); });
    };
    document.head.appendChild(s);
  }
  // his holiday outfit, on the same dates as the holiday packs in the app: [from, to, outfit, holiday day]
  // outfits: 1 Santa hat, 2 party hat, 3 red knot, 4 bunny ears, 5 witch hat, 6 lantern
  var SEASONS = /*SEASONS*/[];
  function outfit() {
    var d = new Date(), t = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2), best = null;
    SEASONS.forEach(function (s) { if (s[0] <= t && t <= s[1] && s[3] >= t && (!best || s[3] < best[3])) best = s; });
    return best ? best[2] : 0;
  }
  // only once a Fuego is on screen: a visitor who never scrolls to him never downloads the runtime (~1 MB)
  function whenSeen(f) {
    if (!("IntersectionObserver" in window)) return f();
    var io = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); f(); } }, { rootMargin: "200px" });
    els.forEach(function (el) { io.observe(el); });
  }
  function go() { gate(function () { idle(function () { whenSeen(start); }); }); }
  if (document.readyState === "complete") go(); else addEventListener("load", go);

  function mount(R, el, buf) {
    var cv = document.createElement("canvas"), r, inp = {}, base = +(el.dataset.mood || 0), mood = base, back = 0, visible = true, quiet = false;
    // size set here too: without it a canvas the page CSS does not reach would grow with every resize
    cv.style.cssText = "position:absolute;display:block;width:138%;height:186.5%;left:-20.1%;top:-66.6%";
    el.appendChild(cv);
    function set(n, v) { if (inp[n]) inp[n].value = v; }
    function fire(n) { if (inp[n]) inp[n].fire(); }
    function setMood(v, hold) { mood = v; set("mood", v); clearTimeout(back); back = hold ? setTimeout(function () { back = 0; setMood(base); }, hold) : 0; }
    r = new R.Rive({
      buffer: buf.slice(0), canvas: cv, artboard: "Fuego", stateMachines: "Fuego", autoplay: true, autoBind: true, useOffscreenRenderer: true,
      layout: new R.Layout({ fit: R.Fit.Contain, alignment: R.Alignment.Center }),
      onLoad: function () {
        r.resizeDrawingSurfaceToCanvas();
        (r.stateMachineInputs("Fuego") || []).forEach(function (i) { inp[i.name] = i; });
        set("mood", base); set("follow", false); set("season", +(el.dataset.season || outfit()));
        // the embers and smoke drawn by a script in the file, instead of the keyframed sparks
        try { var vm = r.viewModelInstance, fx = vm && vm.boolean("fxLive"); if (fx) fx.value = true; } catch (e) {}
        el.classList.add("on");
        el.fuego = { fire: fire, set: set, mood: setMood };
        el.dispatchEvent(new CustomEvent("fuego", { bubbles: true }));
        if (el.dataset.cue === "nod") setTimeout(function () { fire("nod"); }, 500);
        wire();
      }
    });

    function wire() {
      // the eyes follow the mouse or finger, then look around on their own again
      var raf = 0, rest = 0, px = 0, py = 0;
      function look() {
        raf = 0; if (!visible || quiet) return;
        var b = cv.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height * 0.45;
        var k = function (v) { return Math.max(-100, Math.min(100, v)); };
        set("lookX", k((px - cx) / Math.max(160, b.width * 2) * 100));
        set("lookY", k((py - cy) / Math.max(160, b.height * 2) * 100));
        set("follow", true);
        clearTimeout(rest); rest = setTimeout(function () { set("follow", false); }, 2500);
      }
      function move(e) { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(look); }
      addEventListener("pointermove", move, { passive: true });
      addEventListener("pointerdown", move, { passive: true });

      // the home page ticket: he watches the guests slider and has an opinion about the number
      var g = document.getElementById("gx");
      if (g && el.closest(".hero")) g.addEventListener("change", function () {
        var v = +g.value;
        if (v >= +g.max) { fire("scare"); setMood(4, 3500); }
        else if (v <= +g.min) setMood(1, 3000);
        else if (mood === base) fire("nod");
      });

      // a calculator page: he checks every new result; a food cost above 35 % gets the unimpressed look
      var cf = document.querySelector("[data-calc]"), tt = 0;
      if (cf) cf.addEventListener("input", function () {
        clearTimeout(tt);
        tt = setTimeout(function () {
          var bad = false;
          if (cf.dataset.calc === "cost") {
            var fc = parseFloat((document.getElementById("fc") || {}).value), real = parseFloat(((document.getElementById("o4") || {}).textContent || "").replace(",", "."));
            bad = fc > 35 || real > 35;
          }
          if (bad) setMood(1, 3500); else if (mood === base) fire("nod");
        }, 700);
      });

      // no drawing while he is off screen
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !quiet) r.play(); else r.pause(); }).observe(cv);
      // the home search dropdown covers him on a phone: no drawing while it is open, so typing stays smooth
      document.addEventListener("tq:quiet", function (ev) { quiet = !!ev.detail; if (quiet) r.pause(); else if (visible) r.play(); });
    }
  }
})();
