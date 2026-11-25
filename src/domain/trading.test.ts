import { describe, expect, it } from "vitest";
import {
  cancelPendingOrder,
  evaluatePendingLimitOrders,
  isLimitOrderEligible,
  placeOrder,
  type TradingStateSlice,
} from "./trading";
import type { Stock } from "@/types/domain";

function makeStock(overrides: Partial<Stock> = {}): Stock {
  return {
    id: "stk-tcs",
    symbol: "TCS",
    companyName: "Tata Consultancy Services",
    exchange: "NSE",
    sector: "IT & Software",
    overview: "Mock IT company",
    simulatedPricePaise: 100_000, // ₹1,000.00
    previousClosePaise: 98_000,
    volume: 100_000,
    averageVolume30d: 90_000,
    marketCapPaise: 1_000_000_000,
    week52HighPaise: 120_000,
    week52LowPaise: 80_000,
    dataLabel: "MOCK",
    updatedAt: "2026-11-25T10:00:00.000Z",
    ...overrides,
  };
}

function makeSlice(cashPaise = 10_000_000): TradingStateSlice {
  return {
    account: {
      id: "acc-1",
      userId: "usr-1",
      status: "DEMO_ACTIVE",
      virtualCashPaise: cashPaise,
      createdAt: "2026-11-25T10:00:00.000Z",
    },
    holdings: [],
    orders: [],
    transactions: [],
  };
}

describe("trading engine", () => {
  it("executes a market buy and updates wallet, holding, order, and transaction atomically", () => {
    const stock = makeStock({ simulatedPricePaise: 100_000 });
    const slice = makeSlice(10_000_000);

    const res = placeOrder(slice, {
      stock,
      side: "BUY",
      orderType: "MARKET",
      quantity: 10,
      limitPricePaise: null,
      clientRequestId: "req-1",
      nowIso: "2026-11-25T10:01:00.000Z",
      orderId: "ord-1",
      transactionId: "tx-1",
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.value.order.status).toBe("EXECUTED");
    expect(res.value.order.executedPricePaise).toBe(100_000);
    expect(res.value.nextState.account.virtualCashPaise).toBe(9_000_000);
    expect(res.value.nextState.holdings).toEqual([
      {
        stockId: "stk-tcs",
        quantity: 10,
        totalCostPaise: 1_000_000,
        averageCostPaise: 100_000,
      },
    ]);
    expect(res.value.nextState.transactions).toHaveLength(1);
    expect(res.value.transaction?.realizedPnlPaise).toBeNull();
  });

  it("maintains exact totalCostPaise weighted-average cost across multiple buys and partial/full sells", () => {
    const stockBuy1 = makeStock({ simulatedPricePaise: 100_000 }); // ₹1,000
    const slice0 = makeSlice(10_000_000);

    // Buy 2 at ₹1,000 => totalCost = 200,000
    const b1 = placeOrder(slice0, {
      stock: stockBuy1,
      side: "BUY",
      orderType: "MARKET",
      quantity: 2,
      limitPricePaise: null,
      clientRequestId: "b1",
      nowIso: "2026-11-25T10:01:00.000Z",
      orderId: "ord-b1",
      transactionId: "tx-b1",
    });
    expect(b1.ok).toBe(true);
    if (!b1.ok) return;

    // Buy 1 at ₹1,001 => totalCost = 300,100; avg = Math.round(300100/3) = 100,033
    const stockBuy2 = makeStock({ simulatedPricePaise: 100_100 });
    const b2 = placeOrder(b1.value.nextState, {
      stock: stockBuy2,
      side: "BUY",
      orderType: "MARKET",
      quantity: 1,
      limitPricePaise: null,
      clientRequestId: "b2",
      nowIso: "2026-11-25T10:02:00.000Z",
      orderId: "ord-b2",
      transactionId: "tx-b2",
    });
    expect(b2.ok).toBe(true);
    if (!b2.ok) return;

    expect(b2.value.nextState.holdings[0]).toEqual({
      stockId: "stk-tcs",
      quantity: 3,
      totalCostPaise: 300_100,
      averageCostPaise: 100_033,
    });

    // Partial sell 1 at ₹1,200 (120,000)
    // costBasisRemoved = Math.round((300,100 * 1) / 3) = 100,033
    // remainingCost = 300,100 - 100,033 = 200,067
    // realizedPnl = 120,000 - 100,033 = 19,967
    const stockSell1 = makeStock({ simulatedPricePaise: 120_000 });
    const s1 = placeOrder(b2.value.nextState, {
      stock: stockSell1,
      side: "SELL",
      orderType: "MARKET",
      quantity: 1,
      limitPricePaise: null,
      clientRequestId: "s1",
      nowIso: "2026-11-25T10:03:00.000Z",
      orderId: "ord-s1",
      transactionId: "tx-s1",
    });
    expect(s1.ok).toBe(true);
    if (!s1.ok) return;

    expect(s1.value.transaction?.realizedPnlPaise).toBe(19_967);
    expect(s1.value.nextState.holdings[0]).toEqual({
      stockId: "stk-tcs",
      quantity: 2,
      totalCostPaise: 200_067,
      averageCostPaise: 100_034,
    });

    // Full sell remaining 2 at ₹1,200 (240,000)
    // costBasisRemoved = 200,067 => realizedPnl = 39,933, holding removed
    const s2 = placeOrder(s1.value.nextState, {
      stock: stockSell1,
      side: "SELL",
      orderType: "MARKET",
      quantity: 2,
      limitPricePaise: null,
      clientRequestId: "s2",
      nowIso: "2026-11-25T10:04:00.000Z",
      orderId: "ord-s2",
      transactionId: "tx-s2",
    });
    expect(s2.ok).toBe(true);
    if (!s2.ok) return;

    expect(s2.value.transaction?.realizedPnlPaise).toBe(39_933);
    expect(s2.value.nextState.holdings).toHaveLength(0);
    // Initial 10,000,000 - 200,000 - 100,100 + 120,000 + 240,000 = 10,059,900
    // Realized sum = 19,967 + 39,933 = 59,900 (0 paise drift!)
    expect(s2.value.nextState.account.virtualCashPaise).toBe(10_059_900);
  });

  it("rejects buy exceeding virtual cash without mutating state", () => {
    const stock = makeStock({ simulatedPricePaise: 500_000 });
    const slice = makeSlice(400_000);
    const res = placeOrder(slice, {
      stock,
      side: "BUY",
      orderType: "MARKET",
      quantity: 1,
      limitPricePaise: null,
      clientRequestId: "req-fail-cash",
      nowIso: "2026-11-25T10:01:00.000Z",
      orderId: "ord-1",
      transactionId: "tx-1",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("INSUFFICIENT_CASH");
    expect(slice.account.virtualCashPaise).toBe(400_000);
    expect(slice.orders).toHaveLength(0);
    expect(slice.transactions).toHaveLength(0);
  });

  it("rejects sell exceeding held quantity without mutating state", () => {
    const stock = makeStock();
    const slice = makeSlice();
    const res = placeOrder(slice, {
      stock,
      side: "SELL",
      orderType: "MARKET",
      quantity: 1,
      limitPricePaise: null,
      clientRequestId: "req-fail-sell",
      nowIso: "2026-11-25T10:01:00.000Z",
      orderId: "ord-1",
      transactionId: "tx-1",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("INSUFFICIENT_HOLDINGS");
  });

  it("rejects zero, negative, non-integer quantities and duplicate clientRequestId", () => {
    const stock = makeStock();
    const slice = makeSlice();

    for (const qty of [0, -5, 1.5, Number.NaN]) {
      const res = placeOrder(slice, {
        stock,
        side: "BUY",
        orderType: "MARKET",
        quantity: qty,
        limitPricePaise: null,
        clientRequestId: `req-${String(qty)}`,
        nowIso: "2026-11-25T10:01:00.000Z",
        orderId: "ord-bad",
        transactionId: "tx-bad",
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe("INVALID_QUANTITY");
    }

    const first = placeOrder(slice, {
      stock,
      side: "BUY",
      orderType: "MARKET",
      quantity: 1,
      limitPricePaise: null,
      clientRequestId: "dup-id",
      nowIso: "2026-11-25T10:01:00.000Z",
      orderId: "ord-1",
      transactionId: "tx-1",
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const dup = placeOrder(first.value.nextState, {
      stock,
      side: "BUY",
      orderType: "MARKET",
      quantity: 1,
      limitPricePaise: null,
      clientRequestId: "dup-id",
      nowIso: "2026-11-25T10:02:00.000Z",
      orderId: "ord-2",
      transactionId: "tx-2",
    });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error.code).toBe("DUPLICATE_ORDER");
  });

  it("handles pending limit orders, eligibility, tick execution once, and cancellation", () => {
    const stock = makeStock({ simulatedPricePaise: 100_000 });
    const slice = makeSlice(1_000_000);

    // Place buy limit at ₹950 (95,000 paise)
    const placed = placeOrder(slice, {
      stock,
      side: "BUY",
      orderType: "LIMIT",
      quantity: 5,
      limitPricePaise: 95_000,
      clientRequestId: "lim-1",
      nowIso: "2026-11-25T10:01:00.000Z",
      orderId: "ord-lim-1",
      transactionId: "tx-unused",
    });

    expect(placed.ok).toBe(true);
    if (!placed.ok) return;
    expect(placed.value.order.status).toBe("PENDING");
    expect(placed.value.transaction).toBeNull();
    // Cash and holdings unchanged while pending
    expect(placed.value.nextState.account.virtualCashPaise).toBe(1_000_000);
    expect(placed.value.nextState.holdings).toHaveLength(0);

    // Price at ₹960 is not eligible for buy limit ₹950
    expect(isLimitOrderEligible(placed.value.order, 96_000)).toBe(false);
    // Price at ₹950 or ₹940 is eligible
    expect(isLimitOrderEligible(placed.value.order, 95_000)).toBe(true);
    expect(isLimitOrderEligible(placed.value.order, 94_000)).toBe(true);

    // Evaluate tick when price drops to ₹940
    const droppedStock = makeStock({ simulatedPricePaise: 94_000 });
    const eval1 = evaluatePendingLimitOrders({
      state: placed.value.nextState,
      stocksById: new Map([[droppedStock.id, droppedStock]]),
      nowIso: "2026-11-25T10:05:00.000Z",
      createTransactionId: () => "tx-lim-exec",
    });
    expect(eval1.executedCount).toBe(1);
    expect(eval1.rejectedCount).toBe(0);
    expect(eval1.nextState.account.virtualCashPaise).toBe(1_000_000 - 5 * 94_000);
    expect(eval1.nextState.orders[0]?.status).toBe("EXECUTED");

    // Re-evaluating again must NOT execute twice
    const eval2 = evaluatePendingLimitOrders({
      state: eval1.nextState,
      stocksById: new Map([[droppedStock.id, droppedStock]]),
      nowIso: "2026-11-25T10:06:00.000Z",
      createTransactionId: () => "tx-lim-dup",
    });
    expect(eval2.executedCount).toBe(0);
    expect(eval2.nextState.transactions).toHaveLength(1);

    // Placing and cancelling a second limit order
    const placed2 = placeOrder(eval2.nextState, {
      stock,
      side: "BUY",
      orderType: "LIMIT",
      quantity: 2,
      limitPricePaise: 90_000,
      clientRequestId: "lim-2",
      nowIso: "2026-11-25T10:07:00.000Z",
      orderId: "ord-lim-2",
      transactionId: "tx-unused-2",
    });
    expect(placed2.ok).toBe(true);
    if (!placed2.ok) return;

    const cancelled = cancelPendingOrder(placed2.value.nextState, "ord-lim-2");
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    expect(cancelled.value.orders.find((o) => o.id === "ord-lim-2")?.status).toBe("CANCELLED");

    // Cannot cancel already cancelled order
    const cancelAgain = cancelPendingOrder(cancelled.value, "ord-lim-2");
    expect(cancelAgain.ok).toBe(false);
  });
});
