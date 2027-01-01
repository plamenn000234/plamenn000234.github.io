// /plan/: the number of guests carries the menu, the order and the dates of the prep plan. What was typed and ticked stays on this device for a month.
(function () {
  var D = document, L = "en", all = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  function one(n) { return (Math.round(n / 100) / 10).toLocaleString(L, { minimumFractionDigits: 1 }); }
  function f(g, u) {
    if (!(g > 0)) return "–";
    if (u == "ml") return g >= 1000 ? one(g) + "\u00a0L" : Math.round(g).toLocaleString(L) + "\u00a0ml";
    if (g >= 100000) return Math.round(g / 1000).toLocaleString(L) + "\u00a0kg";
    return g >= 1000 ? one(g) + "\u00a0kg" : g >= 10 ? Math.round(g).toLocaleString(L) + "\u00a0g" : Math.round(g * 10) / 10 + "\u00a0g";
  }

  // the list of events: the number typed here opens every plan
  var i0 = D.getElementById("pg0");
  if (i0) {
    i0.parentNode.hidden = false;
    i0.addEventListener("input", function () { var v = Math.round(+i0.value), ok = v >= 10 && v <= 2000; all("a[data-g]").forEach(function (a) { a.href = a.dataset.g + (ok ? "?g=" + v : ""); }); });
    return;
  }

  var i = D.getElementById("pg"); if (!i) return;
  var KEY = "tq-plan", me = location.pathname.replace(/-\d+-guests\/$/, ""), day = D.getElementById("pdt"), g0 = +i.value, st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  for (var k in st) if (!st[k] || Date.now() - st[k].t > 2592e6) delete st[k];
  var mine = st[me] || { got: [] };
  function keep() { mine.t = Date.now(); st[me] = mine; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  function set(v) {
    v = Math.round(v); if (!(v >= 10 && v <= 2000)) return;
    all("[data-sh]").forEach(function (c) { var p = Math.ceil(v * +c.dataset.sh * 1.03 - 1e-9), w = c.parentNode.querySelector("[data-pw]"); c.textContent = p.toLocaleString(L); if (w) w.textContent = f(p * +w.dataset.pw, w.dataset.u); });
    all("[data-href]").forEach(function (a) { a.href = a.dataset.href + "?p=" + Math.ceil(v * +a.dataset.s * 1.03 - 1e-9); });
    all("[data-k]").forEach(function (c) { c.textContent = f(v * +c.dataset.k, c.dataset.u); });
    all(".pgn").forEach(function (c) { c.textContent = v; });
    all(".plq .gl a").forEach(function (a) { if (parseInt(a.textContent, 10) == v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  }
  var q = +(/[?&]g=(\d+)/.exec(location.search) || [])[1]; if (q >= 10 && q <= 2000) { i.value = q; set(q); }
  i.addEventListener("input", function () { set(+i.value); });
  i.addEventListener("change", function () { i.value = Math.min(2000, Math.max(10, Math.round(+i.value) || g0)); set(+i.value); if (window.tq1) tq1("site:plan"); });

  // ticks: what is in the store already does not go into the list
  var lis = all(".ord li"), name = function (l) { return l.querySelector("b").textContent; };
  lis.forEach(function (l) {
    var c = l.querySelector("input"); c.checked = mine.got.indexOf(name(l)) >= 0; l.classList.toggle("got", c.checked);
    c.addEventListener("change", function () { l.classList.toggle("got", c.checked); mine.got = lis.filter(function (x) { return x.classList.contains("got"); }).map(name); keep(); });
  });
  var note;
  function toast(t) { if (note) note.remove(); note = D.createElement("div"); note.className = "toast"; note.setAttribute("role", "status"); note.textContent = t; D.body.appendChild(note); var n = note; setTimeout(function () { n.remove(); }, 4000); }
  var title = function () { return D.querySelector("h1").textContent.replace(/\s+/g, " ").trim(); };
  D.getElementById("plsend").addEventListener("click", function () {
    var s = title() + "\n" + all(".ords section").map(function (x) {
      var r = all("li:not(.got)", x).map(function (l) { return l.querySelector(".q b").textContent + " " + name(l); });
      return r.length ? "\n" + x.querySelector("h3").textContent + "\n" + r.join("\n") + "\n" : "";
    }).join("");
    if (window.tq1) tq1("site:list");
    if (navigator.share && matchMedia("(pointer:coarse)").matches) navigator.share({ title: title(), text: s }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(s).then(function () { toast("The list is copied. Paste it into a message."); });
  });
  D.getElementById("plcsv").addEventListener("click", function () {
    var v = +i.value, q = function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }, out = [["Section", "Product", "Order, kg", "Net, kg", "For"]];
    all(".ords section").forEach(function (x) { all("li:not(.got)", x).forEach(function (l) {
      var k = all("[data-k]", l), kg = function (c) { return (v * +c.dataset.k / 1000).toFixed(3); };
      out.push([x.querySelector("h3").textContent, name(l), kg(k[0]), kg(k[1] || k[0]), l.querySelector("label small").textContent]);
    }); });
    var a = D.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + out.map(function (r) { return r.map(q).join(","); }).join("\r\n")], { type: "text/csv" }));
    a.download = title().toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".csv"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast("Saved as a table for Excel or Google Sheets.");
  });

  // the prep plan by the calendar
  if (!day) return;
  function dates() {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(day.value);
    all("[data-off]").forEach(function (s) { s.textContent = m ? new Date(+m[1], +m[2] - 1, +m[3] - +s.dataset.off).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long" }) : ""; });
  }
  if (mine.d) day.value = mine.d;
  dates(); day.addEventListener("change", function () { mine.d = day.value; keep(); dates(); });
})();
