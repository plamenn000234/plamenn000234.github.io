// copy a text: the browsers inside Facebook and Instagram refuse the clipboard, there the old way works
window.tqCopy = function (s, done) {
  function old() {
    var t = document.createElement("textarea"); t.value = s; t.readOnly = true; t.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0"; document.body.appendChild(t);
    t.select(); t.setSelectionRange(0, s.length); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); if (ok) done(); else prompt("", s);
  }
  if (navigator.clipboard) navigator.clipboard.writeText(s).then(done, old); else old();
};
// The header of every page: panels under the five groups, the full-screen menu on a phone, and one search for everything.
// Without this file the header still works: every group is a link and the "Menu" button jumps to the footer.
// MENU, WORDS: written by tools/site_pass.py. tqFind: the matcher from build_site.py (FIND_JS), it stands above in the same file.
(function () {
  var D = document, H = D.documentElement, lang = H.lang in MENU ? H.lang : "en", M = MENU[lang], W = WORDS[lang];
  var top = D.querySelector("header.top"), hs = D.querySelector(".hs"), mb = D.querySelector(".mb"), nav = D.querySelector("nav.m");
  // a scrollbar with a width of its own (Windows) is not part of the page: full-width bands are centred without it
  function vw() { H.style.removeProperty("--vw"); if (innerWidth > H.clientWidth) H.style.setProperty("--vw", H.clientWidth + "px"); }
  vw(); addEventListener("resize", vw);
  if (!top || !hs) return;
  function el(tag, cls, html) { var n = D.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fold(t) { return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " "); }
  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var link = function (x) { return '<li><a href="' + x[1] + '"' + (x[1] == location.pathname ? ' aria-current="page"' : "") + ">" + esc(x[0]) + "</a></li>"; };
  var cols = function (g) { return g.c.map(function (c) { return '<div class="mc' + (c.w ? " mw" : "") + '"><p class="mh">' + esc(c.h) + "</p><ul>" + c.l.map(link).join("") + "</ul></div>"; }).join(""); };

  // 1. panels: open on hover with a mouse, on the small arrow with the keyboard or a finger
  var open = null, timer = 0;
  function shut(back) { if (!open) return; open.b.setAttribute("aria-expanded", "false"); open.p.hidden = true; if (back) open.b.focus(); open = null; top.classList.remove("po"); }
  [].forEach.call(nav.querySelectorAll("a[data-m]"), function (a) {
    var g = M[a.dataset.m]; if (!g) return;
    var box = el("span", "mg"), b = el("button", "ma", '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    var p = el("div", "mp"), id = "mp-" + a.dataset.m;
    b.type = "button"; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", id); b.setAttribute("aria-label", W.more.replace("{x}", a.textContent));
    p.id = id; p.hidden = true; p.innerHTML = '<div class="w">' + cols(g) + (g.f ? '<a class="mf" href="' + g.f[2] + '"><img src="' + g.f[3] + '" alt="" width="150" height="150" loading="lazy"><b>' + esc(g.f[0]) + "</b><span>" + esc(g.f[1]) + "</span></a>" : "") + "</div>";
    a.replaceWith(box); box.append(a, b); top.appendChild(p);
    function show() { if (open && open.p == p) return; shut(); p.hidden = false; b.setAttribute("aria-expanded", "true"); open = { b: b, p: p }; top.classList.add("po"); }
    b.addEventListener("click", function () { if (open && open.p == p) shut(); else show(); });
    [box, p].forEach(function (n) {
      n.addEventListener("pointerenter", function (e) { if (e.pointerType != "mouse") return; clearTimeout(timer); timer = setTimeout(show, open ? 60 : 140); });
      n.addEventListener("pointerleave", function (e) { if (e.pointerType != "mouse") return; clearTimeout(timer); timer = setTimeout(shut, 220); });
    });
    // the panel stands at the end of the header: Tab from the arrow goes into it, Shift+Tab from its first link goes back
    b.addEventListener("keydown", function (e) { if (e.key == "Tab" && !e.shiftKey && open && open.p == p) { e.preventDefault(); p.querySelector("a").focus(); } if (e.key == "ArrowDown") { e.preventDefault(); show(); p.querySelector("a").focus(); } });
    p.addEventListener("keydown", function (e) { if (e.key != "Tab") return; var as = p.querySelectorAll("a"); if (e.shiftKey && D.activeElement == as[0]) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && D.activeElement == as[as.length - 1]) { e.preventDefault(); var n = box.nextElementSibling, t = n && n.querySelector("a") || hs; shut(); t.focus(); } });
  });
  D.addEventListener("keydown", function (e) { if (e.key == "Escape") shut(true); });
  D.addEventListener("pointerdown", function (e) { if (open && !top.contains(e.target)) shut(); });

  // 2. the header leaves on the way down and comes back on the way up; sticky bars of a page stand under it (--hh)
  var last = scrollY, raf = 0;
  function place() { raf = 0; var y = scrollY, d = y - last; if (Math.abs(d) < 6 && y > 8) return; var hide = d > 0 && y > 160 && !open; top.classList.toggle("up", hide); top.classList.toggle("st", y > 8); H.style.setProperty("--hh", hide ? "0px" : top.offsetHeight + "px"); last = y; }
  addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(place); }, { passive: true });
  top.addEventListener("focusin", function () { top.classList.remove("up"); });
  H.style.setProperty("--hh", top.offsetHeight + "px");

  // <dialog>: the browser keeps the focus inside and gives it back on close
  function dialog(cls, label) {
    var d = el("dialog", cls); d.setAttribute("aria-label", label); D.body.appendChild(d);
    d.addEventListener("click", function (e) { if (e.target == d) d.close(); });
    d.addEventListener("close", function () { H.classList.remove("dl"); });
    return d;
  }
  function up(d) { shut(); d.showModal(); H.classList.add("dl"); }
  var X = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  // 3. search: tech cards, home recipes, weeks, calculators and articles in one list; "/" or Ctrl+K opens it
  var sd, si, so, idx = null, xs = [], busy = 0;
  var SEEN = "tq-seen", seen = (get(SEEN) || []).filter(function (x) { return x && x[2] == lang; });
  function row(href, name, sub, mark, pic) { return '<li><a href="' + href + '">' + (pic || "") + "<b>" + esc(name) + "</b>" + (mark ? '<small class="hsk">' + esc(mark) + "</small>" : sub ? "<small>" + esc(sub) + "</small>" : "") + "</a></li>"; }
  function idle() {
    return (seen.length ? '<p class="mh">' + W.seen + "</p><ul>" + seen.slice(0, 6).map(function (x) { return row(x[1], x[0], "", "", x[3] && tqFind.pic({ i: x[3] })); }).join("") + "</ul>" : "") +
      '<p class="mh">' + W.start + '</p><ul class="sq">' + W.tries.map(function (t) { return '<li><button type="button">' + esc(t) + "</button></li>"; }).join("") + "</ul>" +
      '<p class="mh">' + W.go + "</p><ul>" + W.links.map(function (x) { return row(x[1], x[0], x[2]); }).join("") + "</ul>";
  }
  function load() {
    if (idx || busy) return; busy = 1;
    fetch(hs.dataset.src).then(function (r) { return r.json(); }).then(function (j) {
      var z = tqFind.load(j); idx = z[0]; xs = z[1];
      busy = 0; find();
    }).catch(function () { busy = 0; });
  }
  function find() {
    var q = fold(si.value.trim());
    if (q.length < 2) { so.innerHTML = idle(); return; }
    if (!idx) { so.innerHTML = '<p class="none">…</p>'; load(); return; }
    var z = tqFind(q, idx, xs, 6, 30);
    if (!z.ex.length && !z.hit.length) { so.innerHTML = '<p class="none">' + esc(hs.dataset.none) + '</p><p class="mh">' + W.go + "</p><ul>" + W.links.map(function (x) { return row(x[1], x[0], x[2]); }).join("") + "</ul>"; return; }
    so.innerHTML = (z.said ? '<p class="none">' + esc(z.said) + "</p>" : "") + "<ul>" + z.ex.map(function (x) { return row(x[2], x[0], "", x[1], tqFind.pic(x)); }).join("") + z.hit.map(function (x) { return row(x[2], x[0], x[3] + (x[4] ? ", " + x[4] + " kcal" : ""), "", tqFind.pic(x)); }).join("") + "</ul>" +
      (z.tot > 30 && W.all ? '<p class="sa"><a href="/search/?q=' + encodeURIComponent(si.value.trim()) + '">' + W.all.replace("{n}", z.tot.toLocaleString(lang)) + "</a></p>" : "");
    so.scrollTop = 0;
  }
  function search(q) {
    if (!sd) {
      sd = dialog("sd", hs.getAttribute("aria-label"));
      sd.innerHTML = '<div class="sb"><div class="srw"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="' + esc(hs.dataset.ph) + '" aria-label="' + esc(hs.dataset.ph) + '"><button class="sx" type="button" aria-label="' + esc(hs.dataset.cancel) + '">' + X + '</button></div><div class="so"></div></div>';
      si = sd.querySelector("input"); so = sd.querySelector(".so"); so.setAttribute("aria-live", "polite");
      var t = 0; si.addEventListener("input", function () { cancelAnimationFrame(t); t = requestAnimationFrame(find); });
      sd.querySelector(".sx").addEventListener("click", function () { sd.close(); });
      so.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { si.value = b.textContent; find(); si.focus(); } });
      // arrows walk through the answers, Enter opens the first one
      sd.addEventListener("keydown", function (e) {
        var as = [].slice.call(so.querySelectorAll("a,button")), k = as.indexOf(D.activeElement);
        if (e.key == "ArrowDown") { e.preventDefault(); (as[k + 1] || as[0] || si).focus(); }
        else if (e.key == "ArrowUp") { e.preventDefault(); (k > 0 ? as[k - 1] : si).focus(); }
        else if (e.key == "Enter" && D.activeElement == si && si.value.trim().length > 1) { var a = so.querySelector("a"); if (a) { e.preventDefault(); a.click(); } }
      });
    }
    if (q) si.value = q;
    up(sd); find(); load(); si.focus(); si.select();
    if (window.tq1) tq1("site:search");
  }
  hs.addEventListener("click", function () { search(); });
  D.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-search]"); if (b) { e.preventDefault(); search(b.dataset.search); } });
  D.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey ? e.key.toLowerCase() != "k" : e.key != "/") return;
    if (e.key == "/" && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName)) return;
    if (D.querySelector("dialog[open]")) return;
    e.preventDefault(); search();
  });

  // 4. the phone menu: the whole site on one screen, search first
  var md;
  mb.addEventListener("click", function (e) {
    e.preventDefault();
    if (!md) {
      md = dialog("md", mb.textContent);
      md.innerHTML = '<div class="mt"><span class="logo"><i></i>Toquebook</span><button class="sx" type="button" aria-label="' + esc(W.close) + '">' + X + '</button></div><button class="ms" type="button"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>' + esc(W.ph) + "</button>" +
        '<nav aria-label="' + esc(mb.textContent) + '">' + W.order.map(function (k) { var g = M[k]; return '<details name="mm"><summary>' + esc(g.t) + '</summary><p><a class="mm1" href="' + g.u + '">' + esc(g.a) + "</a></p>" + cols(g) + "</details>"; }).join("") + "</nav>" +
        '<div class="mb2"><a class="btn p" href="' + W.app[1] + '">' + esc(W.app[0]) + '</a><span class="lng">' + top.querySelector(".lng").innerHTML + "</span></div>";
      md.querySelector(".sx").addEventListener("click", function () { md.close(); });
      md.querySelector(".ms").addEventListener("click", function () { md.close(); search(); });
    }
    up(md);
  });

  // 404: the words of the address go through the search, so an old or mistyped link still leads to the dish
  var nf = D.querySelector(".nf");
  if (nf) {
    var seg = location.pathname.split("/").filter(Boolean), es = seg[0] == "es", say = nf.querySelector(".nfs");
    var slug = seg[seg.length - 1] || ""; try { slug = decodeURIComponent(slug); } catch (e) {}
    var words = fold(slug.replace(/\.html?$/, "").replace(/-[0-9a-f]{8}$/, "").replace(/[-_+]/g, " "));
    if (es) { nf.lang = "es"; nf.querySelector("h1").textContent = "Esta página no existe"; nf.querySelector(".lead").innerHTML = 'Prueba con las <a href="/es/recetas/">fichas técnicas</a>, las <a href="/es/herramientas/">calculadoras</a> o el <a href="/es/">inicio</a>.'; }
    if (words.length > 2) fetch(es ? hs.dataset.src.replace("/q.json", "/q-es.json").replace(/\?.*/, "") : hs.dataset.src).then(function (r) { return r.json(); }).then(function (j) {
      var z = tqFind.load(j); z = tqFind(words, z[0], z[1], 3, 6);
      var l = z.ex.map(function (x) { return row(x[2], x[0], "", x[1], tqFind.pic(x)); }).concat(z.hit.map(function (x) { return row(x[2], x[0], x[3], "", tqFind.pic(x)); })).slice(0, 6);
      if (l.length) { say.innerHTML = "<h2>" + (es ? "Quizá buscabas" : "Were you looking for") + "</h2><ul>" + l.join("") + "</ul>"; say.hidden = false; }
    }).catch(function () {});
  }

  // 5. the last recipes opened on this phone or computer: kept in the browser only, shown in the empty search
  var h1 = D.querySelector("main h1");
  if (h1 && /\/(r|recipes|recetas|meal-prep|52-weeks|52-semanas)\/[^/]+\/$/.test(location.pathname)) {
    var me = [h1.textContent.trim(), location.pathname, lang], im = D.querySelector('main img[src^="/img/big/"],main img[src^="/img/dish/"]');
    if (im) me.push(im.getAttribute("src").replace(/.*\/|\.webp.*/g, ""));
    put(SEEN, [me].concat((get(SEEN) || []).filter(function (x) { return x && x[1] != me[1]; })).slice(0, 12));
  }

  // a row of pictures or a wide table that scrolls sideways can be reached and moved with the keyboard
  D.querySelectorAll(".shots,.tw,.sf .alg,.jump").forEach(function (x) { if (x.scrollWidth > x.clientWidth + 2 && !x.querySelector("a,button,input")) x.tabIndex = 0; });

  // a table or list with a filter field above it (glossary, reference tables)
  var tf = D.querySelector("input.tf"), tw = D.querySelector("[data-tf]");
  if (tf && tw) tf.addEventListener("input", function () {
    var q = fold(tf.value.trim());
    tw.querySelectorAll(".tfs").forEach(function (sec) { var k = 0; sec.querySelectorAll("tbody tr,li").forEach(function (r) { var ok = !q || fold(r.textContent).indexOf(q) >= 0; r.hidden = !ok; if (ok) k++; }); sec.hidden = !k;
      // a folded module opens while it holds a match, and folds again with an empty field
      sec.querySelectorAll("details").forEach(function (d) { if (d.dataset.o == null) d.dataset.o = d.open ? 1 : ""; d.hidden = !d.querySelector("li:not([hidden])"); d.open = q ? true : !!d.dataset.o; });
    });
  });

  // the footer on a phone: five names, each opens its links
  if (matchMedia("(max-width:620px)").matches) D.querySelectorAll(".fg h2.ft").forEach(function (h) {
    var b = D.createElement("button"); b.type = "button"; b.className = "ftb"; b.textContent = h.textContent; b.setAttribute("aria-expanded", "false"); h.replaceChildren(b);
    h.closest(".fg").classList.add("fo"); b.onclick = function () { b.setAttribute("aria-expanded", h.parentNode.classList.toggle("on")); };
  });

  // a long page: the bar with its parts stays under the header and marks the part on screen
  var bar = D.querySelector(".wbar"), raf = 0, on = null; if (!bar) return;
  var parts = [].map.call(bar.children, function (a) { return { a: a, x: D.getElementById(a.hash.slice(1)) }; });
  function mark() {
    raf = 0; var k = null; parts.forEach(function (p) { if (!p.x) return; var r = p.x.getBoundingClientRect(); p.a.hidden = !r.height; if (r.height && r.top < 170) k = p; });
    if (k == on) return; on = k;
    parts.forEach(function (p) { if (p == k) p.a.setAttribute("aria-current", "true"); else p.a.removeAttribute("aria-current"); });
    if (k) bar.scrollTo({ left: k.a.offsetLeft - 24, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); else bar.scrollTo({ left: 0 });
  }
  function soon() { if (!raf) raf = requestAnimationFrame(mark); }
  addEventListener("scroll", soon, { passive: true }); D.addEventListener("input", soon); D.addEventListener("click", soon); mark();
})();

// the southern half of the world has its own order of weeks: the reader's choice, or the time zone
window.tqSouth = function () {
  var h = ""; try { h = localStorage.getItem("tq-half"); } catch (e) {}
  if (h) return h == "south";
  var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  return /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Noumea|Tongatapu|Apia)|^America\/(Argentina|Buenos_Aires|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Lima|Bahia|Campo_Grande|Cuiaba|Punta_Arenas)|^Africa\/(Johannesburg|Harare|Windhoek|Maputo|Gaborone|Lusaka|Maseru|Mbabane)|^Indian\/(Mauritius|Reunion|Antananarivo)/.test(z);
};
