// Bottom-tab pictures (13.12, v7 after Plamen's reference): kitchen objects drawn with one even outline and a soft fill,
// on a 28 grid. A closed tab is a quiet grey drawing; the open tab stands under the heat lamp: copper outline, warm
// porcelain, a soft gloss and shadow, one orange part, and one small change (page curls, needle swings, lid lifts with
// steam, ribbon swings). Classes are prefixed t- so they never meet app styles or tests:
// f = fill, f2 = second tone, wh = white part (flour, dial, pages), o = outline, d = fine detail, a = the orange part,
// g = gloss (open only), sh = shadow on the shelf (open only). {DAY} is replaced with today's day of the month.

const SH = (rx = 8.6) => `<ellipse class="t-sh" cx="14" cy="25.3" rx="${rx}" ry="1.5"/>`;

export const ART: Record<string, string> = {
  today: `${SH(9.6)}
<path class="t-f" d="M4.6 9.2A2.8 2.8 0 0 1 7.4 6.4h13.2a2.8 2.8 0 0 1 2.8 2.8v13A2.8 2.8 0 0 1 20.6 25H7.4a2.8 2.8 0 0 1-2.8-2.8z"/>
<path class="t-a" d="M4.6 11.2v-2A2.8 2.8 0 0 1 7.4 6.4h13.2a2.8 2.8 0 0 1 2.8 2.8v2z"/>
<path class="t-g" d="M7 8.3h7.5"/>
<path class="t-o" d="M4.6 9.2A2.8 2.8 0 0 1 7.4 6.4h13.2a2.8 2.8 0 0 1 2.8 2.8v13A2.8 2.8 0 0 1 20.6 25H7.4a2.8 2.8 0 0 1-2.8-2.8zM4.6 11.2h18.8"/>
<rect class="t-f t-o t-o2" x="8.3" y="3.7" width="2.4" height="5.2" rx="1.2"/><rect class="t-f t-o t-o2" x="17.3" y="3.7" width="2.4" height="5.2" rx="1.2"/>
<text class="t-num" x="14" y="21.9">{DAY}</text>
<g class="t-curl"><path class="t-f2" d="M23.4 19.4v2.8a2.8 2.8 0 0 1-2.8 2.8h-2.9c3.1-.5 5.2-2.6 5.7-5.6z"/><path class="t-o t-o2" d="M23.4 19.4c-.5 3-2.6 5.1-5.7 5.6"/></g>`,

  tools: `${SH(9.2)}
<path class="t-f" d="M9.2 14.8h9.6a1.6 1.6 0 0 1 1.5 1.1l2.5 7.4a1.3 1.3 0 0 1-1.25 1.7H6.45a1.3 1.3 0 0 1-1.25-1.7l2.5-7.4a1.6 1.6 0 0 1 1.5-1.1z"/>
<path class="t-f2" d="M18.8 14.8a1.6 1.6 0 0 1 1.5 1.1l2.5 7.4a1.3 1.3 0 0 1-1.25 1.7h-2.2l-1.6-10.2z" opacity=".7"/>
<path class="t-o" d="M9.2 14.8h9.6a1.6 1.6 0 0 1 1.5 1.1l2.5 7.4a1.3 1.3 0 0 1-1.25 1.7H6.45a1.3 1.3 0 0 1-1.25-1.7l2.5-7.4a1.6 1.6 0 0 1 1.5-1.1z"/>
<rect class="t-f2 t-o t-o2" x="12.2" y="12.6" width="3.6" height="2.2" rx=".5"/>
<path class="t-f" d="M4.8 8.2h18.4c-.5 3-4.4 5-9.2 5s-8.7-2-9.2-5z"/>
<path class="t-g" d="M7.6 10.4c1.2.8 2.7 1.3 4.4 1.5"/>
<ellipse class="t-f2" cx="14" cy="8.2" rx="9.2" ry="1.7"/>
<path class="t-o" d="M4.8 8.2a9.2 1.7 0 0 1 18.4 0"/>
<path class="t-wh t-d" d="M8 9.2c1.6-2.2 3.6-3.5 6-3.5s4.4 1.3 6 3.5c-1.7.3-3.8.5-6 .5s-4.3-.2-6-.5z"/>
<path class="t-o" d="M4.8 8.2c.5 3 4.4 5 9.2 5s8.7-2 9.2-5a9.2 1.7 0 0 1-18.4 0"/>
<circle class="t-wh t-o t-o2" cx="14" cy="20" r="3.3"/>
<g class="t-needle"><path class="t-nd" d="M14 20l1.75-1.75"/><circle class="t-hub" cx="14" cy="20" r=".8"/></g>`,

  kitchen: `${SH(9)}
<path class="t-o t-hd" d="M6.2 14.6H5a1.6 1.6 0 0 0 0 3.2h1.2M21.8 14.6H23a1.6 1.6 0 0 1 0 3.2h-1.2"/>
<path class="t-f" d="M6.2 13.2a7.8 1.9 0 0 0 15.6 0v7.6c0 2.3-3.6 3.9-7.8 3.9s-7.8-1.6-7.8-3.9z"/>
<path class="t-f2" d="M18.6 14.8c1.9-.4 3.2-1 3.2-1.6v7.6c0 1.4-1.3 2.6-3.6 3.3.5-3 .6-6.1.4-9.3z" opacity=".75"/>
<path class="t-g" d="M8.4 16v4.6M8.4 22.1v.4"/>
<path class="t-o" d="M6.2 13.2v7.6c0 2.3 3.6 3.9 7.8 3.9s7.8-1.6 7.8-3.9v-7.6"/>
<ellipse class="t-f2 t-o" cx="14" cy="13.2" rx="7.8" ry="1.9"/>
<g class="t-steam"><path d="M9.4 9.6c-1.2-1.4.8-2.4-.3-3.9M12.4 8.6c-1.2-1.5 1-2.6-.2-4.2"/></g>
<g class="t-lid">
<path class="t-f" d="M5.8 12.9c.3-2.6 3.8-4.3 8.2-4.3s7.9 1.7 8.2 4.3c-.9.8-4.2 1.4-8.2 1.4s-7.3-.6-8.2-1.4z"/>
<path class="t-g" d="M8.6 10.9c1.3-.8 2.9-1.2 4.6-1.3"/>
<path class="t-o" d="M5.8 12.9c.3-2.6 3.8-4.3 8.2-4.3s7.9 1.7 8.2 4.3c-.9.8-4.2 1.4-8.2 1.4s-7.3-.6-8.2-1.4z"/>
<rect class="t-a t-o t-o2" x="12.3" y="6.2" width="3.4" height="2.5" rx="1.1"/>
</g>`,

  recipes: `${SH(8.4)}
<rect class="t-wh t-o" x="7.4" y="5.6" width="15" height="19" rx="1.9"/>
<path class="t-d" d="M9.6 23h10.9M20.9 7.8v13.6"/>
<rect class="t-f t-o" x="5.6" y="3.8" width="15" height="18.6" rx="2"/>
<path class="t-f2" d="M5.6 5.8a2 2 0 0 1 2-2h.9v18.6h-.9a2 2 0 0 1-2-2z" opacity=".8"/>
<path class="t-o t-o2" d="M8.5 4v18.2"/>
<path class="t-g" d="M10.4 5.8h7.8"/>
<path class="t-f t-o t-o2" d="M11.5 14.2v-1.3a1.7 1.7 0 0 1 .4-3.3 2.2 2.2 0 0 1 4 0 1.7 1.7 0 0 1 .4 3.3v1.3zM11.5 14.2h4.8v1.6h-4.8z"/>
<g class="t-ribbon"><path class="t-a t-o t-o2" d="M10 21.6h2.4v4.6l-1.2-1-1.2 1z"/></g>`,

  learn: `${SH(7.8)}
<path class="t-f" d="M8.6 17.4C5.6 17.1 4 14.6 4.7 12c.7-2.5 3.2-3.8 5.6-3.1.7-2.8 2.1-4.4 4.4-4.4s3.6 1.6 4.3 4c2.4-.4 4.6 1.2 4.8 3.7.2 2.6-1.6 4.8-4.1 5.2z"/>
<path class="t-f2" d="M19.5 8.6c2.2-.2 4.1 1.3 4.3 3.6.2 2.6-1.6 4.8-4.1 5.2h-2.6c2.3-.6 3.6-2.6 3.4-4.8-.1-1.5-.5-2.9-1-4z" opacity=".75"/>
<path class="t-g" d="M7.1 11.4c.4-.9 1.1-1.5 2-1.8M13 6.6c.4-.6.9-.9 1.6-1"/>
<path class="t-o" d="M8.6 17.4C5.6 17.1 4 14.6 4.7 12c.7-2.5 3.2-3.8 5.6-3.1.7-2.8 2.1-4.4 4.4-4.4s3.6 1.6 4.3 4c2.4-.4 4.6 1.2 4.8 3.7.2 2.6-1.6 4.8-4.1 5.2"/>
<path class="t-d" d="M11.4 17.2c-.4-1.7-.4-3.4.1-5.1M14.3 17.2v-5.4M17.2 17.2c.4-1.7.4-3.4-.1-5.1"/>
<path class="t-f t-o" d="M8.4 17.2h11.2v5.8a1.6 1.6 0 0 1-1.6 1.6H10a1.6 1.6 0 0 1-1.6-1.6z"/>
<path class="t-f2" d="M17 17.9h1.9v5.1a.9.9 0 0 1-.9.9h-1z" opacity=".75"/>
<rect class="t-a" x="9.15" y="19.6" width="9.7" height="1.9"/>
<path class="t-o" d="M8.4 17.2h11.2v5.8a1.6 1.6 0 0 1-1.6 1.6H10a1.6 1.6 0 0 1-1.6-1.6z"/>`,
};

export const art = (tab: string, day: number) => (ART[tab] || "").replace("{DAY}", String(day));
