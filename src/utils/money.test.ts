import { describe, expect, it } from "vitest";
import { formatInrFromPaise, rupeesToPaise } from "./money";

describe("money utilities", () => {
  it("converts rupee amounts to integer paise safely", () => {
    expect(rupeesToPaise(100000)).toBe(10_000_000);
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise(0)).toBe(0);
  });

  it("throws on non-finite rupee amounts", () => {
    expect(() => rupeesToPaise(Number.NaN)).toThrow(RangeError);
    expect(() => rupeesToPaise(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it("formats integer paise in Indian numbering with INR symbol", () => {
    expect(formatInrFromPaise(10_000_000)).toBe("₹1,00,000.00");
    expect(formatInrFromPaise(0)).toBe("₹0.00");
    expect(formatInrFromPaise(-12550)).toBe("-₹125.50");
  });

  it("rejects non-integer paise inputs", () => {
    expect(() => formatInrFromPaise(12.34)).toThrow(RangeError);
  });
});
