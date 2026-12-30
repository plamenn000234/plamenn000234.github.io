// The letters of the phone: Android draws the text of the app 1.0-2.0 times as big as the page asks for. Text blocks grow and wrap,
// but the tab bar has one line and a fixed height, so it needs to know the factor: --tz on <html>, and the class "bigtext" from 1.25.
export function textSize(): number {
  const s = document.createElement("span"), T = "mmmmmmmmmm"; s.textContent = T;
  s.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font:100px monospace;letter-spacing:0"; document.body.append(s);
  const w = s.getBoundingClientRect().width; s.remove();
  const c = document.createElement("canvas").getContext("2d"); if (!c) return 1; c.font = "100px monospace";
  const z = w / c.measureText(T).width; return z > .5 && z < 4 ? Math.round(z * 100) / 100 : 1;
}
export function applyTextSize() {
  const z = textSize(), h = document.documentElement; h.style.setProperty("--tz", String(z)); h.classList.toggle("bigtext", z >= 1.25);
}
