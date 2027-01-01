// /learn/: five questions from the tests of the course, one on screen. The answer shows the rule of its lesson.
(function () {
  var D = document, box = D.querySelector(".quiz"); if (!box) return;
  var q = [].slice.call(box.querySelectorAll("li.qz")), end = box.querySelector(".qend"), no = box.querySelector(".qno"), at = 0, good = 0;
  box.classList.add("live");
  function show(focus) {
    q.forEach(function (l, i) { l.hidden = i != at; }); end.hidden = at < q.length;
    no.textContent = at < q.length ? no.dataset.t.replace("{n}", at + 1).replace("{m}", q.length) : "";
    if (at == q.length) end.querySelector("b").textContent = end.dataset.t.replace("{n}", good).replace("{m}", q.length);
    if (focus) { var h = (at < q.length ? q[at] : end).querySelector("h3,b"); h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  q.forEach(function (l) {
    var k = l.querySelector(".qk"), bs = [].slice.call(l.querySelectorAll(".qo button")), v = k.querySelector("b"), next = l.querySelector(".qn"); k.hidden = true;
    bs.forEach(function (b) {
      b.addEventListener("click", function () {
        if (!k.hidden) return; var ok = b.hasAttribute("data-ok"); good += ok; l.classList.add("done");
        bs.forEach(function (x) { x.setAttribute("aria-disabled", "true"); if (x.hasAttribute("data-ok")) x.classList.add("ok"); }); if (!ok) b.classList.add("bad");
        v.textContent = ok ? v.dataset.ok : v.dataset.no; k.hidden = false; if (window.tq1) tq1("site:quiz");
      });
    });
    next.addEventListener("click", function () { at++; show(true); });
  });
  end.querySelector("button").addEventListener("click", function () {
    at = good = 0; q.forEach(function (l) { l.classList.remove("done"); l.querySelector(".qk").hidden = true; l.querySelectorAll(".qo button").forEach(function (b) { b.className = ""; b.removeAttribute("aria-disabled"); }); }); show(true);
  });
  show();
})();
