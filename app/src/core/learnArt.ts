// @ts-nocheck
// Lesson diagrams. Technical-sheet style: graphite lines, greys, one orange accent.
// Animals and equipment are our own pictures in app/public/learn; cut lines, tints and numbers are drawn over them in SVG.
// Each function returns an HTML string for {@html}; the content is our own, not user input.
const ART = {};
const INK = "#1A1D21", G1 = "#F4F5F7", G2 = "#E2E5E9", G3 = "#C5CBD2", G4 = "#8A929C", AC = "#C2410C", AC2 = "#F3C9B3", AC3 = "#E58A5E";
const BASE = import.meta.env?.BASE_URL || "./";
const src = (n) => BASE + "learn/" + n + ".webp";
const fig = (t, sub, body, cap) => `<figure class="lart"><figcaption><b>${t}</b><small>${sub}</small></figcaption>${body}${cap ? `<p class="lcap">${cap}</p>` : ""}</figure>`;
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.fs || 11}" font-weight="${o.fw || 500}" text-anchor="${o.a || "middle"}" style="fill:${o.c || INK}"${o.ls ? ` letter-spacing="${o.ls}"` : ""}>${s}</text>`;
let uid = 0;

/** A picture with tinted areas and cut lines (both kept inside the drawing's outline) and numbered marks. */
function pic(n, w, h, { areas = [], cuts = [], marks = [], over = "", width } = {}) {
  const id = "lm" + ++uid, im = `<image href="${src(n)}" width="${w}" height="${h}"/>`;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${width || w}" role="img">`;
  if (areas.length || cuts.length) s += `<defs><mask id="${id}" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">${im}</mask></defs>`;
  s += im;
  if (areas.length) s += `<g mask="url(#${id})" style="mix-blend-mode:multiply">${areas.map(([pts, c]) => `<polygon points="${pts}" fill="${c}"/>`).join("")}</g>`;
  if (cuts.length) s += `<g mask="url(#${id})" fill="none" stroke-linecap="round" stroke-linejoin="round">${cuts.map((d) => `<path d="${d}" stroke="#fff" stroke-width="4.5"/><path d="${d}" stroke="${INK}" stroke-width="1.8" stroke-dasharray="6 4"/>`).join("")}</g>`;
  s += over + marks.map(([x, y, k]) => num(x, y, k)).join("");
  return s + `</svg>`;
}
const num = (x, y, k) => `<circle cx="${x}" cy="${y}" r="11" fill="${AC}" stroke="#fff" stroke-width="2.5"/>` + T(x, y + 4.3, k, { fs: 12.5, fw: 800, c: "#fff" });
/** Numbered key: rows of [title, text, swatch colour?]. */
const keys = (rows, from = 1) => `<ol class="lk">${rows.map(([t, d, c], i) => `<li><i${c ? ` class="sw" style="background:${c}"` : ""}>${i + from}</i><span><b>${t}</b>${d ? ` ${d}` : ""}</span></li>`).join("")}</ol>`;
const side = (p, k) => `<div class="pk">${p}${k}</div>`;
const mid = (p) => `<div class="pc">${p}</div>`;
const legend = (rows) => `<div class="lg">${rows.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("")}</div>`;

// Method colours for the meat maps
const FAST = AC3, ROAST = AC2, SLOW = G3;
const METHOD = legend([[FAST, "Grill, sear, roast"], [ROAST, "Roast pink, slice thin"], [SLOW, "Braise, long and slow"]]);

ART["beef-cuts"] = () => {
  const P = [
    ["80,0 108,0 108,108 92,108 78,62", SLOW, 95, 70],
    ["108,0 172,0 172,108 108,108", SLOW, 140, 62],
    ["172,0 222,0 222,106 172,108", FAST, 197, 62],
    ["222,0 278,0 278,104 222,106", FAST, 250, 50],
    ["278,0 328,0 318,88 282,104 278,104", FAST, 300, 50],
    ["328,0 352,0 352,60 360,70 360,198 296,198 296,150 282,104 318,88", ROAST, 330, 118],
    ["60,96 92,108 172,108 168,150 112,152 70,120", SLOW, 132, 128],
    ["172,108 234,106 234,172 172,172", SLOW, 203, 136],
    ["234,106 282,104 296,150 296,176 234,176", FAST, 262, 136],
    ["112,152 168,150 176,212 112,212", SLOW, 140, 186],
    ["286,198 360,198 360,226 286,226", SLOW],
  ];
  const cuts = ["M108,22 L108,108", "M172,22 L172,172", "M222,24 L222,106", "M278,22 L278,104", "M326,26 L318,88 L282,104 L296,150 L296,200", "M92,108 L282,104", "M234,106 L234,172", "M112,152 L168,150", "M286,198 L356,198"];
  const s = pic("beef", 377, 255, { areas: P.map(([p, c]) => [p, c]), cuts, marks: P.filter((p) => p[2]).map(([, , x, y], i) => [x, y, i + 1]) });
  const k = [["Neck", "mince, braise", SLOW], ["Chuck", "braise; the flat iron grills", SLOW], ["Rib", "roast, rib-eye steaks", FAST], ["Striploin", "steaks; the fillet sits under it", FAST], ["Rump", "steaks, roast", FAST], ["Round", "topside, silverside: roast pink or braise", ROAST], ["Brisket", "braise, smoke, cure", SLOW], ["Plate", "short ribs: braise", SLOW], ["Flank", "bavette, onglet: hot and fast", FAST], ["Shin and shank", "osso buco, stock", SLOW]];
  return fig("Beef primals", "The middle of the back is tender. Legs, shoulder and belly work hard and need time.", s + METHOD + keys(k));
};
ART["protein-texture"] = ART["beef-cuts"];

ART["pork-lamb"] = () => {
  const pig = pic("pig", 374, 212, {
    areas: [["100,0 168,0 168,86 100,86", SLOW], ["100,86 168,86 168,150 100,150", SLOW], ["168,0 292,0 292,88 168,88", FAST], ["168,88 292,88 284,156 168,156", SLOW], ["292,0 345,0 345,55 362,62 362,176 282,176 284,156 292,88", ROAST], ["100,150 170,150 170,186 100,186", SLOW], ["276,176 362,176 362,196 276,196", SLOW]],
    cuts: ["M100,22 L100,150", "M168,8 L168,156", "M292,6 L292,88 L284,156", "M100,86 L168,86", "M168,88 L292,88", "M104,150 L168,150", "M280,176 L350,176"],
    marks: [[134, 46, 1], [134, 118, 2], [230, 46, 3], [226, 122, 4], [322, 112, 5]],
  });
  const lamb = pic("lamb", 302, 252, {
    areas: [["92,0 116,0 116,118 86,118 78,88", SLOW], ["116,0 165,0 165,124 116,118", SLOW], ["165,0 205,0 205,124 165,124", FAST], ["205,0 250,0 250,120 205,124", FAST], ["250,0 310,0 310,196 236,196 240,165 250,120", ROAST], ["80,118 116,118 165,124 205,124 250,120 240,165 170,170 84,166", SLOW], ["80,166 132,166 132,212 80,212", SLOW], ["226,196 310,196 310,226 226,226", SLOW]],
    cuts: ["M116,48 L116,118", "M165,44 L165,124", "M205,46 L205,124", "M250,52 L250,120 L240,165 L236,196", "M86,118 L250,120", "M84,166 L132,166", "M230,196 L296,196"],
    marks: [[101, 78, 6], [140, 86, 7], [185, 86, 8], [227, 86, 9], [272, 112, 10], [172, 146, 11], [106, 194, 12]],
  });
  const k1 = [["Pork shoulder", "slow roast or braise; 90–95 °C core for pulled pork", SLOW], ["Hand and hock", "braise, stock", SLOW], ["Loin", "sear and roast to 63–65 °C, rest 5 min", FAST], ["Belly", "slow roast or braise; dry the skin for crackling", SLOW], ["Leg", "roast, or cure for ham", ROAST]];
  const k2 = [["Lamb neck", "slow, 3–8 h", SLOW], ["Shoulder", "slow roast, braise", SLOW], ["Rack", "French-trim, roast to 56–58 °C", FAST], ["Loin, saddle", "roast to 56–58 °C", FAST], ["Leg", "roast pink 58–60 °C, or braise", ROAST], ["Breast", "roll and braise", SLOW], ["Shank", "braise", SLOW]];
  return fig("Pork and lamb", "Same rule as beef: the loin is fast, the shoulder and legs are slow.", pig + keys(k1) + `<div class="gap"></div>` + lamb + keys(k2, 6) + METHOD);
};

ART["poultry-breakdown"] = () => {
  const s = pic("chicken", 289, 206, {
    areas: [["0,34 125,34 125,0 190,0 190,96 0,96", AC2], ["0,96 190,96 190,206 125,206 125,166 0,166", AC2], ["0,0 125,0 125,34 0,34", G3], ["0,166 125,166 125,206 0,206", G3], ["190,0 289,0 289,206 190,206", AC3]],
    cuts: ["M40,96 L200,96", "M190,30 C196,60 196,130 190,170", "M238,44 C242,60 242,80 238,96", "M238,98 C242,116 242,134 238,152", "M120,30 C110,26 100,30 92,36", "M120,170 C110,176 100,172 92,166"],
    marks: [[110, 64, 1], [110, 132, 1], [60, 16, 2], [60, 188, 2], [214, 70, 3], [214, 128, 3], [262, 64, 4], [262, 122, 4]],
  });
  const k = [["Breast", "along the keel bone, wishbone out first. 2 × about 20 %", AC2], ["Wing", "keep the first joint on for a supreme. 2 × about 5 %", G3], ["Thigh", "pop the hip joint, keep the oyster on. 2 × about 10 %", AC3], ["Drumstick", "split on the fat line over the joint. 2 × about 8 %", AC3]];
  return fig("Chicken: 8 pieces", "Yellow board. Carcass to stock, skin and fat to crackling.", s + keys(k), "The rest, about 25 %: carcass, neck, trim. Weigh your own yields.");
};

ART["fish-prep"] = () => {
  const round = pic("roundfish", 368, 195, {
    areas: [["206,36 250,44 280,58 306,76 306,98 206,102", AC2], ["206,102 306,98 306,122 280,138 250,152 206,170", AC2]],
    cuts: ["M206,44 C214,80 214,130 206,166", "M210,102 C240,100 270,98 300,98", "M214,150 C240,140 270,132 296,128"],
    marks: [[206, 30, 1], [270, 86, 2], [236, 70, 3], [258, 150, 4]],
    over: `<g stroke="${INK}" stroke-width="1.4">${[0, 1, 2, 3, 4, 5].map((i) => `<line x1="${218 + i * 5}" y1="80" x2="${220 + i * 5}" y2="88"/>`).join("")}</g>`,
  });
  const flat = pic("flatfish", 338, 245, {
    areas: [["88,62 120,40 160,32 200,38 230,58 255,95 264,120 88,120", AC2], ["88,120 264,120 255,145 235,180 200,202 160,205 120,195 88,170", AC3]],
    cuts: ["M92,120 L262,120", "M94,62 C80,100 82,150 98,180"],
    marks: [[176, 120, 1], [190, 76, 2], [190, 166, 3]],
  });
  const k1 = [["Behind the head", "cut down to the bone, behind the gills and fin."], ["Along the backbone", "tail to head, knife flat on the bones."], ["Pin bones", "pull with tweezers, against the grain."], ["Belly", "trim the flap and fins; bones go to fumet."]];
  const k2 = [["Down the middle", "cut along the spine, head to tail."], ["Top fillet, one side", "knife flat, fillet out to the frill."], ["Top fillet, other side", "then turn over: two more fillets."]];
  return fig("Fish: fillet cleanly", "Blue board, sharp flexible knife. Weigh your yields.",
    `<p class="lsub">Round fish: sea bass, sea bream, trout</p>` + round + keys(k1) +
    `<div class="yb"><span style="width:42%;background:${AC};color:#fff">Fillets 40–45 %</span><span style="flex:1;background:#fff;color:#5E646C">Head, frame, skin, trim</span></div>` +
    `<p class="lsub">Flat fish: sole, turbot, plaice. Four fillets</p>` + flat + keys(k2));
};

ART["five-rules"] = () => {
  const x = (t) => 12 + (t + 25) * 2.6, W = x(105) + 12;
  let s = `<svg viewBox="0 0 ${W} 200" width="${W}" role="img">`;
  const band = (a, b, f) => `<rect x="${x(a)}" y="62" width="${x(b) - x(a)}" height="44" fill="${f}"/>`;
  s += `<defs><pattern id="hz" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${AC2}"/><line x1="0" y1="0" x2="0" y2="8" stroke="${AC3}" stroke-width="2.5"/></pattern></defs>`;
  s += band(-25, -18, G3) + band(-18, 0, G2) + band(0, 5, G3) + band(5, 63, "url(#hz)") + band(63, 105, G2);
  s += `<rect x="${x(-25)}" y="62" width="${x(105) - x(-25)}" height="44" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
  for (let t = -20; t <= 100; t += 10) { s += `<line x1="${x(t)}" x2="${x(t)}" y1="106" y2="${t % 20 === 0 ? 116 : 112}" stroke="${INK}" stroke-width="1.2"/>`; if (t % 20 === 0) s += T(x(t), 132, t + "°", { fs: 13, c: G4 }); }
  const up = (t, lab, sub, c = INK) => `<line x1="${x(t)}" x2="${x(t)}" y1="26" y2="106" stroke="${c}" stroke-width="2"/>` + T(x(t) + 6, 22, lab, { a: "start", fw: 700, fs: 16, c }) + T(x(t) + 6, 42, sub, { a: "start", fs: 13.5, c: G4 });
  const dn = (t, lab, sub, c = INK) => `<line x1="${x(t)}" x2="${x(t)}" y1="62" y2="158" stroke="${c}" stroke-width="2"/>` + T(x(t) + 6, 170, lab, { a: "start", fw: 700, fs: 16, c }) + T(x(t) + 6, 190, sub, { a: "start", fs: 13.5, c: G4 });
  s += up(5, "5 °C", "fridge limit") + up(63, "63 °C", "hot holding") + dn(-18, "−18 °C", "freezer") + dn(75, "75 °C", "cook, reheat", AC);
  s += T((x(5) + x(63)) / 2, 89, "DANGER ZONE", { fw: 800, fs: 14, c: AC, ls: 0.4 });
  s += `</svg>`;
  return fig("Temperature zones", "Keep food out of the danger zone, or move it through fast.", s, "Fridge 0–4 °C. Cool cooked food from 63 °C to below 10 °C within 2 h. Reheat once, to 75 °C core.");
};
ART["core-temps"] = ART["five-rules"];

ART["standard-cuts"] = () => {
  const S = 2.3, ax = Math.cos(Math.PI / 6);
  const box = (w, h, d) => {
    const P = (X, Y, Z) => [(X - Z) * ax * S, (X + Z) * 0.5 * S - Y * S];
    const pts = [[0, 0, 0], [w, 0, 0], [w, 0, d], [0, 0, d], [0, h, 0], [w, h, 0], [w, h, d], [0, h, d]].map((p) => P(...p));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), mx = Math.min(...xs), my = Math.min(...ys);
    const f = (i) => (pts[i][0] - mx + 2).toFixed(1) + "," + (pts[i][1] - my + 2).toFixed(1);
    const pg = (ix, c) => `<polygon points="${ix.map(f).join(" ")}" fill="${c}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>`;
    return { w: Math.max(...xs) - mx + 4, h: Math.max(...ys) - my + 4, s: pg([4, 5, 6, 7], G1) + pg([1, 2, 6, 5], G3) + pg([2, 3, 7, 6], G2) };
  };
  const cuts = [["Brunoise", "3 mm", "Garnish, sauces", [3, 3, 3]], ["Small dice", "5 mm", "Soups, risotto base", [5, 5, 5]], ["Medium dice", "12 mm", "Roast veg, ragout", [12, 12, 12]], ["Large dice", "20 mm", "Stews, stocks", [20, 20, 20]], ["Julienne", "3 × 3 × 50 mm", "Salads, stir-fry", [3, 3, 50]], ["Bâtonnet", "6 × 6 × 60 mm", "Crudités, sides", [6, 6, 60]], ["Paysanne", "12 × 12 × 3 mm", "Soups", [12, 3, 12]], ["Chiffonade", "1–2 mm ribbons", "Basil, spinach", null]];
  const it = cuts.map(([n, sz, use, d]) => {
    let svg;
    if (d) { const b = box(...d); svg = `<svg viewBox="0 0 ${b.w.toFixed(1)} ${b.h.toFixed(1)}" width="${b.w.toFixed(0)}">${b.s}</svg>`; }
    else svg = `<svg viewBox="0 0 110 50" width="110">${[0, 1, 2, 3, 4].map((i) => `<path d="M8 ${42 - i * 7} C40 ${30 - i * 7} 70 ${46 - i * 7} 102 ${34 - i * 7}" fill="none" stroke="${INK}" stroke-width="1"/>`).join("")}</svg>`;
    return `<div class="ci"><div class="pic">${svg}</div><b>${n}</b><span>${sz}</span><small>${use}</small></div>`;
  }).join("");
  return fig("Classic cuts", "Every piece drawn to the same scale.", `<div class="cg">${it}</div>`);
};

ART["mise-en-place"] = () => {
  const k = 0.25, W = 530 * k, H = 325 * k;
  const frame = (ox, oy, cols, rows, lab, dim) => {
    let r = ""; const cw = W / cols, rh = H / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) r += `<rect x="${(ox + i * cw + 1.5).toFixed(1)}" y="${(oy + j * rh + 1.5).toFixed(1)}" width="${(cw - 3).toFixed(1)}" height="${(rh - 3).toFixed(1)}" rx="3" fill="${G1}" stroke="${INK}" stroke-width="1.1"/>`;
    return `<rect x="${ox - 3}" y="${oy - 3}" width="${W + 6}" height="${H + 6}" rx="5" fill="${G2}" stroke="${INK}" stroke-width="1.4"/>${r}` + T(ox, oy + H + 18, lab, { a: "start", fw: 700, fs: 13 }) + T(ox + W, oy + H + 18, dim, { a: "end", fs: 11, c: G4 });
  };
  const sv = `<svg viewBox="0 0 310 236" width="310" role="img">${frame(6, 6, 2, 1, "GN 1/2 × 2", "325 × 265")}${frame(168, 6, 3, 1, "GN 1/3 × 3", "325 × 176")}${frame(6, 128, 3, 2, "GN 1/6 × 6", "176 × 162")}${frame(168, 128, 3, 3, "GN 1/9 × 9", "176 × 108")}</svg>`;
  const pans = pic("gn", 279, 230);
  const k2 = [["1/9", "herbs, garnish"], ["1/6", "sauces, dressings"], ["1/3", "proteins, veg"], ["1/2 and 1/1", "batches. Shallow pans chill faster."]];
  return fig("Gastronorm layout", "Every pan fits the 1/1 frame: 530 × 325 mm. Drawn to scale.", sv + side(pans, keys(k2)), "Depths: 20 · 40 · 65 · 100 · 150 · 200 mm.");
};

ART["sharpening"] = () => {
  const a = Math.PI / 10, c = Math.cos(a), sn = Math.sin(a);
  const over = `<g transform="translate(6,8)"><line x1="0" y1="62" x2="92" y2="62" stroke="${INK}" stroke-width="2"/><line x1="0" y1="62" x2="${(92 * c).toFixed(1)}" y2="${(62 - 92 * sn).toFixed(1)}" stroke="${AC}" stroke-width="2.5"/><path d="M60 62 A60 60 0 0 0 ${(60 * c).toFixed(1)} ${(62 - 60 * sn).toFixed(1)}" fill="none" stroke="${AC}" stroke-width="1.5"/>` + T(0, 14, "15–20°", { a: "start", fs: 15, fw: 800, c: AC }) + T(0, 30, "per side", { a: "start", fs: 12, c: G4 }) + `</g>`;
  const s = pic("knife-stone", 249, 224, { over, marks: [[100, 138, 1], [168, 166, 2], [34, 212, 3], [212, 50, 4]] });
  const k = [["Same angle every stroke", "European knives 15–20°, Japanese 10–15° per side."], ["Wet stone", "soak 10–15 min. 1000 grit sharpens, 3000–6000 polishes."], ["Holder or damp cloth", "the stone never slides. Flatten it often."], ["Burr, then polish", "work until a burr runs along the whole edge, then light alternate strokes."]];
  return fig("On the stone", "Honing straightens the edge, sharpening makes a new one.", s + keys(k), "Test: it slices paper or tomato skin with no pressure.");
};

ART["combi-oven"] = () => {
  const s = pic("combi", 248, 252, { marks: [[27, 84, 1], [140, 106, 2], [72, 152, 3], [96, 214, 4]] });
  const k = [["Mode", "steam 30–130 °C, hot air 30–300 °C, combi 100–250 °C."], ["Rails", "GN pans with space for air; never block the fan."], ["Core probe", "thickest part, not in fat, not on bone."], ["Door seal", "clean with the programme daily; descale; check the seal."]];
  return fig("Combi oven", "Steam, dry heat or both, controlled by the core probe.", mid(s) + keys(k), "Delta-T: the chamber stays a set number of degrees (e.g. 50 °C) above the core. Gentle for big roasts.");
};

ART["blast-chiller"] = () => {
  const s = pic("chiller", 223, 270, { marks: [[96, 64, 1], [124, 140, 2], [62, 236, 3]] });
  const k = [["Probe and log", "record start, end and core temperatures."], ["Load it hot", "70 → 3 °C within 90 min. GN 50–65 mm deep, food up to 5 cm, spaced."], ["Vents clear", "do not overload; the air must move."]];
  const cyc = `<div class="tg"><span><b>Soft</b>air about 0 °C, delicate food</span><span><b>Hard</b>air to −20 °C, braises, rice</span><span><b>Freeze</b>−18 °C core within 240 min</span></div>`;
  return fig("Blast chiller", "Straight from the stove into the chiller, never cooled on the bench.", mid(s) + keys(k) + cyc, "Cook-chill: store at 0–3 °C, regenerate to 75 °C core.");
};

ART["vacuum-kit"] = () => {
  const s = pic("vacuum", 229, 278, { marks: [[106, 34, 1], [92, 170, 2], [170, 132, 3], [108, 246, 4]] });
  const k = [["Lid gasket", "clean, no cracks, or the chamber leaks."], ["Seal bar", "clean and dry; double seal for long cooks."], ["Chamber", "chill liquids first: warm liquid boils under vacuum."], ["Vacuum level", "99 % for solids, lower for liquids and soft food."]];
  return fig("Chamber vacuum packer", "Right bags, checked seals, every pack labelled.", mid(s) + keys(k), "Calibrate probes weekly: iced water 0 °C ± 1, boiling water 100 °C ± 1.");
};

ART["fryer-small"] = () => {
  const s = pic("fryer", 251, 254, { marks: [[98, 88, 1], [216, 44, 2], [90, 186, 3], [192, 154, 4]] });
  const k = [["Basket", "dry food, shake off ice, fill only to the line."], ["Thermostat", "170–180 °C, never above 190 °C. Fries: 150–160 °C, then 180 °C."], ["Oil", "filter daily; change at 24–27 % polar compounds."], ["Oil fire", "switch off, lid or fire blanket, class F extinguisher. Never water."]];
  return fig("Deep fryer", "Separate fryers for gluten-free and for fish.", s + keys(k));
};

ART["foams-siphon"] = () => {
  const s = pic("siphon", 124, 272, { marks: [[20, 30, 1], [108, 30, 2], [62, 108, 3], [64, 200, 4]] });
  const k = [["Nozzle", "strain the base through a fine sieve or it clogs."], ["Charger", "N₂O only. 0.5 L: 1 charge, 1 L: 2 charges."], ["Head and gasket", "check the gasket; release the gas before opening."], ["Bottle", "fill to the line. Cold foam: chill 2 h. Hot: hold at 60–65 °C."]];
  return fig("The siphon", "A stabiliser plus gas. N₂O for foams, CO₂ only for fizz.", side(s, keys(k)));
};

ART["spherification"] = () => {
  const s = pic("spheres", 254, 148);
  const cmp = `<div class="tg two"><span><b>Direct</b>0.5–1 % alginate in the flavour → drip into 0.5–1 % calcium chloride → rinse. Serve within minutes.</span><span><b>Reverse</b>2 % calcium lactate gluconate in the flavour → spoon into 0.5 % alginate for 2–3 min → rinse. Keeps for hours.</span></div>`;
  return fig("Spheres", "Alginate + calcium = a skin.", s + cmp, "Below pH 4 direct does not set: add sodium citrate, or use reverse.");
};

ART["shaping-baking"] = () => {
  const s = pic("bread", 266, 160, { marks: [[66, 40, 1], [22, 128, 2], [210, 128, 3]] });
  const k = [["Score", "with a lame at 30–45°, 5–10 mm deep, for an ear."], ["Bake dark", "lean bread 230–250 °C, steam for 10–15 min, then vent."], ["Check the core", "96–98 °C lean, 88–92 °C enriched. Cool 1 h on a rack."]];
  return fig("Score, steam, bake", "Tension when shaping, proof to the finger test.", s + keys(k), "Finger test: the dent springs back slowly and not completely.");
};

export { ART };
