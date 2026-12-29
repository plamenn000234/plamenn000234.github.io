// One set of safe temperatures: the Doneness tool and the holiday packs say what the tech card standard says (tools/recipes/STANDARD.md).
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
const src = (f: string) => readFileSync(new URL("../../src/" + f, import.meta.url), "utf8");
test("poultry and minced meat 75 °C, pork cuts 63 °C with 5 min rest", () => {
  const std = readFileSync(new URL("../../../tools/recipes/STANDARD.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  expect(std).toContain("chicken and turkey ≥ 75 °C, minced meat and sausages ≥ 75 °C, pork loin and chops 63–65 °C + 5 min rest");
  const tool = src("tools/Doneness.svelte"), es = src("core/es.ts");
  for (const s of ["Whole cuts are safe at 63 °C core after 5 min rest. Minced pork and sausages: 75 °C.", "Chicken and turkey 75 °C core, or 65 °C held 10 min (pasteurisation). Duck breast is served pink."]) { expect(tool).toContain(s); expect(es).toContain('"' + s + '"'); }
  for (const f of ["tools/Doneness.svelte", "core/seasons.ts", "core/seasons-more.ts"]) expect(src(f)).not.toMatch(/7[2-4] °C(?! *", "75)/);
});
