// The first screen: one number, "how many are you cooking for", moves the whole page.
// 2 to 8 = a week of dinners at home, 20 and more = a tech card for a professional kitchen. The number is kept in this browser.
(function () {
  var D = document, H = D.documentElement, box = D.querySelector(".pass"); if (!box) return;
  var L = H.lang || "en", bs = [].slice.call(box.querySelectorAll(".sc button")), gx = D.getElementById("gx"), n = 0;
  function amount(g) {
    if (g >= 1000) return (Math.round(g / 10) / 100).toLocaleString(L) + " kg";
    if (g >= 100) return Math.round(g / 5) * 5 + " g";
    if (g >= 10) return Math.round(g) + " g";
    return (Math.round(g * 10) / 10).toLocaleString(L) + " g";
  }
  function grams() { box.querySelectorAll("[data-h]:not(a)").forEach(function (b) { b.textContent = amount(+b.dataset.h * n / 2); }); box.querySelectorAll(".np").forEach(function (b) { b.textContent = n; }); }
  function set(v, quiet) {
    n = v; var pro = v > 12;
    H.classList.toggle("pro", pro);
    bs.forEach(function (b) { b.setAttribute("aria-pressed", +b.value == v); });
    if (pro) { if (gx && +gx.value != v) { gx.value = v; gx.dispatchEvent(new Event("input", { bubbles: true })); } box.querySelectorAll(".np2").forEach(function (b) { b.textContent = v; }); } else grams();
    if (!quiet) { try { localStorage.setItem("tq-n", v); } catch (e) {} if (window.tq1) tq1("site:" + (pro ? "pro" : "home")); }
  }
  bs.forEach(function (b) { b.addEventListener("click", function () { set(+b.value); }); });
  if (gx) gx.addEventListener("input", function () { n = +gx.value; bs.forEach(function (b) { b.setAttribute("aria-pressed", +b.value == n); }); box.querySelectorAll(".np2").forEach(function (b) { b.textContent = n; }); });
  var was = 0; try { was = +localStorage.getItem("tq-n"); } catch (e) {}
  var first = bs.filter(function (b) { return +b.value == was; })[0] || box.querySelector('.sc [aria-pressed="true"]');
  set(+first.value, true);

  // the page is built once for a day: on another day the week of today is read from a small file
  var wk = box.querySelector("[data-week]"); if (!wk) return;
  function iso(d) { d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); }
  var now = iso(new Date()); if (now > 52) now = 1;
  var south = window.tqSouth && tqSouth();
  if (now == +wk.dataset.week && !south) return;
  fetch(south ? wk.dataset.src.replace(".json", "-south.json") : wk.dataset.src).then(function (r) { return r.json(); }).then(function (j) {
    var hold = D.createElement("div"); hold.innerHTML = j.stage[now - 1]; wk.replaceWith(hold.firstElementChild);
    var nx = D.querySelector("[data-next]"); if (nx) nx.innerHTML = j.next[now - 1];
    if (!H.classList.contains("pro")) grams(); else box.querySelectorAll("[data-h]:not(a)").forEach(function (b) { b.textContent = amount(+b.dataset.h * 2); });
  }).catch(function () {});
})();
