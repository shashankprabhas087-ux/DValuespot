import { describe, expect, it } from "vitest";
import {
  computeEnrichedHoldings,
  computePortfolioSummary,
  computeSectorAllocation,
} from "./portfolio";
import type { Holding, Stock, Transaction } from "@/types/domain";

function stockFixture(id: string, symbol: string, sector: Stock["sector"], price: number, prevClose: number): Stock {
  return {
    id,
    symbol,
    companyName: symbol,
    exchange: "NSE",
    sector,
    overview: "Mock",
    simulatedPricePaise: price,
    previousClosePaise: prevClose,
    volume: 10000,
    averageVolume30d: 10000,
    marketCapPaise: 1000000,
    week52HighPaise: price + 5000,
    week52LowPaise: Math.max(100, price - 5000),
    dataLabel: "MOCK",
    updatedAt: "2026-11-25T10:00:00.000Z",
  };
}

describe("portfolio calculations", () => {
  it("computes enriched holdings, summary metrics, daily P&L, total return, and sector allocation", () => {
    const tcs = stockFixture("stk-tcs", "TCS", "IT & Software", 400_000, 390_000);
    const hdfc = stockFixture("stk-hdfc", "HDFCBANK", "Banking & Finance", 150_000, 155_000);
    const stocksById = new Map<string, Stock>([
      [tcs.id, tcs],
      [hdfc.id, hdfc],
    ]);

    const rawHoldings: Holding[] = [
      { stockId: tcs.id, quantity: 5, totalCostPaise: 1_900_000, averageCostPaise: 380_000 },
      { stockId: hdfc.id, quantity: 10, totalCostPaise: 1_600_000, averageCostPaise: 160_000 },
    ];

    const enriched = computeEnrichedHoldings(rawHoldings, stocksById);
    expect(enriched).toHaveLength(2);
    // Sorted by marketValue descending: TCS (2,000,000) > HDFC (1,500,000)
    expect(enriched[0]?.symbol).toBe("TCS");
    expect(enriched[0]?.unrealizedPnlPaise).toBe(100_000);
    expect(enriched[0]?.dailyPnlPaise).toBe(50_000);
    expect(enriched[1]?.unrealizedPnlPaise).toBe(-100_000);
    expect(enriched[1]?.dailyPnlPaise).toBe(-50_000);

    const txs: Transaction[] = [
      {
        id: "tx-1",
        orderId: "ord-1",
        stockId: tcs.id,
        side: "SELL",
        quantity: 2,
        pricePaise: 410_000,
        grossAmountPaise: 820_000,
        feesPaise: 0,
        realizedPnlPaise: 40_000,
        createdAt: "2026-11-25T10:00:00.000Z",
      },
    ];

    const summary = computePortfolioSummary({
      virtualCashPaise: 6_540_000,
      holdings: enriched,
      transactions: txs,
      initialCashPaise: 10_000_000,
    });

    expect(summary.investedPaise).toBe(3_500_000);
    expect(summary.currentHoldingsValuePaise).toBe(3_500_000);
    expect(summary.unrealizedPnlPaise).toBe(0);
    expect(summary.realizedPnlPaise).toBe(40_000);
    expect(summary.dailyPnlPaise).toBe(0);
    expect(summary.totalPortfolioValuePaise).toBe(10_040_000);
    expect(summary.totalReturnPaise).toBe(40_000);
    expect(summary.totalReturnPct).toBeCloseTo(0.4, 5);

    const allocation = computeSectorAllocation(enriched);
    expect(allocation[0]?.sector).toBe("IT & Software");
    expect(allocation[0]?.weightPct).toBeCloseTo((2_000_000 / 3_500_000) * 100, 4);
    expect(allocation[1]?.sector).toBe("Banking & Finance");
  });
});
