// Play icon v4 (512 px), drawn in SVG: orange field (a) and the current graphite one, re-drawn crisp (g). node tools/store_icon_v4.mjs -> /tmp/play2/icon-*.png
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const V = {
  a: { bg1: "#FF9150", bg2: "#F0621E", t1: "#FFFFFF", t2: "#E9E4DE", b1: "#5A6270", b2: "#1C2026", sh: "rgba(120,40,0,.45)" },
  g: { bg1: "#3A404A", bg2: "#1E2228", t1: "#FFFFFF", t2: "#E2DED8", b1: "#FFB07A", b2: "#E0621F", sh: "rgba(0,0,0,.55)" },
};
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 512, height: 512 } });
for (const [k, c] of Object.entries(V)) {
  await p.setContent(`<html><body style="margin:0"><svg width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="25%" cy="18%" r="95%"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></radialGradient>
    <linearGradient id="t" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c.t1}"/><stop offset="1" stop-color="${c.t2}"/></linearGradient>
    <radialGradient id="ball" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${c.b1}"/><stop offset=".55" stop-color="${c.b2}"/><stop offset="1" stop-color="${c.b2}"/></radialGradient>
    <filter id="ds" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="10" dy="16" stdDeviation="14" flood-color="${c.sh}"/></filter>
    <filter id="bev"><feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b"/><feSpecularLighting in="b" surfaceScale="5" specularConstant=".55" specularExponent="18" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="50"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".35" k4="0"/></filter>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g filter="url(#ds)"><g filter="url(#bev)">
    <path fill="url(#t)" d="M152 108 H350 A37 37 0 0 1 350 182 H293 V367 A40 40 0 0 1 213 367 V182 H152 A37 37 0 0 1 152 108 Z"/>
  </g></g>
  <g filter="url(#ds)"><circle cx="365" cy="367" r="37" fill="url(#ball)"/></g>
  <ellipse cx="354" cy="353" rx="12" ry="8" fill="#fff" opacity=".35"/>
</svg></body></html>`);
  await p.screenshot({ path: `/tmp/play2/icon-${k}.png` });
}
await b.close(); console.log("ok");
