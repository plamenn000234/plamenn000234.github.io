import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dayKeyIn, localDay } from "../../src/core/util";

// the day on the wall of the kitchen, not the one in London
describe("the day of the cook", () => {
  const tz = process.env.TZ;
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); process.env.TZ = tz; });
  const at = (zone: string, iso: string) => { process.env.TZ = zone; vi.setSystemTime(new Date(iso)); };

  it("the dish of the day stays the same from breakfast to dinner in Los Angeles", () => {
    at("America/Los_Angeles", "2027-01-15T08:00:00-08:00"); const a = localDay();
    at("America/Los_Angeles", "2027-01-15T19:00:00-08:00"); expect(localDay()).toBe(a);
    at("America/Los_Angeles", "2027-01-16T08:00:00-08:00"); expect(localDay()).toBe(a + 1);
  });
  it("yesterday is yesterday in the first hour after the night with 23 hours", () => {
    at("Europe/Madrid", "2027-03-29T00:20:00+02:00"); expect(dayKeyIn(0)).toBe("2027-03-29"); expect(dayKeyIn(-1)).toBe("2027-03-28"); expect(dayKeyIn(-2)).toBe("2027-03-27");
  });
  it("in three days, over the end of a month", () => { at("Europe/Madrid", "2027-10-30T23:50:00+02:00"); expect(dayKeyIn(3)).toBe("2027-11-02"); });
});
