import { describe, expect, it } from "vitest";
import { copyrightYears } from "./site";

describe("copyrightYears", () => {
  it("shows one year in the first year", () => {
    expect(copyrightYears(new Date("2026-12-31T23:59:59Z"))).toBe("2026");
  });
  it("becomes a range from the next year on", () => {
    expect(copyrightYears(new Date("2027-01-01T00:00:00Z"))).toBe("2026-2027");
    expect(copyrightYears(new Date("2030-06-01T00:00:00Z"))).toBe("2026-2030");
  });
});
