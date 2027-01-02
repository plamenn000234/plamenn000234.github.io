// 52 weeks of dinners: the week of today, the month under the eye, the order for the other half of the world
(function () {
  var D = document, j = JSON.parse(D.getElementById("yj").textContent), at = {}, bs = [].slice.call(D.querySelectorAll(".yhalf button"));
  D.querySelectorAll(".yr a[data-s]").forEach(function (a) { at[a.dataset.s] = a; });
  function half(h) {
    var why = h == "south" ? j.ws : j.wn;
    j[h].forEach(function (id, i) { var li = D.getElementById("w" + (i + 1)), y = li.querySelector(".yw"); li.insertBefore(at[id], y); y.textContent = why[i + 1] || ""; y.hidden = !why[i + 1]; });
    bs.forEach(function (b) { b.setAttribute("aria-pressed", b.value == h); });
    D.querySelectorAll("[data-sh]").forEach(function (a) { a.href = h == "south" ? a.dataset.sh : a.dataset.n; });
  }
  bs.forEach(function (b) { b.addEventListener("click", function () { half(b.value); try { localStorage.setItem("tq-half", b.value); } catch (e) {} }); });
  if (window.tqSouth && tqSouth()) half("south");

  var d = new Date(), u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); u.setUTCDate(u.getUTCDate() + 4 - (u.getUTCDay() || 7));
  var w = Math.ceil(((u - Date.UTC(u.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7), n = D.getElementById("w" + (w > 52 || u.getUTCFullYear() < j.year ? 1 : w)), go = D.querySelector("[data-now]");
  go.href = "#" + n.id;
  if (u.getUTCFullYear() == j.year) { n.classList.add("now"); var s = D.createElement("p"); s.className = "yn"; s.textContent = j.now; n.insertBefore(s, n.firstChild); }
  go.addEventListener("click", function (e) { e.preventDefault(); n.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); n.querySelector("a").focus({ preventScroll: true }); });

  var bar = D.querySelector(".ybar .w"), ms = [].slice.call(D.querySelectorAll(".ym")), on = null, raf = 0;
  function mark() {
    raf = 0; var k = null, y = 190; ms.forEach(function (m) { if (m.getBoundingClientRect().top < y) k = m; });
    if (k == on) return; on = k;
    bar.querySelectorAll("a").forEach(function (a) { if (k && a.hash == "#" + k.id) { a.setAttribute("aria-current", "true"); bar.scrollTo({ left: a.offsetLeft - bar.clientWidth / 2 + 30, behavior: "smooth" }); } else a.removeAttribute("aria-current"); }); if (!k) bar.scrollTo({ left: 0 });
  }
  addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(mark); }, { passive: true }); mark();
})();
