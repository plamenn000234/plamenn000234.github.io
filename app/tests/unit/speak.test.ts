import { describe, expect, it } from "vitest";
import { spoken, sentences } from "../../src/core/speak";

describe("what the voice says for a step", () => {
  it("says the units in full", () => {
    expect(spoken("Add 300 g flour, 1.5 kg wine and 50 ml oil.", "en")).toBe("Add 300 grams flour, 1.5 kilos wine and 50 millilitres oil.");
    expect(spoken("Dice 2 cm; roll 3 mm; rest 1 min, then 2 h.", "en")).toBe("Dice 2 centimetres. roll 3 millimetres. rest 1 minute, then 2 hours.");
    expect(spoken("Bake at 180 °C (356 °F), core 63°C.", "en")).toBe("Bake at 180 degrees (356 degrees Fahrenheit), core 63 degrees.");
  });
  it("says ranges and sizes as people do", () => {
    expect(spoken("Boil 4–5 min.", "en")).toBe("Boil 4 to 5 minutes.");
    expect(spoken("Cut 2 × 3 cm.", "en")).toBe("Cut 2 by 3 centimetres.");
    expect(spoken("Keep ≤ 5 °C, reheat ≥ 75 °C.", "en")).toBe("Keep at most 5 degrees, reheat at least 75 degrees.");
  });
  it("spoons, and no sign the voice would read aloud", () => {
    expect(spoken("Salt 12 g (≈ 2 tsp), oil 1 tbsp", "en")).toBe("Salt 12 grams (2 teaspoons), oil 1 tablespoon");
  });
  it("leaves words that only look like units", () => expect(spoken("Chop in 2 g-shaped bits, Vitamin C, 3 garlic cloves", "en")).toBe("Chop in 2 g-shaped bits, Vitamin C, 3 garlic cloves"));
  it("no-break spaces are spaces", () => expect(spoken("Rest 20\u00a0min", "en")).toBe("Rest 20 minutes"));
  it("speaks Spanish", () => {
    expect(spoken("Hornea 4–5 min a 180 °C con 1,5 kg de carne y 1 cda de aceite", "es")).toBe("Hornea 4 a 5 minutos a 180 grados con 1,5 kilos de carne y 1 cucharada de aceite");
    expect(spoken("Deja 1 h; añade 2 cdta de sal", "es")).toBe("Deja 1 hora. añade 2 cucharaditas de sal");
  });
  it("cuts long text at sentences, for browsers that stop after 15 seconds", () => {
    expect(sentences("One. Two two. Three!")).toEqual(["One.", "Two two.", "Three!"]);
    expect(sentences("Bake at 1.5 bar. Rest")).toEqual(["Bake at 1.5 bar.", "Rest"]);
    expect(sentences("  ")).toEqual([]);
  });
});
