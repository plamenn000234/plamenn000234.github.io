{
  const root = document.documentElement, $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** A film in both formats. It is asked for only when it is needed. */
  function film(name, loop) {
    const v = document.createElement('video'); v.muted = v.playsInline = true; v.loop = loop; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    for (const [e, t] of [['webm', 'video/webm; codecs="vp9"'], ['mp4', 'video/mp4']]) { const s = document.createElement('source'); s.src = `art/${name}.${e}`; s.type = t; v.append(s); }
    return v;
  }
  /** Shows `v` in its place once it has a picture, and only then hides the other one: never a frame without him. */
  function show(v, other, then) {
    const now = () => { v.classList.add('on'); then?.(); if (other) requestAnimationFrame(() => { other.classList.remove('on'); other.pause(); }); };
    v.play().then(() => (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(now) : now())).catch(() => then?.());      // a phone that saves power plays nothing: the painting has him too
  }
  const seen = (node, on, margin = '0px') => new IntersectionObserver((l) => on(l.at(-1).isIntersecting), { rootMargin: margin }).observe(node);

  // 1. He lights up once, then he burns.
  const lit = () => root.classList.remove('dark'), hearth = $('hearth');
  if (!calm) {
    const open = film('open', false), burn = film('burn', true); hearth.append(burn, open);
    let begun = false, there = true;
    const begin = () => { if (begun) return; begun = true; show(open, null, () => setTimeout(lit, 210)); };                // frame 6: he flares up
    if (open.readyState > 2) begin(); else open.addEventListener('canplay', begin, { once: true });
    // a slow line must not leave anybody in the dark
    setTimeout(() => { if (!begun) { begun = true; lit(); burn.readyState > 2 ? show(burn) : burn.addEventListener('canplay', () => show(burn), { once: true }); } }, 1600);
    open.addEventListener('ended', () => show(burn, open));
    seen(hearth, (is) => { if (is === there) return; there = is; const v = hearth.querySelector('.on'); if (v) is ? v.play().catch(() => {}) : v.pause(); });
    document.querySelector('.him').addEventListener('click', () => { if (!burn.classList.contains('on')) return; open.currentTime = .16; show(open, burn); });   // he flares up again
  }

  // 2. The garlic. The numbers of the lesson in the app (GARLIC in course.js), a little quicker.
  const box = $('garlic'), knob = $('heat'), act = $('act'), cue = $('cue'), level = $('level');
  const NAMES = ['Low', 'Medium', 'Medium high', 'High'], GOES = [.2, .45, .68, .96], SECS = 13;
  const CUES = [[.4, 'Raw. A sharp smell, no colour.'], [.8, 'Pale. It starts to smell sweet.'], [1.28, 'Golden. Sweet and nutty.'], [9, 'Brown at the edges. Bitter in a moment.']];
  let on = false, c = 0, x = .3, heat = 2, last = 0, raf = 0, near = false, over = false, kick = 0;
  const say = (t) => { if (cue.textContent !== t) cue.textContent = t; }, put = (k, v) => box.style.setProperty(k, v);
  function turn() { heat = +knob.value; put('--heat', heat); level.textContent = NAMES[heat]; knob.setAttribute('aria-valuetext', NAMES[heat]); kick = 1; }
  function colour() { put('--gold', Math.max(0, Math.min(1, c)).toFixed(3)); put('--burnt', Math.max(0, Math.min(1, c - 1)).toFixed(3)); }
  function stop(t, again) { on = false; over = true; put('--on', 0); say(t); act.textContent = again; }
  act.addEventListener('click', () => {
    if (!on) { on = true; over = false; c = 0; x = .3; put('--on', 1); colour(); say(CUES[0][1]); act.textContent = 'Take it off the heat'; wake();
      if (act.getBoundingClientRect().bottom < innerHeight * .8 || box.querySelector('.stage').getBoundingClientRect().top < 0) act.scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' }); return; }
    if (c < .8) return say('Still pale. It hasn’t flavoured the oil yet.'), void (hold = 2.4);
    if (c <= 1.28) { kick = 2.2; return stop('Golden, and out of the heat in time. Tomatoes in, and it is nearly pasta.', 'Once more'); }
    stop('Too dark. Bitter garlic can’t be saved. New oil, new garlic: it costs three minutes.', 'New oil, new garlic');
  });
  knob.addEventListener('input', turn); turn();

  // he: four sizes in one film, two by two; the size he is drawn from is the heat
  const size = $('size'), pen = size.getContext('2d'); let him = null, still = null, hold = 0;
  function he() {
    const v = him && him.readyState > 1 && !him.paused ? him : still; if (!v) return;
    const k = 1 + Math.sin(Math.min(1, kick) * Math.PI) * .035 * Math.max(1, kick); pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(v, heat % 2 * 400 + 1, (heat >> 1) * 480 + 1, 398, 478, 200 - 200 * k, 480 - 480 * k, 400 * k, 480 * k);
  }
  // small drops of fat jump in the pan
  const drops = $('drops'), ink = drops.getContext('2d'); let all = [];
  function spit(dt) {
    const w = drops.clientWidth, h = drops.clientHeight, k = Math.min(2, devicePixelRatio), much = on ? Math.max(0, (x - .15) * 1.1) : 0;
    if (drops.width !== Math.round(w * k)) { drops.width = Math.round(w * k); drops.height = Math.round(h * k); }
    if (Math.random() < dt * much * 40) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()); all.push({ x: w * (.5 + Math.cos(a) * r * .38), y: h * (.66 + Math.sin(a) * r * .24), t: 0, s: w / 330 * (1 + Math.random() * 1.4), l: .4 + Math.random() * .35, v: (Math.random() - .5) * 34, u: 46 + Math.random() * 60 }); }
    ink.setTransform(k, 0, 0, k, 0, 0); ink.clearRect(0, 0, w, h); ink.fillStyle = '#ffe9b0';
    for (const d of all) { d.t += dt; ink.globalAlpha = Math.max(0, Math.min(1, (1 - d.t / d.l) * 2.4)); ink.beginPath(); ink.arc(d.x + d.v * d.t, d.y - d.u * d.t * 1.7 + 230 * d.t * d.t, d.s, 0, 6.29); ink.fill(); }
    ink.globalAlpha = 1; all = all.filter((d) => d.t < d.l);
  }
  function tick(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; kick = Math.max(0, kick - dt * 2.6); hold -= dt;
    if (on) {
      x += (GOES[heat] - x) * (1 - Math.exp(-dt / 2.2)); c = Math.min(2, c + dt / SECS * Math.exp(2 * (x - .2))); colour();
      if (c >= 1.98) stop('Too dark. Bitter garlic can’t be saved. New oil, new garlic: it costs three minutes.', 'New oil, new garlic'); else if (hold <= 0) say(CUES.find(([to]) => c < to)[1]);
    }
    he(); if (!calm) spit(dt); if (near && (!calm || on || kick > 0)) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  knob.addEventListener('input', wake);
  seen(box, (is) => {
    near = is; if (!is) return him?.pause();
    if (!still) { const i = new Image(); i.onload = () => { still = i; wake(); }; i.src = 'art/heat.webp'; if (!calm) him = film('heat', true); }
    him?.play().catch(() => {}); last = performance.now(); wake();
  }, '300px');

  // 5. the other plates are there before anybody asks for them
  seen(document.querySelector('.swap'), (is) => { if (is) for (const i of document.querySelectorAll('.dish img')) i.loading = 'eager'; }, '600px');

  // 8. A log for him. While he eats, a second tap does nothing.
  const fire = $('fire'), feed = $('feed'); let rest = null, log = null;
  seen(fire, (is) => { if (calm) return; if (is && !rest) { rest = film('rest', true); log = film('log', false); fire.append(rest, log); log.addEventListener('ended', () => { rest.currentTime = 0; show(rest, log); }); } const v = fire.querySelector('.on') ?? rest; is ? (v.classList.contains('on') ? v.play().catch(() => {}) : show(v)) : v?.pause(); }, '200px');
  if (calm) feed.remove(); else feed.addEventListener('click', () => { if (log && rest?.classList.contains('on')) { log.currentTime = 0; show(log, rest); } });
}
