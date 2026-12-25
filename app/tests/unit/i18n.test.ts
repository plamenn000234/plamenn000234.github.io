import { describe, it, expect } from "vitest";
import { setLang, t, tf, tp } from "../../src/core/i18n.svelte";
import { countWords, esWhen, seasonWhen, untilWords } from "../../src/core/seasonText";

describe("Spanish labels built from parts", () => {
  it("translates whole labels, ' · ' parts, counts, prefixes and suffixes", async () => {
    setLang("es");
    for (let i = 0; i < 50 && t("Settings") === "Settings"; i++) await new Promise((r) => setTimeout(r, 10));
    expect(t("Settings")).toBe("Ajustes");
    expect(tp("Leek, white and light green · 40 %")).toBe("Puerro, parte blanca y verde claro · 40 %");
    expect(tp("Raw fish and seafood · 1 day")).toBe("Pescado y marisco crudos · 1 día");
    expect(tp("70 portions")).toBe("70 raciones");
    expect(tp("8,734 tech cards in grams")).toBe("8,734 fichas técnicas en gramos");
    expect(tp("Finish and plate: CHOUX PASTRY")).toBe("Terminar y emplatar: CHOUX PASTRY");
    expect(tp("CHOUX PASTRY, morning mise en place")).toBe("CHOUX PASTRY, mise en place por la mañana");
    // unknown text and numbers stay as they are
    expect(tp("Pâte à choux")).toBe("Pâte à choux");
    expect(tp("52–54 °C")).toBe("52–54 °C");
    setLang("en");
    expect(tp("70 portions")).toBe("70 portions");
  });
  it("puts values into whole sentences and writes the holiday dates in Spanish", async () => {
    expect(tf("{0} products", 12)).toBe("12 products");
    expect(seasonWhen("Christmas · until 26 December")).toBe("Christmas · until 26 December");
    setLang("es");
    for (let i = 0; i < 50 && t("Settings") === "Settings"; i++) await new Promise((r) => setTimeout(r, 10));
    expect(tf("{0} products", 12)).toBe("12 productos");
    expect(tp("Stock / broth base · 0–0.3 % of water")).toBe("Fondo o caldo base · 0–0.3 % del agua");
    expect(esWhen("until 26 December")).toBe("hasta el 26 de diciembre");
    expect(esWhen("Tuesday 9 February")).toBe("martes 9 de febrero");
    expect(seasonWhen("Christmas · until 26 December")).toBe("Navidad · hasta el 26 de diciembre");
    expect(countWords("days to 24.12")).toMatch(/^días .*24\.12$/);
    expect(untilWords("days to 24.12")).toBe("Hasta el 24.12");
    setLang("en");
  });
});
