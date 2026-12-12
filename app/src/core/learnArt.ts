/* eslint-disable @typescript-eslint/ban-ts-comment -- generated SVG drawing code */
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
  if (areas.length) s += `<g mask="url(#${id})" style="mix-blend-mode:multiply">${areas.map(([pts, c]) => pts[0] === "M" ? `<path d="${pts}" fill="${c}" fill-rule="evenodd"/>` : `<polygon points="${pts}" fill="${c}"/>`).join("")}</g>`;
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
  const P = [ // [area, colour, mark x, mark y]
    ["98,0 112,0 112,108 90,108 72,96 84,64 98,40", SLOW, 100, 74],
    ["112,0 172,0 172,108 112,108", SLOW, 142, 62],
    ["172,0 222,0 222,106 172,108", FAST, 197, 62],
    ["222,0 278,0 278,104 222,106", FAST, 250, 58],
    ["278,0 330,0 318,88 282,104 278,104", FAST, 302, 54],
    ["330,0 345,0 352,40 354,205 296,205 296,150 282,104 318,88", ROAST, 332, 128],
    ["60,96 90,108 172,108 170,164 118,168 60,150", SLOW, 135, 136],
    ["172,108 234,106 234,170 172,170", SLOW, 203, 138],
    ["234,106 282,104 296,150 300,166 234,170", FAST, 262, 136],
    ["118,164 172,164 172,215 118,215", SLOW, 146, 192],
    ["290,205 356,205 356,228 290,228", SLOW, 322, 216],
  ];
  const cuts = ["M98,34 C90,54 82,76 74,96", "M112,26 L112,108", "M172,24 L172,170", "M222,24 L222,106", "M278,24 L278,104", "M330,26 L318,88 L282,104 L298,152", "M90,108 L282,104", "M234,106 L234,170", "M118,164 L172,164", "M290,205 L354,205"];
  const no = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10];
  const s = pic("beef", 377, 255, { areas: P.map(([p, c]) => [p, c]), cuts, marks: P.map(([, , x, y], i) => [x, y, no[i]]) });
  const k = [["Neck", "mince, braise", SLOW], ["Chuck", "braise, stew; the flat iron inside grills", SLOW], ["Rib", "rib-eye steaks, rib roast", FAST], ["Striploin", "sirloin steaks; the fillet runs under it and the rump", FAST], ["Rump", "steaks, roast", FAST], ["Round", "topside, silverside: roast pink or braise", ROAST], ["Brisket", "braise, smoke, cure", SLOW], ["Plate", "short ribs: braise. Skirt and onglet: hot and fast", SLOW], ["Flank", "bavette: hot and fast, slice across the grain", FAST], ["Shin and shank", "osso buco, braise, stock", SLOW]];
  return fig("Beef primals", "The middle of the back is tender. Legs, shoulder and belly work hard and need time.", s + METHOD + keys(k));
};
ART["protein-texture"] = ART["beef-cuts"];

ART["pork-lamb"] = () => {
  const pig = pic("pig", 374, 212, {
    areas: [["86,0 168,0 168,86 86,86", SLOW], ["86,86 168,86 168,150 92,150", SLOW], ["168,0 282,0 282,88 168,88", FAST], ["168,88 282,88 288,150 168,150", SLOW], ["282,0 345,0 345,40 360,58 360,172 280,172 288,150 282,88", ROAST], ["100,150 172,150 172,186 100,186", SLOW], ["276,172 360,172 360,192 276,192", SLOW]],
    cuts: ["M84,46 C90,80 92,110 92,146", "M168,10 L168,150", "M282,6 L282,88 L288,150 L282,172", "M86,86 L168,86", "M168,88 L282,88", "M104,150 L170,150", "M280,172 L352,172"],
    marks: [[128, 50, 1], [130, 118, 2], [225, 50, 3], [226, 120, 4], [318, 110, 5], [136, 168, 6], [318, 182, 6]],
  });
  const lamb = pic("lamb", 302, 252, {
    areas: [["40,72 70,66 98,42 100,120 66,126 40,100", SLOW], ["100,40 165,46 165,124 100,120", SLOW], ["165,0 205,0 205,124 165,124", FAST], ["205,0 248,0 248,120 205,124", FAST], ["248,0 286,0 286,192 232,192 236,165 248,120", ROAST], ["66,126 116,118 165,124 205,124 248,120 236,165 130,170 70,165", SLOW], ["70,165 132,165 132,212 70,212", SLOW], ["226,192 296,192 296,215 226,215", SLOW]],
    cuts: ["M100,42 L100,120", "M165,48 L165,124", "M205,48 L205,124", "M248,50 L248,120 L236,165 L232,192", "M66,126 L248,120", "M70,165 L132,165", "M226,192 L294,192"],
    marks: [[76, 98, 7], [132, 86, 8], [185, 86, 9], [226, 86, 10], [266, 120, 11], [176, 146, 12], [100, 190, 13], [262, 204, 13]],
  });
  const k1 = [["Neck end, collar", "marbled: grill, roast or braise; 68–70 °C core", SLOW], ["Hand (picnic shoulder)", "braise or slow roast to 90–95 °C for pulled pork", SLOW], ["Loin", "chops, roast to 63–65 °C, rest 5 min; tenderloin inside", FAST], ["Belly", "slow roast or braise; dry the skin for crackling", SLOW], ["Leg", "roast, or cure for ham", ROAST], ["Hock (knuckle)", "braise, then crisp", SLOW]];
  const k2 = [["Lamb neck", "braise, 3–8 h", SLOW], ["Shoulder", "slow roast, braise", SLOW], ["Rack (best end)", "French-trim, roast to 56–58 °C", FAST], ["Loin, saddle", "roast to 56–58 °C", FAST], ["Leg", "roast pink 58–60 °C, or braise", ROAST], ["Breast", "roll and braise", SLOW], ["Shank", "braise", SLOW]];
  return fig("Pork and lamb", "Same rule as beef: the loin is fast, the shoulder and legs are slow.", pig + keys(k1) + `<div class="gap"></div>` + lamb + keys(k2, 7) + METHOD);
};

ART["poultry-breakdown"] = () => {
  const s = pic("chicken", 289, 206, {
    areas: [["0,30 118,30 150,32 200,52 230,64 234,104 200,130 150,152 120,172 0,172", AC2], ["0,0 118,0 118,30 0,30", G3], ["0,172 120,172 120,206 0,206", G3], ["118,0 240,0 240,64 230,64 200,52 150,32 118,30", AC3], ["240,0 289,0 289,80 240,70", FAST], ["120,172 150,152 200,130 234,104 246,96 246,206 120,206", AC3], ["246,86 289,86 289,206 246,206", FAST]],
    cuts: ["M76,97 L196,97", "M150,32 C190,44 222,56 240,66", "M150,154 C190,138 222,122 244,104", "M240,38 L244,70", "M248,90 L246,134", "M120,20 L112,34", "M122,184 L112,170"],
    marks: [[100, 64, 1], [100, 132, 1], [70, 14, 2], [70, 188, 2], [185, 24, 3], [196, 168, 3], [266, 54, 4], [266, 112, 4]],
  });
  const k = [["Breast", "cut along the keel bone, wishbone out first. Two fillets, skinless: 24–28 %", AC2], ["Wing", "for a supreme the first joint stays on the breast. Both: 9–11 %", G3], ["Thigh", "cut the skin, pop the hip joint, keep the oyster on", AC3], ["Drumstick", "split from the thigh on the fat line over the joint. Both legs: 28–32 %", FAST]];
  return fig("Chicken: 8 pieces", "Seen from above, breast up. Yellow board.", s + keys(k), "Carcass, neck and trim: 30–35 %, to stock. Skin and fat to crackling. Weigh your own yields.");
};

ART["fish-prep"] = () => {
  const round = pic("roundfish", 368, 195, {
    areas: [["M100,36 150,32 195,36 240,48 270,62 306,76 306,116 280,128 250,150 200,160 150,160 104,150 Z M100,112 125,103 160,101 150,118 135,129 108,128 Z", AC2]],
    cuts: ["M98,38 C108,70 112,110 102,150", "M104,98 C170,98 240,98 304,98", "M108,134 C150,142 200,144 236,138"],
    marks: [[100, 28, 1], [232, 98, 2], [146, 66, 3], [176, 150, 4]],
    over: `<g stroke="${INK}" stroke-width="1.4">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<line x1="${116 + i * 7}" y1="78" x2="${118 + i * 7}" y2="88"/>`).join("")}</g>`,
  });
  const flat = pic("flatfish", 338, 245, {
    areas: [["M92,60 120,40 160,32 200,38 230,58 255,95 264,120 255,145 235,180 200,202 160,207 125,200 100,186 92,170 Z M94,122 132,118 128,132 112,148 98,146 Z", AC2]],
    cuts: ["M92,120 L262,120", "M94,62 C80,100 82,150 98,180"],
    marks: [[176, 120, 1], [190, 76, 2], [190, 166, 2]],
  });
  const k1 = [["Behind the head", "cut behind the gills and the pectoral fin, down to the bone."], ["Along the backbone", "knife flat on the bones, head to tail, lift the fillet."], ["Pin bones", "feel along the front half; pull with tweezers towards the head."], ["Belly", "trim the thin belly flap and the fins; bones go to fumet."]];
  const k2 = [["Head and spine", "cut round the head, then down the middle along the spine to the tail."], ["Two top fillets", "knife flat on the bones, work out to the frill, one side then the other."], ["Underside", "turn the fish over and repeat: four fillets in all."]];
  return fig("Fish: fillet cleanly", "Blue board, sharp flexible knife. Weigh your yields.",
    `<p class="lsub">Round fish: sea bass, sea bream, trout</p>` + round + keys(k1) +
    `<div class="yb"><span style="width:42%;background:${AC};color:#fff">Fillets 40–45 %</span><span style="flex:1;background:#fff;color:#5E646C">Head, frame, skin, trim</span></div>` +
    `<p class="lsub">Flat fish: sole, turbot, plaice</p>` + flat + keys(k2));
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
  return fig("Temperature zones", "Keep food out of the danger zone, or move it through fast.", s, "Fridge 0–4 °C. Cool cooked food from 60 °C to below 10 °C within 90 min. Reheat once, to 75 °C core.");
};
ART["core-temps"] = ART["five-rules"];

ART["standard-cuts"] = () => {
  const cuts = [["brunoise", "Brunoise", "3 × 3 × 3 mm", "Garnish, sauces"], ["small-dice", "Small dice", "5 × 5 × 5 mm", "Soups, risotto base"], ["medium-dice", "Medium dice", "12 × 12 × 12 mm", "Roast veg, ragout"], ["large-dice", "Large dice", "20 × 20 × 20 mm", "Stews, stocks"], ["julienne", "Julienne", "3 × 3 × 50 mm", "Salads, stir-fry"], ["batonnet", "Bâtonnet", "6 × 6 × 60 mm", "Crudités, sides"], ["paysanne", "Paysanne", "12 × 12 × 3 mm", "Soups"], ["chiffonade", "Chiffonade", "1–2 mm ribbons", "Basil, spinach"]];
  const it = cuts.map(([f, n, sz, use]) => `<div class="ci"><div class="pic"><img src="${src("cut-" + f)}" alt="" loading="lazy"></div><b>${n}</b><span>${sz}</span><small>${use}</small></div>`).join("");
  return fig("Classic cuts", "Same size, same cooking time.", `<div class="cg">${it}</div>`, "Square off the vegetable first, cut planks, then sticks, then dice.");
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
  const k2 = `<ul class="lk plain"><li><span><b>1/9</b> herbs, garnish</span></li><li><span><b>1/6</b> sauces, dressings</span></li><li><span><b>1/3</b> proteins, veg</span></li><li><span><b>1/2 and 1/1</b> batches. Shallow pans chill faster.</span></li></ul>`;
  return fig("Gastronorm layout", "Every pan fits the 1/1 frame: 530 × 325 mm. Drawn to scale.", sv + side(pans, k2), "Depths: 20 · 40 · 65 · 100 · 150 · 200 mm.");
};

ART["sharpening"] = () => {
  const a = Math.PI / 10, c = Math.cos(a), sn = Math.sin(a);
  const over = `<g transform="translate(6,8)"><line x1="0" y1="62" x2="92" y2="62" stroke="${INK}" stroke-width="2"/><line x1="0" y1="62" x2="${(92 * c).toFixed(1)}" y2="${(62 - 92 * sn).toFixed(1)}" stroke="${AC}" stroke-width="2.5"/><path d="M60 62 A60 60 0 0 0 ${(60 * c).toFixed(1)} ${(62 - 60 * sn).toFixed(1)}" fill="none" stroke="${AC}" stroke-width="1.5"/>` + T(0, 14, "15–20°", { a: "start", fs: 15, fw: 800, c: AC }) + T(0, 30, "per side", { a: "start", fs: 12, c: G4 }) + `</g>`;
  const s = pic("knife-stone", 249, 224, { over, marks: [[100, 138, 1], [196, 104, 2], [34, 212, 3]] });
  const k = [["Same angle every stroke", "European knives 15–20°, Japanese 10–15° per side."], ["Wet stone", "soak 10–15 min. 1000 grit sharpens, 3000–6000 polishes."], ["Holder or damp cloth", "the stone never slides. Flatten it often."]];
  return fig("On the stone", "Honing straightens the edge, sharpening makes a new one.", s + keys(k), "Sharpen until a burr runs along the whole edge, then remove it with light alternate strokes. Test: it slices paper or tomato skin with no pressure.");
};

ART["combi-oven"] = () => {
  const s = pic("combi", 248, 252, { marks: [[27, 84, 1], [140, 106, 2], [72, 152, 3]] });
  const k = [["Control panel", "steam 30–130 °C, hot air 30–300 °C, combi 100–250 °C."], ["Rails", "GN pans with space for the air; never block the fan at the back."], ["Door", "keep it shut while cooking; clean the seal and check it daily."]];
  return fig("Combi oven", "Steam, dry heat or both, controlled by the core probe.", mid(s) + keys(k), "Core probe in the thickest part, not in fat, not touching bone. Delta-T: the chamber stays a set number of degrees (e.g. 50 °C) above the core, gentle for big roasts.");
};

ART["blast-chiller"] = () => {
  const s = pic("chiller", 223, 270, { marks: [[96, 64, 1], [124, 140, 2], [62, 236, 3]] });
  const k = [["Control panel", "pick the cycle; probe in the thickest piece; log start, end and core temperatures."], ["Load it hot", "60 °C → below 10 °C within 90 min. GN 50–65 mm deep, food up to 5 cm, spaced."], ["Vents", "keep them clear and do not overload: the air must move."]];
  const cyc = `<div class="tg"><span><b>Soft</b>air about 0 °C, delicate food</span><span><b>Hard</b>air to −20 °C, braises, rice</span><span><b>Freeze</b>−18 °C core within 240 min</span></div>`;
  return fig("Blast chiller", "Straight from the stove into the chiller, never cooled on the bench.", mid(s) + keys(k) + cyc, "Cook-chill: store at 0–4 °C, regenerate to 75 °C core.");
};

ART["vacuum-kit"] = () => {
  const s = pic("vacuum", 229, 278, { marks: [[106, 34, 1], [92, 170, 2], [170, 132, 3], [108, 246, 4]] });
  const k = [["Lid and gasket", "gasket clean and without cracks, or the chamber leaks."], ["Seal bar", "clean and dry; double seal for long cooks."], ["Chamber", "chill liquids first: warm liquid boils under vacuum."], ["Control panel", "vacuum 99 % for solids, lower for liquids and soft food."]];
  return fig("Chamber vacuum packer", "Right bags, checked seals, every pack labelled.", mid(s) + keys(k), "Calibrate probes weekly: iced water 0 °C ± 1, boiling water 100 °C ± 1.");
};

ART["fryer-small"] = () => {
  const s = pic("fryer", 251, 254, { marks: [[98, 88, 1], [216, 44, 2], [34, 112, 3]] });
  const k = [["Basket", "dry food, shake off ice, do not overfill."], ["Thermostat", "170–175 °C for most frying, never above 190 °C. Fries: 150–160 °C, then 170–175 °C."], ["Oil tank", "oil between the min and max lines; filter daily; change at 24–27 % polar compounds."]];
  return fig("Deep fryer", "Separate fryers for gluten-free and for fish.", s + keys(k), "Oil fire: switch off, lid or fire blanket, class F extinguisher. Never water.");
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

// ---- drawn diagrams (no picture underneath) ----
const MEAT = "#D9A29A", MEATD = "#B9776C", CREAM = "#F3EAD7", WATER = "#CFE3F2", W1 = "#FFFFFF";
const R = (x, y, w, h, f = G1, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 4}" fill="${f}" stroke="${o.c || INK}" stroke-width="${o.w ?? 1.5}"/>`;
const P = (d, f = "none", o = {}) => `<path d="${d}" fill="${f}" stroke="${o.c || INK}" stroke-width="${o.w ?? 1.5}" stroke-linecap="round" stroke-linejoin="round"${o.da ? ` stroke-dasharray="${o.da}"` : ""}/>`;
const C = (x, y, r, f = G1, o = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${o.c || INK}" stroke-width="${o.w ?? 1.5}"/>`;
const G = (t, b) => `<g transform="${t}">${b}</g>`;

ART["storage"] = () => {
  // photo of a reach-in fridge (generated in the house style), numbered shelf by shelf
  const big = (x, y, k) => `<circle cx="${x}" cy="${y}" r="25" fill="${AC}" stroke="#fff" stroke-width="5"/>` + T(x, y + 10, k, { fs: 29, fw: 800, c: "#fff" });
  const ys = [112, 222, 292, 402, 512, 592];
  const s = pic("fridge", 400, 670, { over: ys.map((y, i) => big(40, y, i + 1)).join(""), width: 200 });
  const k = [["Ready-to-eat, cooked", "desserts: nothing raw above them."], ["Dairy, eggs, sauces", ""], ["Raw fish", "on ice, in a deep tray."], ["Raw whole meat", "seared or roasted."], ["Raw mince", "cooked to 75 °C."], ["Raw poultry", "cooked to 75 °C; drips most, so it goes lowest."]];
  return fig("Fridge order", "Top to bottom by how hot the food will be cooked.", side(s, keys(k)), "0–4 °C. Covered, labelled, dated. No more than about 75 % full: the air must move.");
};

ART["food-poisoning"] = () => {
  // one cell doubling every 20 minutes: count after each hour, bar height on a log scale
  const cnt = [1, 8, 64, 512, 4096, 32768, 262144, 2097152], lb = ["1", "8", "64", "512", "4,096", "32,768", "262,144", "2 million"];
  const W = 352, B = 190, top = 34, h = (v) => (Math.log10(v) / Math.log10(2097152)) * (B - top - 18) + 4, bw = 26, gx = 40, x0 = 24;
  let s = `<svg viewBox="0 0 ${W} 228" width="${W}" role="img" aria-label="Bacteria doubling every 20 minutes">`;
  for (let k = 1; k <= 6; k++) { const y = B - (k / Math.log10(2097152)) * (B - top - 18) - 4; s += `<line x1="16" x2="${W - 8}" y1="${y}" y2="${y}" stroke="${G2}" stroke-width="1"/>`; }
  cnt.forEach((v, i) => {
    const x = x0 + i * gx, hh = h(v), last = i === cnt.length - 1;
    s += R(x, B - hh, bw, hh, last ? AC : i >= 5 ? AC3 : AC2, { r: 3, w: 1.3 });
    s += T(last ? x + bw : x + bw / 2, B - hh - 7, lb[i], { fs: last ? 11.5 : 10, fw: last ? 800 : 600, c: last ? AC : INK, a: last ? "end" : "middle" });
    s += T(x + bw / 2, B + 16, i + " h", { fs: 11, c: G4 });
  });
  s += P(`M16,${B} L${W - 8},${B}`, "none", { w: 1.5 });
  s += T(16, 18, "Bacteria from one cell, warm food (about 37 °C)", { a: "start", fs: 11.5, fw: 700 });
  s += T(W / 2, 222, "Hours left in the danger zone (5–63 °C)", { fs: 11, fw: 600, c: G4 });
  s += `</svg>`;
  return fig("Time in the warm makes the dose", "In ideal conditions one cell divides every 10–20 minutes. Here: every 20 minutes.", s, "Each bar is 8 times the one before. Cold stops growth but does not kill; cooking to 75 °C core kills growing bacteria, not every toxin or spore.");
};

export { ART };
