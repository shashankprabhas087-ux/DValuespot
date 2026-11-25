import { describe, expect, it } from "vitest";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import {
  advanceMockMarketTick,
  filterAndSortStocks,
  findStockBySymbol,
  getEffectiveStocks,
  getTopGainersAndLosers,
} from "./market";

describe("market domain logic", () => {
  it("contains 100+ mock equities with required MOCK labels", () => {
    expect(MOCK_STOCK_CATALOGUE.length).toBeGreaterThanOrEqual(100);
    for (const s of MOCK_STOCK_CATALOGUE) {
      expect(s.dataLabel).toBe("MOCK");
      expect(s.simulatedPricePaise).toBeGreaterThan(0);
    }
  });

  it("finds stocks case-insensitively by symbol and filters/sorts properly", () => {
    const stocks = getEffectiveStocks();
    const tcs = findStockBySymbol("tcs");
    expect(tcs?.symbol).toBe("TCS");

    const itStocks = filterAndSortStocks(stocks, {
      sector: "IT & Software",
      exchange: "NSE",
      sortBy: "price",
      sortDir: "desc",
    });
    expect(itStocks.length).toBeGreaterThan(5);
    expect(itStocks.every((s) => s.sector === "IT & Software" && s.exchange === "NSE")).toBe(true);
    for (let i = 1; i < itStocks.length; i += 1) {
      expect(itStocks[i - 1]!.simulatedPricePaise).toBeGreaterThanOrEqual(itStocks[i]!.simulatedPricePaise);
    }

    const searchRes = filterAndSortStocks(stocks, { search: "HDFC" });
    expect(searchRes.some((s) => s.symbol === "HDFCBANK")).toBe(true);
  });

  it("computes gainers/losers and deterministic mock market ticks", () => {
    const stocks = getEffectiveStocks();
    const { gainers, losers } = getTopGainersAndLosers(stocks, 5);
    expect(gainers.length).toBeLessThanOrEqual(5);
    expect(losers.length).toBeLessThanOrEqual(5);
    expect(gainers.every((g) => g.changePct > 0)).toBe(true);
    expect(losers.every((l) => l.changePct < 0)).toBe(true);

    const tick0 = {
      tickCount: 0,
      lastTickAt: "2026-11-25T10:00:00.000Z",
      quoteOverrides: {},
    };
    const tickA = advanceMockMarketTick(tick0, "2026-11-25T10:05:00.000Z");
    const tickB = advanceMockMarketTick(tick0, "2026-11-25T10:05:00.000Z");
    expect(tickA).toEqual(tickB);
    expect(tickA.tickCount).toBe(1);
    expect(Object.keys(tickA.quoteOverrides)).toHaveLength(MOCK_STOCK_CATALOGUE.length);
  });
});
