import { describe, expect, it } from "vitest";
import { getEffectiveStocks } from "./market";
import { analyzeAllStocks, analyzeStock, answerAdvisorQuestion } from "./advisor";

describe("AI stock advisor logic", () => {
  it("scores stocks transparently with full coverage when all inputs are valid", () => {
    const stocks = getEffectiveStocks();
    const tcs = stocks.find((s) => s.symbol === "TCS")!;
    const rec = analyzeStock(tcs, stocks, "2026-11-25T10:00:00.000Z");

    expect(rec.score).toBeGreaterThanOrEqual(0);
    expect(rec.score).toBeLessThanOrEqual(100);
    expect(rec.dataCoveragePct).toBe(100);
    expect(rec.factors).toHaveLength(4);
    expect(rec.factors.every((f) => f.available && f.normalizedScore !== null)).toBe(true);
  });

  it("reduces dataCoveragePct and flags caveats when averageVolume30d is missing instead of fabricating", () => {
    const stocks = getEffectiveStocks();
    const sample = { ...stocks[0]!, averageVolume30d: null };
    const rec = analyzeStock(sample, stocks, "2026-11-25T10:00:00.000Z");

    expect(rec.dataCoveragePct).toBe(80);
    const relVol = rec.factors.find((f) => f.name === "Relative Volume");
    expect(relVol?.available).toBe(false);
    expect(relVol?.normalizedScore).toBeNull();
    expect(rec.caveats.some((c) => c.includes("average volume is missing"))).toBe(true);
  });

  it("grounds chat responses in local data and refuses unavailable metrics/claims", () => {
    const stocks = getEffectiveStocks();
    const recommendations = analyzeAllStocks(stocks, "2026-11-25T10:00:00.000Z");

    const ctx = {
      stocks,
      recommendations,
      portfolioSummary: null,
      holdings: [],
    };

    const compare = answerAdvisorQuestion("Compare TCS and INFY", ctx);
    expect(compare.reply).toContain("TCS");
    expect(compare.reply).toContain("INFY");
    expect(compare.referencedStockIds).toHaveLength(2);

    const unavailable = answerAdvisorQuestion("What is the P/E ratio and guaranteed return of TCS?", ctx);
    expect(unavailable.reply.toLowerCase()).toContain("unavailable");
    expect(unavailable.referencedStockIds).toHaveLength(0);
  });
});
