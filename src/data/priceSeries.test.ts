import { describe, expect, it } from "vitest";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { generateDeterministicPriceSeries } from "./priceSeries";
import type { Timeframe } from "@/types/domain";

describe("deterministic price series generator", () => {
  it("produces identical output for identical stock and timeframe across timeframes", () => {
    const stock = MOCK_STOCK_CATALOGUE[0]!;
    const timeframes: Timeframe[] = ["1D", "1W", "1M", "1Y", "5Y"];

    for (const tf of timeframes) {
      const a = generateDeterministicPriceSeries(stock, tf);
      const b = generateDeterministicPriceSeries(stock, tf);
      expect(a).toEqual(b);
      expect(a.length).toBeGreaterThan(10);
      expect(a[a.length - 1]?.closePaise).toBe(stock.simulatedPricePaise);
      expect(a.every((p) => Number.isSafeInteger(p.closePaise) && p.closePaise > 0)).toBe(true);
    }
  });
});
