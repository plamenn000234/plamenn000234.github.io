import { expect, test } from "vitest";
import { ES } from "../../src/core/es";
import { lang } from "../../src/core/i18n.svelte";
import { SEASONS } from "../../src/core/seasons";
import { planWhen } from "../../src/core/seasonText";

test("a Spanish cook reads the whole holiday pack in Spanish: title, text, courses and the prep timeline", () => {
  const es = ES as Record<string, string>, miss = new Set<string>();
  for (const s of SEASONS) for (const x of [s.name, s.title, s.blurb, ...s.secs.map((y) => y[0]), ...(s.plan || []).map((y) => y[1]), ...(s.menu?.lines || []).map((y) => y[0])]) if (x && !es[x]) miss.add(x);
  expect([...miss]).toEqual([]);
});

test("the left side of a prep timeline in Spanish", () => {
  const was = lang.v; lang.v = "es";
  try {
    const left = new Set(SEASONS.flatMap((s) => (s.plan || []).map((y) => y[0])));
    const english = [...left].filter((x) => /\b(before|after|day|days|weeks?|every|party|opening|sunset|Jan|Apr|Aug|Dec|January|February|March|October|Sunday|Thursday|night)\b/i.test((ES as Record<string, string>)[x] || planWhen(x)));
    expect(english).toEqual([]);
    expect(planWhen("31 Dec, 10:00")).toBe("31 dic, 10:00"); expect(planWhen("3–4 weeks before")).toBe("3–4 semanas antes"); expect(planWhen("1 week before")).toBe("1 semana antes");
    expect(planWhen("Sunset + 20 min")).toBe("Puesta de sol + 20 min"); expect(planWhen("Sunday, 09:00")).toBe("Domingo, 09:00");
  } finally { lang.v = was; }
});
