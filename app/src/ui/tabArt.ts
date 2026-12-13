// Bottom-tab pictures (13.12): small kitchen objects in three-quarter view standing on the pass, drawn on a 28 grid.
// Classes (prefixed t- so they never meet app styles or tests): lt = light face (porcelain), md = shade, dk = dark part, ac = the one orange part, ln = outline, dt = inner line,
// hl = warm rim light from the heat lamp, sh = contact shadow on the shelf. Groups that change when the tab opens:
// .on-only / .off-only, and the moving parts .lid, .steam, .needle, .flour, .ribbon, .curl (styled in TabIcon.svelte).
// {DAY} is replaced with today's day of the month.

const SHADOW = (rx = 9, cy = 25.4) => `<ellipse class="t-sh" cx="14" cy="${cy}" rx="${rx}" ry="1.35"/>`;

export const ART: Record<string, string> = {
  today: `${SHADOW(9.6)}
<path class="t-lt" d="M4.2 9.2A2.6 2.6 0 0 1 6.8 6.6h14.4a2.6 2.6 0 0 1 2.6 2.6v13.6a2.6 2.6 0 0 1-2.6 2.6H6.8a2.6 2.6 0 0 1-2.6-2.6z"/>
<path class="t-ac" d="M4.2 12.2v-3A2.6 2.6 0 0 1 6.8 6.6h14.4a2.6 2.6 0 0 1 2.6 2.6v3z"/>
<path class="t-ln" d="M4.2 9.2A2.6 2.6 0 0 1 6.8 6.6h14.4a2.6 2.6 0 0 1 2.6 2.6v13.6a2.6 2.6 0 0 1-2.6 2.6H6.8a2.6 2.6 0 0 1-2.6-2.6zM4.2 12.2h19.6"/>
<path class="t-dt" d="M6.6 26.5h14.8" opacity=".45"/>
<path class="t-hl" d="M6.6 7.5h14.8"/>
<g class="t-rings"><rect class="t-dk" x="8.6" y="3.6" width="2.4" height="5.4" rx="1.2"/><rect class="t-dk" x="17" y="3.6" width="2.4" height="5.4" rx="1.2"/></g>
<text class="t-num" x="14" y="22.3">{DAY}</text>
<path class="t-curl t-lt" d="M23.8 19.6v3.2a2.6 2.6 0 0 1-2.6 2.6h-3.1c2.9-.4 5.3-2.6 5.7-5.8z"/>
<path class="t-curl t-dt" d="M23.8 19.6c-.4 3.2-2.8 5.4-5.7 5.8"/>`,

  tools: `${SHADOW(9.2)}
<path class="t-lt" d="M7.8 13.2h12.4a1.2 1.2 0 0 1 1.17.93l2.1 9.3a1.4 1.4 0 0 1-1.37 1.71H5.9a1.4 1.4 0 0 1-1.37-1.71l2.1-9.3a1.2 1.2 0 0 1 1.17-.93z"/>
<path class="t-md" d="M17.8 13.2h2.4a1.2 1.2 0 0 1 1.17.93l2.1 9.3a1.4 1.4 0 0 1-1.37 1.71h-2.6z" opacity=".75"/>
<path class="t-ln" d="M7.8 13.2h12.4a1.2 1.2 0 0 1 1.17.93l2.1 9.3a1.4 1.4 0 0 1-1.37 1.71H5.9a1.4 1.4 0 0 1-1.37-1.71l2.1-9.3a1.2 1.2 0 0 1 1.17-.93z"/>
<rect class="t-dk" x="12.5" y="10.2" width="3" height="3.2" rx=".6"/>
<path class="t-md" d="M5.2 7.9a8.8 4.4 0 0 0 17.6 0z"/>
<ellipse class="t-lt t-rim" cx="14" cy="7.9" rx="8.8" ry="1.9"/>
<path class="t-ln" d="M5.2 7.9a8.8 4.4 0 0 0 17.6 0M5.2 7.9a8.8 1.9 0 0 1 17.6 0 8.8 1.9 0 0 1-17.6 0"/>
<g class="t-flour"><path class="t-lt" d="M8.6 7.9c1.3-2.6 3.2-3.8 5.4-3.8s4.1 1.2 5.4 3.8c-1.4.5-3.3.8-5.4.8s-4-.3-5.4-.8z"/><path class="t-dt" d="M8.6 7.9c1.3-2.6 3.2-3.8 5.4-3.8s4.1 1.2 5.4 3.8"/></g>
<path class="t-hl" d="M6.4 7.2c1.8-.8 4.6-1.2 7.6-1.2s5.8.4 7.6 1.2"/>
<circle class="t-lt" cx="14" cy="19" r="3.7"/>
<circle class="t-ln t-thin" cx="14" cy="19" r="3.7"/>
<path class="t-dt" d="M14 15.9v.9M11.3 17.4l.7.5M16.7 17.4l-.7.5" opacity=".7"/>
<g class="t-needle"><path class="t-nd" d="M14 19v-2.9"/><circle class="t-dk" cx="14" cy="19" r=".95"/></g>`,

  kitchen: `${SHADOW(9.4)}
<path class="t-lt" d="M5.4 12.2v8.6c0 2.1 3.85 3.6 8.6 3.6s8.6-1.5 8.6-3.6v-8.6z"/>
<path class="t-md" d="M18.6 12.2h4v8.6c0 1.2-1.3 2.3-3.4 2.9z" opacity=".7"/>
<path class="t-ln" d="M5.4 12.2v8.6c0 2.1 3.85 3.6 8.6 3.6s8.6-1.5 8.6-3.6v-8.6"/>
<path class="t-dt" d="M5.4 15.2c0 1.6 3.85 2.8 8.6 2.8s8.6-1.2 8.6-2.8" opacity=".55"/>
<path class="t-ln" d="M5.4 13.6H3.9a1.2 1.2 0 0 0 0 2.4h1.5M22.6 13.6h1.5a1.2 1.2 0 0 1 0 2.4h-1.5"/>
<ellipse class="t-dk" cx="14" cy="12.2" rx="8.6" ry="2.1"/>
<g class="t-steam"><path d="M10.6 8.6c-1.1-1.3.9-2.2-.2-3.6M14.2 7.8c-1.2-1.5 1-2.5-.2-4M17.6 8.6c-1.1-1.3.9-2.2-.2-3.6"/></g>
<g class="t-lid">
<path class="t-lt" d="M5 12c.3-2.9 4.1-4.7 9-4.7s8.7 1.8 9 4.7c-1 .9-4.6 1.5-9 1.5S6 12.9 5 12z"/>
<path class="t-md" d="M17.4 7.9c3.1.6 5.4 2.1 5.6 4.1-.9.8-3.3 1.3-6.4 1.5 1-1.7 1.3-3.6.8-5.6z" opacity=".6"/>
<path class="t-ln" d="M5 12c.3-2.9 4.1-4.7 9-4.7s8.7 1.8 9 4.7c-1 .9-4.6 1.5-9 1.5S6 12.9 5 12z"/>
<ellipse class="t-ac t-knob" cx="14" cy="6.9" rx="2" ry="1.05"/>
<path class="t-ln t-thin" d="M12 6.9a2 1.05 0 0 1 4 0 2 1.05 0 0 1-4 0M13.2 7.4v.6M14.8 7.4v.6"/>
</g>`,

  recipes: `${SHADOW(8.6)}
<path class="t-lt" d="M19.6 5.6l2.9 1.6v16.6l-2.9-.9z"/>
<path class="t-dt" d="M20.4 10.4l1.4.7M20.4 15.4l1.4.7M20.4 20.4l1.4.7" opacity=".4"/>
<path class="t-ln" d="M19.6 5.6l2.9 1.6v16.6l-2.9-.9"/>
<path class="t-dk" d="M5.4 6.4A2 2 0 0 1 7.4 4.4h12.2v18.5H7.4a2 2 0 0 1-2-2z"/>
<path class="t-md" d="M5.4 6.4A2 2 0 0 1 7.4 4.4h.7v18.5h-.7a2 2 0 0 1-2-2z" opacity=".55"/>
<path class="t-ln" d="M5.4 6.4A2 2 0 0 1 7.4 4.4h12.2v18.5H7.4a2 2 0 0 1-2-2zM8.1 4.6v18.1"/>
<path class="t-hl" d="M8.6 5.2h10.4"/>
<g class="t-emblem"><path class="t-lt" d="M11 15.6v-1.7a1.9 1.9 0 0 1 .3-3.7 2.6 2.6 0 0 1 4.6 0 1.9 1.9 0 0 1 .3 3.7v1.7z"/><rect class="t-lt" x="11" y="16.1" width="5.2" height="1.6" rx=".4"/></g>
<path class="t-dt t-inv" d="M10.6 19.9h6" opacity=".7"/>
<g class="t-ribbon"><path class="t-ac" d="M15.4 22.6h2.6v4.6l-1.3-1.1-1.3 1.1z"/></g>`,

  learn: `${SHADOW(8.2)}
<path class="t-lt" d="M8.4 20.4V13.6h11.2v6.8z"/>
<path class="t-lt" d="M8.6 14.4c-2.7-.4-4.3-2.6-3.8-5 .5-2.3 2.7-3.7 5-3.2C10.8 4.4 12.3 3.4 14 3.4s3.2 1 4.2 2.8c2.3-.5 4.5.9 5 3.2.5 2.4-1.1 4.6-3.8 5z"/>
<path class="t-md" d="M19.4 14.4c2.7-.4 4.3-2.6 3.8-5-.3-1.5-1.3-2.6-2.6-3 .9 1.2 1.2 2.7.7 4.1-.6 1.8-2.3 2.9-4.3 3.2z" opacity=".7"/>
<path class="t-md" d="M16.6 14.4h3v6h-3z" opacity=".55"/>
<path class="t-ln" d="M8.4 20.4v-6M19.6 20.4v-6M8.6 14.4c-2.7-.4-4.3-2.6-3.8-5 .5-2.3 2.7-3.7 5-3.2C10.8 4.4 12.3 3.4 14 3.4s3.2 1 4.2 2.8c2.3-.5 4.5.9 5 3.2.5 2.4-1.1 4.6-3.8 5"/>
<path class="t-dt" d="M11.2 20.2c-.4-1.9-.4-3.9 0-5.8M14 20.2v-5.9M16.8 20.2c.4-1.9.4-3.9 0-5.8" opacity=".75"/>
<path class="t-dt" d="M9.9 6.4c.6.8.9 1.6.9 2.4M18.1 6.4c-.6.8-.9 1.6-.9 2.4" opacity=".5"/>
<path class="t-ac t-band" d="M8.1 20.2h11.8v2.9c0 1.1-2.6 1.9-5.9 1.9s-5.9-.8-5.9-1.9z"/>
<path class="t-ln" d="M8.1 20.2h11.8v2.9c0 1.1-2.6 1.9-5.9 1.9s-5.9-.8-5.9-1.9zM8.1 20.2c0 1 2.6 1.8 5.9 1.8s5.9-.8 5.9-1.8"/>`,
};

export const art = (tab: string, day: number) => (ART[tab] || "").replace("{DAY}", String(day));
