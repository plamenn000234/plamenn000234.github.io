/* eslint-disable @typescript-eslint/ban-ts-comment -- generated SVG drawing code */
// @ts-nocheck
// Step-by-step technique pictures for lessons: 4 numbered frames, drawn in SVG in the same technical-sheet style
// as learnArt.ts (graphite lines, light greys, one orange accent for the action). Our own drawings, offline.
const INK = "#1A1D21", G1 = "#F4F5F7", G2 = "#E2E5E9", G3 = "#C5CBD2", G4 = "#8A929C", AC = "#C2410C", AC2 = "#F3C9B3", AC3 = "#E58A5E", W1 = "#FFFFFF", YK = "#F2B53A", WA = "#CFE3F2";
const ln = (d, o = {}) => `<path d="${d}" fill="${o.f || "none"}" stroke="${o.c || INK}" stroke-width="${o.w || 1.6}" stroke-linecap="round" stroke-linejoin="round"${o.da ? ` stroke-dasharray="${o.da}"` : ""}/>`;
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.fs || 9}" font-weight="${o.fw || 700}" text-anchor="${o.a || "middle"}" style="fill:${o.c || INK}">${s}</text>`;
const rect = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 3}" fill="${o.f || G1}" stroke="${o.c || INK}" stroke-width="${o.w || 1.5}"/>`;
const circ = (x, y, r, o = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.f || G1}" stroke="${o.c || INK}" stroke-width="${o.w || 1.5}"/>`;
const ell = (x, y, rx, ry, o = {}) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${o.f || G1}" stroke="${o.c || INK}" stroke-width="${o.w || 1.5}"/>`;
const g = (t, s) => `<g transform="${t}">${s}</g>`;
/** Arrow in the accent colour. */
const arr = (x1, y1, x2, y2, o = {}) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 6, p = (d) => `${(x2 - h * Math.cos(a + d)).toFixed(1)},${(y2 - h * Math.sin(a + d)).toFixed(1)}`; return ln(`M${x1},${y1} L${x2},${y2}`, { c: o.c || AC, w: 2 }) + `<polygon points="${x2},${y2} ${p(0.5)} ${p(-0.5)}" fill="${o.c || AC}"/>`; };
const carr = (d, x2, y2, a, o = {}) => { const h = 6, p = (k) => `${(x2 - h * Math.cos(a + k)).toFixed(1)},${(y2 - h * Math.sin(a + k)).toFixed(1)}`; return ln(d, { c: o.c || AC, w: 2 }) + `<polygon points="${x2},${y2} ${p(0.5)} ${p(-0.5)}" fill="${o.c || AC}"/>`; };
const board = (y = 62) => rect(6, y, 108, 20, { f: G1, r: 4 });
/** Chef's knife, tip at (x,y), rotated by r degrees, blade length L. */
const knife = (x, y, r = 0, L = 46) => g(`translate(${x},${y}) rotate(${r})`, `<path d="M0,0 L${L},-2 L${L},-9 C${L * 0.6},-10 ${L * 0.25},-7 0,0 Z" fill="${W1}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` + ln(`M2,0 L${L},-2`, { c: AC, w: 1.4 }) + rect(L, -9, 24, 7, { f: INK, r: 2, w: 1 }));
const flame = (x, y, s = 1) => g(`translate(${x},${y}) scale(${s})`, `<path d="M0,0 C-6,-4 -4,-10 0,-16 C1,-11 6,-9 5,-4 C5,-1 3,0 0,0 Z" fill="${AC3}" stroke="${AC}" stroke-width="1"/>`);
/** Burner flames with their base at y; under a pot (base low in the frame) they are drawn smaller so they do not touch it. */
const flames = (x, y, n = 3, gap = 12) => { const lo = y >= 80, s = lo ? 0.62 : 1, by = lo ? 89 : y, gp = lo ? gap * 0.8 : gap; return Array.from({ length: n }, (_, i) => flame(x + 2 + i * gp, by, s)).join(""); };
const pan = (x, y, w = 70) => ln(`M${x},${y} L${x + 6},${y + 14} L${x + w - 6},${y + 14} L${x + w},${y}`, { f: G2 }) + ln(`M${x + w},${y + 3} L${x + w + 26},${y - 2}`, { w: 4 });
const pot = (x, y, w = 60, h = 44, wl = 0.6, o = {}) => (wl ? `<rect x="${x + 1}" y="${y + h * (1 - wl)}" width="${w - 2}" height="${h * wl - 1}" fill="${o.wf || WA}"/>` : "") + ln(`M${x},${y} L${x},${y + h} L${x + w},${y + h} L${x + w},${y}`) + ln(`M${x - 6},${y + 6} L${x},${y + 6} M${x + w},${y + 6} L${x + w + 6},${y + 6}`, { w: 3 });
const bubbles = (x, y, n = 4, gap = 10) => Array.from({ length: n }, (_, i) => circ(x + i * gap, y - (i % 2) * 5, 2.2, { f: W1, w: 1 })).join("");
/** Probe with a small display. */
const probe = (x, y, t, len = 34) => ln(`M${x},${y} L${x},${y - len}`, { w: 2 }) + rect(x - 16, y - len - 16, 32, 15, { f: INK, r: 3, w: 1 }) + T(x, y - len - 5.5, t, { fs: 8.5, c: "#FF9A5C" });
/** Small note inside a frame; long notes are left out (the caption under the frame says it). */
const lab = (x, y, s, o = {}) => (s.length > 24 ? "" : T(x, y, s, { fs: 8.5, fw: 600, c: G4, ...o }));
/** A step strip: the steps as a short numbered list (no pictures). Frames keep their old drawings in the source but only the captions show. */
const strip = (t, sub, frames, _ph = "") => `<figure class="lart lsteps ltext"><figcaption><b>${t}</b><small>${sub}</small></figcaption><ol class="sgr">${frames.map(([, c], i) => `<li><span><i>${i + 1}</i>${c}</span></li>`).join("")}</ol></figure>`;

// little shapes
const onionHalf = (x, y, s = 1) => g(`translate(${x},${y}) scale(${s})`, `<path d="M-26,0 A26,22 0 0 1 26,0 Z" fill="${W1}" stroke="${INK}" stroke-width="1.5"/>` + [16, 9].map((r) => ln(`M${-r - 4},0 A${r + 4},${r} 0 0 1 ${r + 4},0`, { c: G3, w: 1.1 })).join("") + ln("M26,0 L32,-2", { w: 1.5 }));
const fishSide = (x, y, s = 1, o = {}) => g(`translate(${x},${y}) scale(${s})`, `<path d="M-40,0 C-28,-16 14,-18 30,0 C14,18 -28,16 -40,0 Z" fill="${o.f || G1}" stroke="${INK}" stroke-width="1.5"/><path d="M30,0 L44,-11 L42,0 L44,11 Z" fill="${G2}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` + circ(-30, -3, 2, { f: INK, w: 0 }) + ln("M-22,-10 C-20,-4 -20,4 -22,10", { c: G4, w: 1.1 }));
const egg = (x, y, s = 1) => g(`translate(${x},${y}) scale(${s})`, `<path d="M0,-14 C9,-14 12,0 12,5 C12,12 6,16 0,16 C-6,16 -12,12 -12,5 C-12,0 -9,-14 0,-14 Z" fill="${W1}" stroke="${INK}" stroke-width="1.5"/>`);
const friedYolk = (x, y, r = 6) => circ(x, y, r, { f: YK, c: AC, w: 1.2 });
const bowl = (x, y, w = 56, o = {}) => (o.fill ? `<path d="M${x + 3},${y + 4} L${x + w - 3},${y + 4} C${x + w - 6},${y + 26} ${x + 6},${y + 26} ${x + 3},${y + 4} Z" fill="${o.fill}"/>` : "") + ln(`M${x},${y} C${x + 2},${y + 30} ${x + w - 2},${y + 30} ${x + w},${y}`) + ln(`M${x - 3},${y} L${x + w + 3},${y}`);
const whisk = (x, y, r = -30) => g(`translate(${x},${y}) rotate(${r})`, ln("M0,0 L0,-26", { w: 3 }) + ln("M0,0 C-7,8 -7,20 0,24 C7,20 7,8 0,0 M0,0 C-3,8 -3,20 0,24 C3,20 3,8 0,0", { w: 1.1 }));
const tray = (x, y, w = 90) => ln(`M${x},${y} L${x + 4},${y + 8} L${x + w - 4},${y + 8} L${x + w},${y}`, { f: G2 });
const potato = (x, y, s = 1) => g(`translate(${x},${y}) scale(${s})`, `<path d="M-20,-2 C-20,-14 18,-16 22,-4 C25,8 10,14 0,13 C-14,12 -20,8 -20,-2 Z" fill="#EAD9B5" stroke="${INK}" stroke-width="1.5"/>` + circ(-6, -4, 1.3, { f: G4, w: 0 }) + circ(9, 4, 1.3, { f: G4, w: 0 }));
const tick = (x, y) => circ(x, y, 8, { f: "#1F7A3A", c: "#1F7A3A" }) + ln(`M${x - 4},${y} L${x - 1},${y + 3} L${x + 4},${y - 3}`, { c: W1, w: 1.8 });
const cross = (x, y) => circ(x, y, 8, { f: AC, c: AC }) + ln(`M${x - 3},${y - 3} L${x + 3},${y + 3} M${x + 3},${y - 3} L${x - 3},${y + 3}`, { c: W1, w: 1.8 });

const S = {};

S["veg-prep"] = () => strip("Dicing an onion", "Root on: it holds the layers together while you cut.", [
  [board() + onionHalf(54, 62) + knife(10, 30, 0, 42) + arr(70, 22, 70, 36) + lab(60, 14, "halve through the root"), "Halve through the root, peel, lay flat"],
  [board() + onionHalf(60, 62) + [44, 52, 60, 68].map((x) => ln(`M${x},${62 - 18 + Math.abs(x - 56) / 3} L${x},62`, { c: AC, w: 1.3 })).join("") + lab(60, 14, "cuts towards the root, not through"), "Vertical cuts, stop before the root"],
  [board() + onionHalf(60, 62) + [50, 56].map((y) => ln(`M30,${y} L70,${y}`, { c: AC, w: 1.3, da: "3 2" })).join("") + knife(96, 53, 180, 36) + lab(60, 14, "1–2 cuts, knife flat"), "One or two flat cuts towards the root"],
  [board() + onionHalf(60, 62) + [40, 48, 56].map((x) => ln(`M${x},44 L${x - 2},62`, { c: AC, w: 1.3 })).join("") + Array.from({ length: 6 }, (_, i) => rect(12 + (i % 3) * 7, 52 + Math.floor(i / 3) * 6, 5, 5, { f: W1, r: 1, w: 1 })).join("") + lab(60, 14, "claw grip, slice across"), "Slice across: even dice fall away"],
]);

S["standard-cuts"] = () => strip("Plank, stick, dice", "Square off first, then every piece is the same size.", [
  [board() + rect(30, 40, 56, 22, { f: "#F6C08A", r: 8 }) + ln("M36,40 L36,62 M80,40 L80,62", { c: AC, w: 1.4, da: "3 2" }) + lab(60, 30, "square off 4 sides"), "Square off the vegetable (trim to stock)"],
  [board() + [0, 1, 2, 3].map((i) => rect(28 + i * 3, 42 + i * 5, 54, 4, { f: "#F6C08A", r: 1, w: 1 })).join("") + lab(60, 30, "planks 3 mm"), "Cut even planks: 3 mm for brunoise"],
  [board() + Array.from({ length: 7 }, (_, i) => rect(26 + i * 9, 48, 5, 14, { f: "#F6C08A", r: 1, w: 1 })).join("") + lab(60, 38, "sticks 3 × 3 mm"), "Stack the planks, cut sticks"],
  [board() + Array.from({ length: 18 }, (_, i) => rect(30 + (i % 6) * 9, 46 + Math.floor(i / 6) * 6, 4.5, 4.5, { f: "#F6C08A", r: 0.8, w: 0.9 })).join("") + lab(60, 36, "3 × 3 × 3 mm"), "Line them up, cross-cut into cubes"],
]);

const tourne = () => strip("Tourné potato", "7 even faces, 5 cm long: the same cooking time for every piece.", [
  [board() + potato(60, 50, 1.2) + ln("M30,50 L90,50", { c: AC, w: 1.3, da: "3 2" }) + lab(60, 22, "cut to 5 cm blocks"), "Cut into blocks about 5 × 2.5 cm"],
  [board() + g("translate(60,48)", `<path d="M-10,-14 C-16,-6 -16,6 -10,14 L10,14 C16,6 16,-6 10,-14 Z" fill="#EAD9B5" stroke="${INK}" stroke-width="1.5"/>`) + carr("M30,30 C40,22 50,24 54,30", 54, 30, 0.9) + lab(60, 14, "turning knife, curved stroke"), "Curved strokes top to bottom"],
  [board() + g("translate(60,48)", `<path d="M-9,-14 C-15,-6 -15,6 -9,14 L9,14 C15,6 15,-6 9,-14 Z" fill="#EAD9B5" stroke="${INK}" stroke-width="1.5"/>` + ln("M-3,-14 C-6,-5 -6,5 -3,14 M3,-14 C6,-5 6,5 3,14", { c: G4, w: 1 })) + carr("M84,30 C80,40 80,50 84,58", 84, 58, 1.4) + lab(60, 14, "turn a little, repeat"), "Turn and repeat: 7 faces"],
  [board() + [0, 1, 2].map((i) => g(`translate(${36 + i * 24},50)`, `<path d="M-8,-12 C-13,-5 -13,5 -8,12 L8,12 C13,5 13,-5 8,-12 Z" fill="#EAD9B5" stroke="${INK}" stroke-width="1.3"/>`)).join("") + lab(60, 26, "all the same size"), "Hold in cold water until cooking"],
]);

S["knife-safety"] = () => strip("Safe board, safe grip", "A board that moves and a flat hand cause most cuts.", [
  [rect(6, 66, 108, 8, { f: "#9CC7A4", r: 2, w: 1 }) + board(48) + lab(60, 40, "damp cloth under the board") + tick(100, 22), "Damp cloth or mat: the board stays put"],
  [board() + g("translate(46,44)", `<path d="M-12,0 C-12,-14 10,-16 14,-4 L18,14 L-10,14 Z" fill="#F1D3BD" stroke="${INK}" stroke-width="1.4"/>` + ln("M-6,2 C-2,6 4,6 8,2", { c: G4, w: 1 })) + knife(54, 58, -60, 36) + lab(60, 14, "fingertips tucked, knuckles guide"), "Claw grip: knuckles guide the blade"],
  [board() + knife(20, 58, 0, 48) + lab(60, 30, "pinch grip on the blade") + circ(68, 55, 4, { f: AC2, c: AC, w: 1.2 }), "Pinch grip: thumb and finger on the blade"],
  [ln("M44,8 L40,82 M58,8 L56,82 M66,8 L70,82 M80,8 L84,82", { w: 1.6 }) + `<path d="M44,8 L58,8 L56,82 L40,82 Z M66,8 L80,8 L84,82 L70,82 Z" fill="${G2}"/>` + g("translate(36,22) rotate(92)", rect(-16, -4, 16, 8, { f: INK, r: 2, w: 1 }) + `<path d="M0,-3 L36,1 L0,4 Z" fill="${W1}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`) + T(22, 72, "tip", { fs: 8.5, c: AC }) + arr(98, 50, 98, 26) + T(104, 60, "\"behind\"", { fs: 8, c: AC, a: "end" }), "Carry it point down, say \"knife\""],
]);

S["hygiene-standards"] = () => strip("Hand wash: 20 seconds", "Before work, after raw food, bins, phone, toilet and every break.", [
  [g("translate(60,48)", ln("M-30,-30 L-30,-20 L10,-20", { w: 3 }) + `<path d="M10,-20 L10,-12" stroke="${WA}" stroke-width="4"/>` + ln("M-40,10 L40,10 L34,30 L-34,30 Z", { f: G2 })) + lab(60, 84, "warm water, soap"), "Wet hands, take soap"],
  [g("translate(60,46)", `<path d="M-24,-4 C-24,-18 -4,-20 0,-8 C4,-20 24,-18 24,-4 L18,16 L-18,16 Z" fill="#F1D3BD" stroke="${INK}" stroke-width="1.4"/>`) + carr("M36,30 C46,22 74,22 84,30", 84, 30, 0.6) + lab(60, 84, "palms, backs, between fingers"), "Palms, backs, between the fingers"],
  [g("translate(60,46)", `<path d="M-18,-10 C-18,-20 0,-22 6,-12 L20,6 L-4,16 L-20,8 Z" fill="#F1D3BD" stroke="${INK}" stroke-width="1.4"/>` + circ(-2, -6, 6, { f: AC2, c: AC, w: 1 })) + lab(60, 84, "thumbs, nails, wrists"), "Thumbs, fingertips, wrists"],
  [rect(36, 18, 48, 40, { f: W1 }) + ln("M42,30 L78,30 M42,38 L78,38", { c: G3, w: 1 }) + lab(60, 72, "paper towel, tap off with it") + tick(98, 20), "Rinse, dry with paper, tap off with it"],
]);

const SK = "#F3E1C7";
const drum = (x, y, r = 0, s = 1) => g(`translate(${x},${y}) rotate(${r}) scale(${s})`, `<path d="M-14,0 C-14,-10 6,-11 8,-3 L20,-1.5 L20,1.5 L8,3 C6,11 -14,10 -14,0 Z" fill="${SK}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` + circ(22, -2, 2.6, { f: W1, w: 1.2 }) + circ(22, 2, 2.6, { f: W1, w: 1.2 }));
const thigh = (x, y, r = 0, s = 1) => g(`translate(${x},${y}) rotate(${r}) scale(${s})`, `<path d="M-12,-8 C-4,-13 10,-10 12,-2 C13,6 4,11 -6,10 C-13,8 -16,-4 -12,-8 Z" fill="${SK}" stroke="${INK}" stroke-width="1.4"/>`);
const breast = (x, y, r = 0, s = 1) => g(`translate(${x},${y}) rotate(${r}) scale(${s})`, `<path d="M-16,4 C-16,-8 2,-12 16,-4 C10,6 -2,10 -16,4 Z" fill="${SK}" stroke="${INK}" stroke-width="1.4"/>`);
const wing = (x, y, r = 0, s = 1) => g(`translate(${x},${y}) rotate(${r}) scale(${s})`, `<path d="M-10,0 L0,-6 L12,-2 L14,4 L2,4 L-4,8 Z" fill="${SK}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`);
const bird = (x, y) => g(`translate(${x},${y})`, drum(-30, 8, 150, 0.9) + drum(30, 8, 30, 0.9) + `<path d="M-28,4 C-28,-18 28,-18 28,4 C28,14 -28,14 -28,4 Z" fill="${SK}" stroke="${INK}" stroke-width="1.5"/>` + ln("M0,-14 L0,12", { c: G3, w: 1.1 }));
S["poultry-breakdown"] = () => strip("Chicken in 8", "Yellow board. Bones go to stock.", [
  [bird(60, 46) + ln("M28,40 C34,48 38,56 34,62", { c: AC, w: 1.8, da: "3 2" }) + lab(60, 84, "pop the hip joint"), "Legs: cut the skin, pop the joint, keep the oyster"],
  [g("translate(60,46)", drum(4, 6, 0, 1.2) + thigh(-14, -2, 0, 1.2)) + ln("M50,26 L46,64", { c: AC, w: 1.8, da: "3 2" }) + lab(60, 84, "split on the fat line"), "Thigh and drumstick on the fat line"],
  [g("translate(60,50)", `<path d="M-30,4 C-30,-16 30,-16 30,4 C30,12 -30,12 -30,4 Z" fill="${SK}" stroke="${INK}" stroke-width="1.5"/>` + ln("M0,-12 L0,10", { c: AC, w: 1.8, da: "3 2" })) + knife(66, 30, 100, 30) + lab(60, 84, "along the keel bone"), "Wishbone out, breasts along the keel"],
  [breast(30, 26) + breast(84, 26, 180) + thigh(28, 52, 0, 0.9) + thigh(88, 52, 180, 0.9) + drum(50, 72, 0, 0.75) + drum(76, 72, 180, 0.75) + wing(58, 22, 0, 0.8) + wing(58, 46, 180, 0.8), "8 pieces; the carcass goes to stock"],
]);

S["fish-prep"] = () => strip("Filleting a round fish", "Long smooth strokes, the blade flat on the bones.", [
  [fishSide(58, 46) + carr("M20,22 L30,26", 30, 26, 0.4) + lab(60, 82, "scale tail to head, gut, rinse"), "Scale, gut and rinse the blood line"],
  [fishSide(58, 46) + ln("M30,30 C34,38 34,54 30,62", { c: AC, w: 1.8 }) + lab(60, 82, "cut behind the head and gill"), "Cut behind the head down to the bone"],
  [fishSide(58, 46) + ln("M30,40 C50,34 80,34 96,42", { c: AC, w: 1.8 }) + knife(96, 40, 180, 34) + lab(60, 82, "along the backbone"), "Along the backbone, blade flat"],
  [g("translate(60,44)", `<path d="M-40,0 C-28,-12 14,-14 34,-2 C14,10 -28,12 -40,0 Z" fill="#F7D3C0" stroke="${INK}" stroke-width="1.5"/>` + [-20, -10, 0, 10].map((x) => ln(`M${x},-4 L${x + 2},2`, { c: AC, w: 1.3 })).join("")) + lab(60, 82, "pin bones out, against the grain"), "Pin bones out with tweezers, weigh the yield"],
]);

S["fish-cooking"] = () => strip("Crisp skin fish", "Dry skin, hot pan, press, and cook 80 % on the skin.", [
  [g("translate(60,40)", `<path d="M-36,0 C-26,-10 14,-12 32,-2 C14,8 -26,10 -36,0 Z" fill="#F7D3C0" stroke="${INK}" stroke-width="1.5"/>` + [-18, -6, 6, 18].map((x) => ln(`M${x},-6 L${x + 3},4`, { c: AC, w: 1.2 })).join("")) + lab(60, 76, "score, dry with paper, salt"), "Score the skin, dry well, salt"],
  [pan(22, 46) + flames(40, 78) + rect(36, 38, 40, 6, { f: "#F7D3C0", r: 3, w: 1.2 }) + carr("M56,16 L56,32", 56, 32, Math.PI / 2) + lab(60, 12, "press 10–15 s"), "Skin down in hot oil, press flat"],
  [pan(22, 46) + flames(40, 78) + rect(36, 38, 40, 6, { f: "#F7D3C0", r: 3, w: 1.2 }) + `<rect x="36" y="38" width="40" height="3" fill="${AC2}"/>` + lab(60, 18, "opaque creeps up the side"), "Cook on the skin until almost through"],
  [pan(22, 46) + rect(36, 38, 40, 6, { f: "#C98B4C", r: 3, w: 1.2 }) + carr("M84,30 C92,22 92,14 84,10", 84, 10, -2.2) + lab(60, 84, "turn 20–30 s, serve skin up"), "Turn for a few seconds, serve skin up"],
]);

S["egg-cookery"] = () => strip("French omelette", "3 eggs, foaming butter, 30–40 seconds, no colour.", [
  [bowl(32, 34, 56, { fill: YK }) + whisk(74, 40, -20) + [0, 1, 2].map((i) => egg(20 + i * 14, 20, 0.5)).join("") + lab(60, 82, "beat 3 eggs, salt"), "Beat 3 eggs well, season"],
  [pan(22, 44) + flames(40, 76) + `<path d="M30,44 L84,44 L80,52 L34,52 Z" fill="${YK}"/>` + carr("M40,30 C50,22 66,22 74,30", 74, 30, 0.6) + lab(60, 14, "stir fast with a fork, 20–30 s"), "Into foaming butter, stir fast"],
  [pan(22, 44) + `<path d="M30,44 L84,44 L80,52 L34,52 Z" fill="${YK}"/>` + carr("M34,38 C30,30 40,26 48,32", 48, 32, 0.6) + lab(60, 14, "set 5 s, tilt, fold from the handle"), "Let it set, tilt the pan, fold"],
  [g("translate(60,50)", ell(0, 6, 40, 10, { f: W1 }) + `<path d="M-24,4 C-24,-6 24,-6 24,4 C24,10 -24,10 -24,4 Z" fill="${YK}" stroke="${INK}" stroke-width="1.4"/>`) + lab(60, 18, "pale, soft inside") + tick(100, 18), "Roll onto the plate: pale, no colour"],
]);

S["moist-methods"] = () => strip("Poached egg", "80–85 °C, trembling water, very fresh eggs.", [
  [pot(30, 30, 60, 44, 0.7) + flames(46, 84) + probe(98, 60, "82°", 26) + lab(50, 20, "no bubbles"), "Water at 80–85 °C, a splash of vinegar"],
  [pot(30, 30, 60, 44, 0.7) + carr("M44,40 C54,50 66,50 74,40", 74, 40, -0.6) + egg(60, 14, 0.55) + lab(60, 86, "gentle swirl, egg into the centre"), "Gentle swirl, egg into the centre"],
  [pot(30, 30, 60, 44, 0.7) + g("translate(60,56)", `<path d="M-14,0 C-14,-8 14,-8 14,0 C14,6 -14,6 -14,0 Z" fill="${W1}" stroke="${INK}" stroke-width="1.2"/>` + friedYolk(0, -1, 5)) + T(60, 20, "3 min", { fs: 12, c: AC }), "3 minutes: white set, yolk runny"],
  [bowl(30, 40, 60, { fill: WA }) + friedYolk(60, 48, 5) + lab(60, 22, "iced water, then 30 s to reheat"), "Hold in iced water, reheat 30 s to serve"],
]);

S["dry-methods"] = () => strip("Sear for a crust", "Dry surface, hot pan, do not move it.", [
  [rect(32, 40, 56, 16, { f: "#D88A82", r: 6 }) + rect(40, 24, 36, 10, { f: W1, r: 1, w: 1 }) + lab(60, 76, "pat dry with paper, season"), "Pat the meat dry, season"],
  [pan(22, 46) + flames(40, 78) + `<path d="M50,30 C48,24 54,22 52,16 M62,30 C60,24 66,22 64,16" stroke="${G3}" stroke-width="1.4" fill="none"/>` + lab(60, 12, "pan smoking hot, a little oil"), "Heat the pan until the oil shimmers"],
  [pan(22, 46) + flames(40, 78) + rect(38, 36, 40, 10, { f: "#D88A82", r: 4, w: 1.2 }) + cross(96, 22) + lab(60, 18, "leave it until it releases", { a: "middle" }), "Lay it away from you, leave it"],
  [rect(36, 40, 48, 14, { f: "#D88A82", r: 5 }) + `<rect x="36" y="40" width="48" height="4" rx="2" fill="#7A3E1E"/>` + carr("M90,30 C98,40 98,50 90,58", 90, 58, 1.9) + lab(60, 78, "deep brown, then turn once"), "Deep brown crust: turn once"],
]);

S["grill-doneness"] = () => strip("Probe and rest", "Pull 3–5 °C below the target; the centre rises while it rests.", [
  [rect(26, 50, 68, 8, { f: G2, r: 2 }) + [30, 42, 54, 66, 78].map((x) => ln(`M${x},50 L${x + 8},58`, { w: 1 })).join("") + flames(40, 74) + rect(40, 38, 40, 12, { f: "#C05A4E", r: 4, w: 1.2 }) + lab(60, 18, "hot zone to sear"), "Sear on the hot zone, turn 45° for marks"],
  [rect(30, 46, 60, 16, { f: "#C05A4E", r: 6 }) + `<line x1="38" y1="54" x2="74" y2="54" stroke="${W1}" stroke-width="2.4"/>` + ln("M38,54 L74,54", { c: INK, w: 1.2 }) + rect(74, 50, 26, 8, { f: INK, r: 2, w: 1 }) + T(87, 46, "53°", { fs: 10, c: AC }) + lab(60, 82, "probe side-on, thickest part"), "Probe side-on into the centre"],
  [rect(30, 50, 60, 6, { f: G2, r: 2 }) + [36, 48, 60, 72, 84].map((x) => ln(`M${x},56 L${x},64`, { w: 1 })).join("") + rect(36, 38, 48, 12, { f: "#C05A4E", r: 5, w: 1.2 }) + T(60, 24, "4–5 min", { fs: 12, c: AC }) + lab(60, 82, "rest on a rack"), "Rest on a rack, not in its juices"],
  [rect(30, 40, 60, 18, { f: "#7A3E1E", r: 6 }) + [44, 56, 68, 80].map((x) => `<rect x="${x - 5}" y="42" width="8" height="14" fill="#E07A7A"/>`).join("") + T(60, 30, "56°", { fs: 11, c: AC }) + lab(60, 80, "slice against the grain"), "Medium rare after resting: slice across the grain"],
]);

S["combination-methods"] = () => strip("Braise", "Brown hard, then slow and covered until a fork slides in.", [
  [pan(22, 46) + flames(40, 78) + rect(36, 34, 22, 12, { f: "#8C4A2E", r: 5, w: 1.2 }) + rect(62, 34, 22, 12, { f: "#8C4A2E", r: 5, w: 1.2 }) + lab(60, 18, "brown on all sides"), "Brown the meat well, take it out"],
  [pot(30, 26, 60, 46, 0.35, { wf: "#B85C38" }) + [38, 50, 62, 74].map((x) => rect(x, 54, 8, 6, { f: "#F6C08A", r: 1, w: 1 })).join("") + carr("M18,20 C28,14 36,18 40,26", 40, 26, 1) + lab(60, 86, "vegetables, deglaze with wine"), "Sweat vegetables, deglaze, reduce"],
  [pot(30, 26, 60, 46, 0.55, { wf: "#B85C38" }) + rect(40, 46, 40, 14, { f: "#8C4A2E", r: 5, w: 1.2 }) + ln("M26,22 L94,22", { w: 3 }) + T(60, 16, "150 °C · 3 h", { fs: 10, c: AC }), "Stock 1/2–2/3 up, lid on, 140–160 °C"],
  [rect(36, 44, 48, 16, { f: "#8C4A2E", r: 5 }) + g("translate(66,22) rotate(20)", ln("M0,0 L0,26", { w: 2 }) + ln("M-4,26 L-4,34 M0,26 L0,34 M4,26 L4,34", { w: 1.2 })) + tick(96, 24) + lab(60, 80, "fork goes in with no resistance"), "Done when a fork slides in and out"],
]);

S["rice"] = () => strip("Rice pilaf", "Measured stock, covered oven, rest, fork.", [
  [pan(22, 46) + flames(40, 78) + Array.from({ length: 10 }, (_, i) => ell(36 + (i % 5) * 9, 40 + Math.floor(i / 5) * 4, 3, 1.4, { f: W1, w: 0.9 })).join("") + lab(60, 18, "sweat onion, coat rice in fat"), "Sweat onion, coat the rice in fat"],
  [pot(30, 30, 60, 40, 0.5, { wf: "#E8C990" }) + carr("M70,10 L60,26", 60, 26, 2.1) + lab(60, 84, "hot stock 1.5 : 1 by volume"), "Add hot stock 1.5–2 : 1 by volume"],
  [rect(26, 26, 68, 50, { f: G2, r: 4 }) + rect(34, 44, 52, 22, { f: W1, r: 2, w: 1.2 }) + T(60, 18, "180 °C · 18 min", { fs: 10, c: AC }), "Lid on, oven 180 °C, 18 minutes"],
  [pot(30, 34, 60, 36, 0.5, { wf: "#F4EAD5" }) + g("translate(78,30) rotate(25)", ln("M0,0 L0,24", { w: 2 }) + ln("M-4,24 L-4,32 M0,24 L0,32 M4,24 L4,32", { w: 1.2 })) + lab(60, 84, "rest 5 min, fork through"), "Rest 5 minutes covered, fork through"],
]);

S["stocks"] = () => strip("Brown stock", "Roast, start cold, never boil, skim.", [
  [tray(14, 52, 92) + [24, 40, 56, 72, 88].map((x) => ell(x, 46, 7, 5, { f: "#B4743F" })).join("") + T(60, 24, "220 °C", { fs: 11, c: AC }), "Roast bones and mirepoix deep brown"],
  [pot(28, 22, 64, 52, 0.75) + [40, 54, 68, 80].map((x) => ell(x, 62, 6, 4, { f: "#B4743F" })).join("") + lab(60, 14, "cover with COLD water"), "Cover with cold water, bring up slowly"],
  [pot(28, 22, 64, 52, 0.75) + `<rect x="30" y="35" width="60" height="4" fill="${G3}"/>` + g("translate(86,18) rotate(25)", ln("M0,0 L0,16", { w: 2 }) + ell(0, 20, 7, 4, { f: W1 })) + probe(18, 70, "92°", 24), "Skim; keep it at 88–95 °C, never boiling"],
  [g("translate(60,30)", ln("M-22,0 L22,0 L4,24 L-4,24 Z", { f: G2 })) + ln("M60,54 L60,64", { c: "#B4743F", w: 2 }) + pot(36, 64, 48, 16, 0.6, { wf: "#B4743F" }) + lab(20, 20, "chinois", { a: "start" }), "Strain without pressing; cool fast, label"],
]);

S["roux"] = () => strip("Roux to béchamel", "Equal weights, cook out, warm liquid in slowly.", [
  [pan(22, 44) + flames(40, 76) + `<path d="M32,44 L82,44 L78,52 L36,52 Z" fill="#F2DFA8"/>` + lab(60, 16, "50 g butter + 50 g flour"), "Melt butter, add equal flour"],
  [pan(22, 44) + flames(40, 76) + `<path d="M32,44 L82,44 L78,52 L36,52 Z" fill="#E9CF8E"/>` + T(60, 18, "2–3 min", { fs: 11, c: AC }) + lab(60, 30, "white: no colour"), "Cook 2–3 min without colour"],
  [pot(30, 30, 60, 40, 0.5, { wf: W1 }) + whisk(60, 40, 15) + carr("M86,12 L76,28", 76, 28, 2.1) + lab(100, 12, "warm milk", { a: "end" }), "Warm milk in slowly, whisking"],
  [pot(30, 30, 60, 40, 0.6, { wf: "#FBF6EA" }) + flames(46, 80) + T(60, 24, "15–20 min", { fs: 11, c: AC }) + lab(60, 11, "simmer, stir the bottom"), "Simmer 15–20 min, strain, cover"],
]);

S["emulsions"] = () => strip("Mayonnaise by hand", "Oil drop by drop until it takes, then a thin stream.", [
  [bowl(32, 40, 56, { fill: YK }) + egg(30, 22, 0.5) + rect(70, 14, 22, 14, { f: W1, r: 2, w: 1 }) + lab(60, 16, "yolk, mustard, salt, a little acid"), "Yolk, mustard, salt, a little vinegar"],
  [bowl(32, 40, 56, { fill: YK }) + whisk(72, 44, -25) + `<path d="M44,10 L50,22" stroke="#E7C44A" stroke-width="2"/>` + [28, 34].map((y) => circ(51, y, 1.6, { f: "#E7C44A", w: 0 })).join("") + lab(60, 84, "drop by drop at first"), "Oil drop by drop, whisking"],
  [bowl(32, 40, 56, { fill: "#F6E3A2" }) + whisk(72, 44, -25) + ln("M48,8 L50,34", { c: "#E7C44A", w: 2.4 }) + lab(60, 84, "then a thin stream"), "When it thickens: a thin stream"],
  [bowl(32, 40, 56, { fill: "#FBEFC6" }) + g("translate(70,26) rotate(-20)", ln("M0,0 L0,-16", { w: 2 }) + ell(0, 4, 5, 4, { f: "#FBEFC6" })) + tick(98, 20) + lab(60, 84, "thick, glossy; label it"), "Thick and glossy: season, label, chill"],
]);

S["hollandaise"] = () => strip("Hollandaise", "Sabayon to 63–65 °C, butter in slowly, hold at 60–63 °C.", [
  [pan(22, 44) + flames(40, 76) + `<path d="M32,44 L82,44 L80,48 L34,48 Z" fill="#E9D9B0"/>` + T(60, 22, "reduce by ¾", { fs: 10, c: AC }), "Reduce vinegar, water, pepper; clarify the butter"],
  [pot(34, 52, 52, 24, 0.7) + bowl(36, 40, 48, { fill: YK }) + whisk(60, 38, -10) + probe(96, 50, "64°", 20), "Whisk yolks over a bain-marie to 63–65 °C"],
  [bowl(36, 44, 48, { fill: "#F5D86E" }) + whisk(56, 42, -10) + `<path d="M82,10 L72,36" stroke="#F0C247" stroke-width="2.5"/>` + lab(60, 86, "off the heat, butter in a thin stream"), "Off the heat: butter in a thin stream"],
  [rect(36, 30, 48, 36, { f: "#F7E08E", r: 4 }) + T(60, 22, "60–63 °C · 2 h", { fs: 10, c: AC }) + lab(60, 82, "season, strain, hold warm"), "Season, strain, hold; bin after 2 hours"],
]);

S["consomme"] = () => strip("Consommé raft", "Stir until the raft forms, then never again.", [
  [pot(28, 26, 64, 50, 0.8, { wf: "#D9B48A" }) + bowl(40, 10, 40, { fill: "#C98B6A" }) + lab(60, 88, "cold stock + mince, whites, mirepoix"), "Mix clarification with cold stock"],
  [pot(28, 26, 64, 50, 0.8, { wf: "#D9B48A" }) + flames(44, 86) + carr("M44,60 C52,68 68,68 76,60", 76, 60, -0.6) + lab(60, 16, "bring up slowly, stir the bottom"), "Bring up slowly, stirring the bottom"],
  [pot(28, 26, 64, 50, 0.8, { wf: "#E7C99A" }) + `<rect x="30" y="34" width="60" height="10" rx="3" fill="#9C6A45" stroke="${INK}" stroke-width="1"/>` + circ(60, 39, 3.5, { f: "#E7C99A", w: 1 }) + lab(60, 16, "raft at 60–70 °C: stop stirring"), "Raft forms: stop, make a small hole"],
  [g("translate(60,30)", ln("M-22,0 L22,0 L4,24 L-4,24 Z", { f: W1 }) + ln("M-20,4 L20,4", { c: G3, w: 1, da: "2 2" })) + ln("M60,54 L60,62", { c: "#E9B04F", w: 2 }) + bowl(38, 66, 44, { fill: "#E9B04F" }) + lab(18, 20, "muslin", { a: "start" }), "Ladle through muslin: crystal clear"],
]);

S["choux"] = () => strip("Choux paste", "Dry panade, eggs to a V, bake without opening the oven.", [
  [pot(30, 30, 60, 40, 0.5, { wf: W1 }) + flames(46, 80) + carr("M90,14 L76,32", 76, 32, 2.2) + lab(100, 12, "flour all at once", { a: "end" }), "Boil water and butter, flour in at once"],
  [pan(22, 44) + flames(40, 76) + g("translate(56,40)", `<path d="M-14,4 C-14,-8 14,-10 14,4 Z" fill="#F2DFA8" stroke="${INK}" stroke-width="1.4"/>`) + lab(60, 18, "beat until a film forms"), "Beat on the heat until it leaves the pan"],
  [g("translate(60,30)", rect(-6, -18, 12, 30, { f: G2, r: 2 }) + `<path d="M-6,12 L6,12 L2,34 L-2,34 Z" fill="#F2DFA8" stroke="${INK}" stroke-width="1.3"/>`) + ln("M56,64 L60,74 L64,64", { c: AC, w: 1.8 }) + lab(60, 86, "falls in a V"), "Eggs little by little until it falls in a V"],
  [tray(16, 60, 88) + [30, 50, 70, 90].map((x) => `<path d="M${x - 8},60 C${x - 8},46 ${x + 8},46 ${x + 8},60 Z" fill="#E2A65A" stroke="${INK}" stroke-width="1.3"/>`).join("") + T(60, 28, "200 → 170 °C", { fs: 10, c: AC }) + lab(60, 84, "door shut 15 min, bake dry"), "Bake 200 °C, then 170 °C until dry"],
]);

S["pastry-basics"] = () => strip("Blind baking a tart case", "Rest, line without stretching, weights, bake golden.", [
  [ell(60, 50, 40, 12, { f: "#F0D9A8" }) + g("translate(60,32) rotate(-8)", rect(-34, -5, 68, 10, { f: G2, r: 5 })) + lab(60, 82, "rolled 3 mm, rested cold"), "Roll 3 mm, rest it cold"],
  [ln("M20,40 L28,64 L92,64 L100,40", { f: G2 }) + `<path d="M22,40 L29,60 L91,60 L98,40" fill="none" stroke="#C9A25E" stroke-width="3"/>` + carr("M40,26 L36,42", 36, 42, 1.8) + lab(60, 84, "ease in, press into the corners"), "Ease into the tin, press the corners"],
  [ln("M20,40 L28,64 L92,64 L100,40", { f: G2 }) + `<path d="M24,42 L30,58 L90,58 L96,42 Z" fill="${W1}" stroke="${G3}"/>` + Array.from({ length: 12 }, (_, i) => circ(34 + (i % 6) * 10, 50 + Math.floor(i / 6) * 5, 2.6, { f: G3, w: 0.8 })).join("") + lab(60, 84, "paper and baking beans"), "Paper and weights to the edge"],
  [ln("M20,40 L28,64 L92,64 L100,40", { f: "#E2B66E" }) + T(60, 26, "170–180 °C", { fs: 10, c: AC }) + tick(98, 18) + lab(60, 84, "weights out, bake golden"), "Weights out, bake golden, egg-wash the base"],
]);

S["laminated"] = () => strip("Lamination: a single turn", "Dough and butter equally cold and firm.", [
  [rect(20, 26, 80, 40, { f: "#F3E3C0" }) + rect(40, 34, 40, 24, { f: "#F6D35C", r: 2 }) + lab(60, 82, "butter block on the dough"), "Butter block on the dough, seal it in"],
  [rect(10, 38, 100, 18, { f: "#F3E3C0" }) + `<rect x="12" y="44" width="96" height="6" fill="#F6D35C"/>` + carr("M70,24 L102,24", 102, 24, 0) + carr("M50,24 L18,24", 18, 24, Math.PI) + lab(60, 82, "roll to 3 times its length"), "Roll it 3 times as long, even thickness"],
  [rect(30, 30, 60, 10, { f: "#F3E3C0" }) + rect(30, 42, 60, 10, { f: "#F3E3C0" }) + rect(30, 54, 60, 10, { f: "#F3E3C0" }) + `<rect x="32" y="34" width="56" height="2" fill="#F6D35C"/><rect x="32" y="46" width="56" height="2" fill="#F6D35C"/><rect x="32" y="58" width="56" height="2" fill="#F6D35C"/>` + lab(60, 82, "fold in three like a letter"), "Fold in three: one single turn"],
  [rect(30, 30, 60, 30, { f: "#F3E3C0" }) + ln("M36,38 L84,38 M36,46 L84,46 M36,54 L84,54", { c: "#F6D35C", w: 1.2 }) + T(60, 22, "0–4 °C · 30 min", { fs: 10, c: AC }), "Rest cold 30 min, turn 90°, repeat"],
]);

S["creams"] = () => strip("Crème anglaise", "Cook to 82–84 °C: it coats the spoon. Above 85 °C it scrambles.", [
  [pot(30, 30, 60, 40, 0.5, { wf: W1 }) + flames(46, 80) + lab(60, 18, "milk and vanilla to the boil"), "Bring milk and vanilla to the boil"],
  [bowl(32, 40, 56, { fill: YK }) + whisk(72, 42, -25) + carr("M28,14 L42,34", 42, 34, 0.9) + lab(60, 84, "pour hot milk on yolks + sugar"), "Pour onto yolks and sugar, whisking"],
  [pot(30, 30, 60, 40, 0.5, { wf: "#F7E3A4" }) + flames(46, 80) + probe(96, 62, "83°", 28), "Back on low heat, stir to 82–84 °C"],
  [g("translate(44,40) rotate(-30)", ln("M0,0 L0,-26", { w: 2 }) + ell(0, 6, 9, 7, { f: "#F7E3A4" }) + ln("M-5,6 L5,6", { c: INK, w: 1.2 })) + bowl(60, 50, 44, { fill: WA }) + lab(60, 86, "line stays on the spoon; strain over ice"), "Coats the spoon: strain, cool over ice"],
]);

S["sugar-choc"] = () => strip("Tempering dark chocolate", "Melt, cool, then bring back up: glossy with a snap.", [
  [pot(30, 40, 60, 30, 0.6) + bowl(36, 32, 48, { fill: "#5A3624" }) + probe(98, 60, "50°", 24), "Melt to 45–50 °C"],
  [rect(16, 52, 88, 10, { f: G2, r: 2 }) + `<path d="M30,52 C40,44 70,44 82,52 Z" fill="#5A3624"/>` + g("translate(60,34) rotate(-10)", rect(-16, -3, 32, 6, { f: G3, r: 2 })) + probe(98, 52, "27°", 22) + lab(50, 82, "cool to 27–28 °C on marble"), "Cool to 27–28 °C (marble or seeding)"],
  [bowl(36, 36, 48, { fill: "#5A3624" }) + probe(98, 60, "31°", 26), "Warm back to 31–32 °C"],
  [g("translate(60,44)", rect(-28, -10, 56, 20, { f: "#5A3624", r: 2 }) + ln("M-12,-10 L-12,10 M4,-10 L4,10", { c: "#7B513A", w: 1 })) + tick(98, 18) + lab(60, 82, "test strip: glossy, snaps in 5 min"), "Test: sets glossy with a snap"],
]);

S["pasta-dough"] = () => strip("Fresh egg pasta", "100 g flour to 1 egg, kneaded smooth, rested.", [
  [g("translate(60,50)", `<path d="M-36,10 C-30,-14 30,-14 36,10 Z" fill="#F7EBD0" stroke="${INK}" stroke-width="1.4"/>` + friedYolk(-5, 0, 6) + friedYolk(7, 1, 6)) + lab(60, 82, "well of flour, eggs in the centre"), "Flour well, eggs in the centre"],
  [g("translate(60,50)", `<path d="M-26,8 C-26,-12 26,-12 26,8 C20,14 -20,14 -26,8 Z" fill="#F3D98E" stroke="${INK}" stroke-width="1.4"/>`) + carr("M30,24 C40,16 76,16 86,24", 86, 24, 0.6) + T(60, 14, "8–10 min", { fs: 10, c: AC }), "Knead 8–10 minutes until smooth"],
  [g("translate(60,48)", rect(-22, -10, 44, 20, { f: "#F3D98E", r: 10 }) + ln("M-22,-4 C-10,-8 10,-8 22,-4", { c: G4, w: 1 })) + T(60, 22, "30 min", { fs: 10, c: AC }) + lab(60, 82, "wrapped, rest"), "Wrap and rest 30 minutes"],
  [rect(10, 40, 100, 12, { f: "#F3D98E", r: 2 }) + [24, 36, 48, 60, 72, 84, 96].map((x) => ln(`M${x},40 L${x},52`, { c: AC, w: 1.1 })).join("") + lab(60, 76, "roll thin, cut, dust with semolina"), "Roll thin, cut, dust with semolina"],
]);

S["mash-family"] = () => strip("Smooth mash", "A ricer, never a blender. Butter first, then hot milk.", [
  [pot(30, 30, 60, 40, 0.7) + [40, 56, 72].map((x) => potato(x, 56, 0.35)).join("") + flames(46, 80) + lab(60, 18, "start in cold salted water"), "Even pieces, cold salted water"],
  [pot(30, 34, 60, 36, 0) + [42, 58, 74].map((x) => potato(x, 60, 0.35)).join("") + `<path d="M48,26 C46,20 52,18 50,12 M64,26 C62,20 68,18 66,12" stroke="${G3}" stroke-width="1.4" fill="none"/>` + lab(60, 84, "drain, steam dry 2–3 min"), "Drain and steam-dry 2–3 minutes"],
  [g("translate(60,30)", rect(-16, -12, 32, 26, { f: G2, r: 2 }) + ln("M-30,-12 L-16,-6 M30,-12 L16,-6", { w: 3 })) + [52, 58, 64, 70].map((x) => ln(`M${x - 4},48 L${x - 4},60`, { c: "#E9D59C", w: 2 })).join("") + cross(98, 68) + lab(96, 84, "blender", { c: AC }), "Pass hot through a ricer"],
  [bowl(32, 40, 56, { fill: "#F4E6B8" }) + rect(40, 18, 10, 8, { f: "#F6D35C", r: 1, w: 1 }) + carr("M84,12 L72,32", 72, 32, 2.1) + lab(60, 84, "cold butter, then hot milk"), "Beat in butter, then hot milk, season"],
]);

S["fried-roast-potatoes"] = () => strip("Chips cooked twice", "Soft inside first, then golden at 170–175 °C. Not brown.", [
  [board() + Array.from({ length: 6 }, (_, i) => rect(24 + i * 12, 40, 8, 22, { f: "#F0DDA6", r: 1, w: 1 })).join("") + lab(60, 28, "1–1.2 cm, rinse, dry well"), "Cut 1–1.2 cm, rinse, dry very well"],
  [pot(26, 28, 68, 44, 0.65, { wf: "#F3D27A" }) + rect(40, 40, 40, 18, { f: "none", c: G4, w: 1 }) + probe(104, 60, "155°", 24) + lab(50, 18, "blanch 150–160 °C, no colour"), "Blanch at 150–160 °C until soft"],
  [tray(16, 56, 88) + Array.from({ length: 7 }, (_, i) => rect(24 + i * 11, 46, 7, 10, { f: "#F0DDA6", r: 1, w: 1 })).join("") + lab(60, 26, "drain, cool"), "Drain and cool on a tray"],
  [pot(26, 28, 68, 44, 0.65, { wf: "#F3D27A" }) + Array.from({ length: 5 }, (_, i) => rect(38 + i * 9, 44, 6, 16, { f: "#E8B04A", r: 1, w: 1 })).join("") + probe(104, 60, "175°", 24) + lab(50, 18, "finish golden, not brown"), "Finish at 170–175 °C to golden"],
]);

S["shaping-baking"] = () => strip("Shaping a boule", "Surface tension holds the shape and gives the oven spring.", [
  [board() + g("translate(60,50)", ell(0, 0, 28, 12, { f: "#EAD7AE" })) + carr("M30,26 C40,18 52,20 58,30", 58, 30, 1) + lab(60, 14, "pre-shape, rest 20 min"), "Pre-shape, bench rest 20 minutes"],
  [board() + g("translate(60,48)", ell(0, 0, 24, 14, { f: "#EAD7AE" })) + carr("M28,52 C30,34 44,28 58,30", 58, 30, 0) + carr("M92,52 C90,34 76,28 62,30", 62, 30, Math.PI) + lab(60, 14, "fold edges to the centre"), "Fold the edges to the centre"],
  [board() + g("translate(60,46)", `<path d="M-20,14 C-24,-10 24,-10 20,14 Z" fill="#EAD7AE" stroke="${INK}" stroke-width="1.5"/>`) + carr("M24,66 C34,74 50,74 56,66", 56, 66, -0.8) + lab(60, 14, "drag on the bench: tight skin"), "Drag on the bench to tighten the skin"],
  [g("translate(60,50)", `<path d="M-30,10 C-30,-14 30,-14 30,10 Z" fill="#C98B4C" stroke="${INK}" stroke-width="1.5"/>` + ln("M-14,-6 C-4,-12 8,-12 16,-6", { c: "#F3E3C0", w: 2 })) + T(60, 22, "240 °C + steam", { fs: 10, c: AC }) + lab(60, 82, "score 30–45°, bake dark"), "Score at a shallow angle, bake with steam"],
]);

S["core-temps"] = () => strip("Check your probe", "A probe that reads wrong makes every record wrong.", [
  [bowl(30, 40, 60, { fill: WA }) + [44, 56, 68].map((x) => rect(x, 44, 8, 6, { f: W1, r: 1, w: 1 })).join("") + probe(60, 54, "0.0°", 30), "Iced water: must read 0 °C ± 1"],
  [pot(30, 40, 60, 34, 0.7) + flames(46, 84) + bubbles(44, 56, 4, 10) + probe(60, 62, "100°", 36), "Boiling water: 100 °C ± 1"],
  [rect(26, 50, 68, 18, { f: "#D88A82", r: 7 }) + ln("M60,50 L60,62", { w: 2 }) + rect(44, 22, 32, 15, { f: INK, r: 3, w: 1 }) + T(60, 32.5, "75°", { fs: 8.5, c: "#FF9A5C" }) + ln("M60,37 L60,50", { w: 2 }) + lab(60, 84, "thickest part, off the bone"), "Probe the thickest part, off the bone"],
  [rect(30, 18, 60, 52, { f: W1 }) + ln("M36,30 L84,30 M36,40 L84,40 M36,50 L84,50 M36,60 L70,60", { c: G3, w: 1 }) + T(80, 44, "75°", { fs: 8, c: AC }) + lab(60, 84, "wipe; write time and °C"), "Clean with a wipe, write it in the log"],
]);

S["cleaning"] = () => strip("Clean, then disinfect", "Sanitiser does not work on grease: always two stages.", [
  [board(52) + [30, 46, 62].map((x) => circ(x, 48, 3, { f: "#B9895A", w: 1 })).join("") + g("translate(84,40) rotate(-20)", rect(-12, -6, 24, 12, { f: G2, r: 2 })) + lab(60, 22, "scrape off food"), "Scrape off food debris"],
  [board(52) + g("translate(60,36)", ell(0, 0, 18, 10, { f: "#FFE48A" })) + [44, 56, 70].map((x) => circ(x, 48, 3, { f: W1, w: 1 })).join("") + lab(60, 18, "hot water + detergent"), "Wash with hot water and detergent"],
  [board(52) + g("translate(78,30)", rect(-6, -14, 12, 26, { f: "#9CC7A4", r: 3 }) + ln("M-6,-10 L-14,-10", { w: 2 })) + [40, 48, 56].map((x) => circ(x, 46, 1.6, { f: "#9CC7A4", w: 0 })).join("") + T(40, 24, "60 s", { fs: 11, c: AC }), "Sanitiser: right dilution, contact time"],
  [board(52) + rect(20, 22, 30, 20, { f: W1, r: 2, w: 1 }) + tick(80, 32) + lab(60, 84, "air-dry, sign the schedule"), "Air-dry or paper towel; sign the schedule"],
]);

S["blast-chiller"] = () => strip("Cooling a batch", "60 °C to below 10 °C within 90 minutes.", [
  [pot(30, 26, 60, 50, 0.8, { wf: "#B85C38" }) + probe(100, 70, "85°", 30) + cross(18, 22), "Never cool a full pot on the bench"],
  [[0, 1].map((i) => tray(14 + i * 48, 50, 44)).join("") + `<rect x="18" y="46" width="36" height="4" fill="#B85C38"/><rect x="66" y="46" width="36" height="4" fill="#B85C38"/>` + lab(60, 28, "shallow trays, max 5 cm"), "Split into shallow trays, max 5 cm deep"],
  [rect(26, 14, 68, 66, { f: G2, r: 4 }) + [30, 48].map((y) => tray(34, y, 52)).join("") + T(60, 74, "−20 °C air", { fs: 9, c: AC }), "Into the blast chiller, lids off, probe in"],
  [rect(30, 18, 60, 52, { f: W1 }) + T(60, 36, "60° 12:00", { fs: 9, c: INK }) + T(60, 50, "8° 13:15", { fs: 9, c: AC }) + lab(60, 84, "log, label, 0–4 °C"), "Log the times, label, store at 0–4 °C"],
]);

S["hold-regen"] = () => strip("Regenerating a cook-chill dish", "From 0–4 °C to 75 °C core, once, then serve or hold at 63 °C.", [
  [rect(30, 20, 60, 50, { f: WA, r: 4 }) + tray(38, 40, 44) + T(60, 30, "0–4 °C", { fs: 10, c: INK }) + lab(60, 84, "check label and use-by"), "Take from 0–4 °C, check the label"],
  [rect(20, 14, 80, 66, { f: G2, r: 4 }) + tray(30, 44, 60) + `<path d="M42,30 C40,24 46,22 44,16 M60,30 C58,24 64,22 62,16 M78,30 C76,24 82,22 80,16" stroke="${G3}" stroke-width="1.4" fill="none"/>` + T(60, 74, "combi 130 °C", { fs: 9, c: AC }), "Combi oven, covered, with steam"],
  [tray(20, 52, 80) + `<rect x="24" y="48" width="72" height="4" fill="#B85C38"/>` + probe(60, 50, "75°", 28), "75 °C core in the centre tray"],
  [rect(26, 40, 68, 22, { f: G2, r: 3 }) + `<rect x="30" y="44" width="60" height="8" fill="#B85C38"/>` + probe(100, 60, "64°", 22) + lab(54, 82, "hold 63 °C+, never reheat twice"), "Serve or hold at 63 °C, never reheat twice"],
]);

S["risotto"] = () => strip("Risotto to order", "Toast, hot stock in steps, finish off the heat.", [
  [pan(22, 46) + flames(40, 78) + Array.from({ length: 10 }, (_, i) => ell(36 + (i % 5) * 9, 40 + Math.floor(i / 5) * 4, 3, 1.6, { f: W1, w: 0.9 })).join("") + lab(60, 18, "toast until translucent edges"), "Toast the rice in fat, then wine"],
  [pan(22, 46) + flames(40, 78) + `<path d="M32,46 L82,46 L78,54 L36,54 Z" fill="#E8D7A8"/>` + carr("M90,10 L76,34", 76, 34, 2.1) + lab(98, 24, "hot stock", { a: "end" }), "Hot stock a ladle at a time, stir"],
  [g("translate(60,44)", ell(0, 0, 24, 8, { f: "#E8D7A8" }) + Array.from({ length: 5 }, (_, i) => ell(-12 + i * 6, 0, 2.6, 1.3, { f: W1, w: 0.8 })).join("")) + T(60, 24, "16–18 min", { fs: 10, c: AC }) + lab(60, 76, "al dente: a white dot inside"), "Al dente after about 16–18 minutes"],
  [pan(22, 46) + `<path d="M32,46 L82,46 L78,54 L36,54 Z" fill="#F1E3B5"/>` + rect(40, 24, 10, 8, { f: "#F6D35C", r: 1, w: 1 }) + rect(60, 24, 14, 8, { f: "#F3E9C9", r: 1, w: 1 }) + lab(60, 16, "off the heat: butter, cheese, beat"), "Off the heat: butter, cheese, serve flowing"],
]);

S["thick-soups"] = () => strip("Purée soup", "Sweat, simmer until soft, blend, pass, adjust.", [
  [pot(30, 34, 60, 36, 0.2, { wf: "#F2E2B5" }) + [40, 52, 64, 76].map((x) => rect(x, 58, 8, 6, { f: "#F6C08A", r: 1, w: 1 })).join("") + flames(46, 80) + lab(60, 20, "sweat without colour"), "Sweat the vegetables without colour"],
  [pot(30, 34, 60, 36, 0.7, { wf: "#F2C88E" }) + flames(46, 80) + bubbles(46, 52, 3, 12) + lab(60, 20, "stock, simmer until soft"), "Add stock, simmer until soft"],
  [g("translate(60,44)", rect(-14, -24, 28, 40, { f: W1, r: 4 }) + `<rect x="-12" y="-4" width="24" height="18" fill="#F2C88E"/>` + ln("M-10,16 L10,16 L8,24 L-8,24 Z", { f: INK })) + lab(60, 84, "blend smooth"), "Blend until smooth"],
  [g("translate(60,30)", ln("M-22,0 L22,0 L4,24 L-4,24 Z", { f: G2 })) + ln("M60,54 L60,62", { c: "#F2C88E", w: 2 }) + bowl(38, 66, 44, { fill: "#F2C88E" }) + lab(18, 20, "pass", { a: "start" }), "Pass through a sieve, adjust thickness"],
]);

S["terrines"] = () => strip("Terrine in a bain-marie", "Cold forcemeat, no air, gentle heat to the core temperature.", [
  [bowl(32, 40, 56, { fill: "#D9A29A" }) + bowl(26, 52, 68, { fill: WA }) + lab(60, 22, "keep the forcemeat over ice"), "Forcemeat cold over ice, test-fry and taste"],
  [rect(26, 30, 68, 32, { f: G2, r: 3 }) + `<rect x="29" y="38" width="62" height="22" fill="#D9A29A"/>` + carr("M60,14 L60,30", 60, 30, Math.PI / 2) + lab(60, 82, "press out the air, tap the mould"), "Fill the lined mould, no air pockets"],
  [rect(16, 40, 88, 30, { f: WA, r: 3 }) + rect(30, 28, 60, 30, { f: G2, r: 3 }) + probe(100, 52, "70°", 26) + T(40, 20, "150 °C", { fs: 10, c: AC }), "Bain-marie in the oven to the core °C on the card"],
  [rect(26, 42, 68, 22, { f: "#D9A29A", r: 3 }) + rect(30, 30, 60, 10, { f: G3, r: 2 }) + [40, 70].map((x) => rect(x, 14, 10, 14, { f: G4, r: 1, w: 1 })).join("") + lab(60, 82, "press and chill overnight"), "Press with weights, chill overnight"],
]);

S["molluscs"] = () => strip("Opening an oyster", "Hinge first, twist, then cut the muscle. Keep the juice and serve on ice within the hour.", [["", "In a folded cloth, cup side down, hinge towards you"], ["", "Knife tip into the hinge, between the two shells"], ["", "Twist the knife: the hinge pops open"], ["", "Lift off the top shell, cut the muscle free"]]);

// carbon-steel wok on a burner: rim from x to x+w at y, handle to the right
const wok = (x, y, w = 76, fill = "") => (fill ? `<path d="M${x + 6},${y + 6} C${x + 16},${y + 22} ${x + w - 16},${y + 22} ${x + w - 6},${y + 6} Z" fill="${fill}"/>` : "") + ln(`M${x},${y} C${x + 8},${y + 30} ${x + w - 8},${y + 30} ${x + w},${y}`, { f: "none", w: 2 }) + ln(`M${x + w - 2},${y + 2} L${x + w + 22},${y - 4}`, { w: 4 }) + flames(x + w / 2 - 14, 76);
const smoke = (x, y) => ln(`M${x},${y} c-4,-5 4,-8 0,-13 M${x + 10},${y + 2} c-4,-5 4,-8 0,-13`, { c: G4, w: 1.2 });
const slices = (x, y, n = 4, f = "#D9A29A") => Array.from({ length: n }, (_, i) => `<ellipse cx="${x + i * 10}" cy="${y - (i % 2) * 3}" rx="6" ry="2.6" fill="${f}" stroke="${INK}" stroke-width="1"/>`).join("");
S["wok"] = () => strip("Stir-fry in order", "Everything cut and lined up first: the whole dish takes 3–5 minutes.", [
  [wok(18, 42) + smoke(48, 34) + `<path d="M44,58 C52,62 64,62 72,58" fill="none" stroke="${YK}" stroke-width="2.5" stroke-linecap="round"/>` + lab(60, 14, "smoking hot, then oil"), "Wok smoking, oil in, swirl"],
  [wok(18, 42) + [42, 50, 58, 66, 74].map((x, i) => rect(x, 54 - (i % 2) * 3, 4, 4, { f: i % 2 ? "#F2E6C2" : "#E8D29A", r: 1, w: 0.9 })).join("") + T(60, 18, "10–20 s", { fs: 11, c: AC }) + lab(60, 30, "fragrant, no colour"), "Garlic, ginger, chilli"],
  [wok(10, 42, 66) + slices(28, 56, 3) + carr("M72,34 L98,44", 98, 44, 0.37) + `<ellipse cx="104" cy="54" rx="13" ry="4" fill="${W1}" stroke="${INK}" stroke-width="1.3"/>` + slices(98, 50, 2) + T(42, 18, "1–2 min", { fs: 11, c: AC }), "Sear the meat, take it out"],
  [wok(18, 42, 76, "#9C5A2E") + slices(36, 56, 3) + [40, 58, 72].map((x) => `<ellipse cx="${x}" cy="50" rx="5" ry="3" fill="#7FA85A" stroke="${INK}" stroke-width="1"/>`).join("") + [50, 66].map((x) => rect(x, 52, 6, 3, { f: AC3, r: 1, w: 0.9 })).join("") + carr("M30,30 C44,18 70,18 86,28", 86, 28, 0.55) + T(60, 14, "20–30 s", { fs: 11, c: AC }), "Veg, meat back, sauce: toss to a gloss"],
]);

const onion = S["veg-prep"];
S["veg-prep"] = () => onion() + tourne();
const STEPS: Record<string, () => string> = S;
export { STEPS };
