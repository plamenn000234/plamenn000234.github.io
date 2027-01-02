// /saved/: the list written by the Save buttons (cook.js). Newest first, one tap removes a line, one tap brings it back.
(function () {
  var D = document, box = D.getElementById("sv"), KEY = "tq-saved", l = [], last = null; if (!box) return;
  try { l = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) {}
  function el(t, c, x) { var n = D.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} }
  var say = el("p", "svg0"); say.setAttribute("role", "status"); box.prepend(say);
  function draw() {
    [].forEach.call(box.querySelectorAll("section"), function (s) {
      var ul = s.querySelector("ul"), my = l.filter(function (x) { return x.k == s.dataset.k && /^\/[\w\/.%-]+$/.test(x.u); }); ul.replaceChildren(); s.hidden = !my.length;
      my.forEach(function (x) {
        var li = el("li"), a = el("a"), i = el("img"), t = el("span"), b = el("button", "cx", "×");
        a.href = x.u; i.src = "/img/dish/" + encodeURIComponent(x.i) + ".webp"; i.alt = ""; i.width = i.height = 64; i.loading = "lazy";
        t.append(el("b", "", x.n), el("small", "", x.m)); a.append(i, t); b.type = "button"; b.setAttribute("aria-label", box.dataset.rm.replace("{n}", x.n));
        b.onclick = function () { var at = l.indexOf(x); l.splice(at, 1); last = [at, x]; keep(); draw(); told(x); };
        li.append(a, b); ul.appendChild(li);
      });
    });
    box.querySelector(".sv0").hidden = l.length > 0;
  }
  function told(x) {
    say.textContent = box.dataset.gone.replace("{n}", x.n) + " "; var b = el("button", "", box.dataset.undo); b.type = "button";
    b.onclick = function () { l.splice(last[0], 0, last[1]); keep(); say.textContent = ""; draw(); }; say.appendChild(b); b.focus();
  }
  draw();
  if (!/^\/(saved|es\/guardados)\//.test(location.pathname)) say.textContent = box.dataset.off;  // sw.js shows this page for one that is not on the phone
})();
