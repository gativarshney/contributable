import { afterEach, describe, expect, it, vi } from "vitest";
import { getSponsor, qrSvgPath } from "./sponsor";

afterEach(() => vi.unstubAllEnvs());

describe("getSponsor", () => {
  it("builds a UPI link the payer's app can open, with no amount", () => {
    const sponsor = getSponsor();
    expect(sponsor?.upiId).toBe("gativarshney@axl");
    expect(sponsor?.link).toBe(
      "upi://pay?pa=gativarshney@axl&pn=Gati%20Varshney&cu=INR&tn=Thanks%20for%20Contributable",
    );
  });

  it("fills in an amount with two decimals", () => {
    expect(getSponsor()?.linkFor(99)).toContain("&am=99.00&cu=INR");
  });

  it("uses the ID and name from the environment", () => {
    vi.stubEnv("UPI_ID", " someone.else@okaxis ");
    vi.stubEnv("UPI_NAME", "Someone Else");
    const sponsor = getSponsor();
    expect(sponsor?.link).toContain("pa=someone.else@okaxis&pn=Someone%20Else");
  });

  it.each(["not-a-upi-id", "name@", "@bank", "two words@bank", "a@b c"])(
    "hides the page for the invalid ID %s",
    (id) => {
      vi.stubEnv("UPI_ID", id);
      expect(getSponsor()).toBeNull();
    },
  );
});

describe("qrSvgPath", () => {
  it("draws square modules inside a four-module quiet zone", () => {
    const { size, d } = qrSvgPath("upi://pay?pa=gativarshney@axl");
    expect(size).toBeGreaterThan(21 + 7);
    const cells = [...d.matchAll(/M(\d+) (\d+)h1v1h-1z/g)];
    expect(cells.length).toBeGreaterThan(100);
    for (const [, x, y] of cells) {
      expect(Number(x)).toBeGreaterThanOrEqual(4);
      expect(Number(y)).toBeLessThan(size - 4);
    }
  });
});
