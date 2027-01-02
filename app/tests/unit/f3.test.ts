import { expect, it } from "vitest";
import { f3 } from "../../src/core/util";
it("a converted amount keeps three digits that count", () => {
  expect([0.125, 0.0313, 2.8411, 16.0, 47.96, 236.59, 1250.4].map(f3)).toEqual(["0.125", "0.031", "2.84", "16", "48", "237", "1,250"]);
});
