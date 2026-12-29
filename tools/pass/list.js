// Lists of weeks and home recipes: search by food and filter in place. The choice stays in the address (?f=veg,m60&q=lentils).
(function () {
  var D = document, box = D.querySelector(".flt"); if (!box) return;
  var q = box.querySelector("input"), bs = [].slice.call(box.querySelectorAll("button[value]")), out = box.querySelector("[role=status]"), no = box.querySelector(".fl0");
  var fold = function (t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  var ls = [].slice.call(D.querySelectorAll("li[data-f]")).map(function (l) { return { l: l, f: " " + l.dataset.f + " ", t: fold(l.textContent + " " + l.dataset.q) }; });
  var gs = [].slice.call(D.querySelectorAll("[data-grp]"));
  function go(quiet) {
    var f = bs.filter(function (b) { return b.getAttribute("aria-pressed") == "true"; }).map(function (b) { return b.value; }), ws = fold(q.value.trim()).split(/\s+/).filter(Boolean), n = 0;
    ls.forEach(function (x) {
      var on = f.every(function (k) { return x.f.indexOf(" " + k + " ") >= 0; }) && ws.every(function (w) { return x.t.indexOf(w.length > 4 ? w.replace(/(es|s)$/, "") : w) >= 0; });
      x.l.hidden = !on; if (on) n++;
    });
    gs.forEach(function (g) { g.hidden = !g.querySelector("li[data-f]:not([hidden])"); });
    out.textContent = f.length || ws.length ? out.dataset.t.replace("{n}", n).replace("{a}", ls.length) : ""; no.hidden = n > 0;
    if (quiet) return;
    var p = new URLSearchParams(); if (f.length) p.set("f", f.join(",")); if (ws.length) p.set("q", q.value.trim());
    try { history.replaceState(history.state, "", location.pathname + (String(p) ? "?" + p : "")); } catch (e) {}
  }
  bs.forEach(function (b) { b.addEventListener("click", function () { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") != "true"); go(); if (window.tq1) tq1("site:filter"); }); });
  q.addEventListener("input", function () { go(); });
  box.querySelector(".flx").addEventListener("click", function () { q.value = ""; bs.forEach(function (b) { b.setAttribute("aria-pressed", "false"); }); go(); q.focus(); });
  var p = new URLSearchParams(location.search), f = (p.get("f") || "").split(","); q.value = p.get("q") || "";
  bs.forEach(function (b) { b.setAttribute("aria-pressed", f.indexOf(b.value) >= 0); }); go(true);
})();
