import { err, ok, type DomainError, type Result } from "@/types/common";
import type {
  DemoAccount,
  Holding,
  Order,
  OrderSide,
  OrderType,
  Stock,
  Transaction,
} from "@/types/domain";
import { DEMO_FEES_PAISE } from "@/utils/format";

export interface PlaceOrderInput {
  stock: Stock;
  side: OrderSide;
  orderType: OrderType;
  quantity: number;
  limitPricePaise: number | null;
  clientRequestId: string;
  nowIso: string;
  orderId: string;
  transactionId: string;
}

export interface TradingStateSlice {
  account: DemoAccount;
  holdings: Holding[];
  orders: Order[];
  transactions: Transaction[];
}

export interface PlaceOrderOutput {
  nextState: TradingStateSlice;
  order: Order;
  transaction: Transaction | null;
}

function validateOrderBasics(input: PlaceOrderInput): Result<void, DomainError> {
  if (!Number.isSafeInteger(input.quantity) || input.quantity <= 0) {
    return err({
      code: "INVALID_QUANTITY",
      message: "Quantity must be a positive whole number (at least 1 share).",
    });
  }
  if (!Number.isSafeInteger(input.stock.simulatedPricePaise) || input.stock.simulatedPricePaise <= 0) {
    return err({
      code: "INVALID_PRICE",
      message: "Stock quote is unavailable or invalid.",
    });
  }
  if (input.orderType === "LIMIT") {
    if (
      input.limitPricePaise === null ||
      !Number.isSafeInteger(input.limitPricePaise) ||
      input.limitPricePaise <= 0
    ) {
      return err({
        code: "INVALID_LIMIT_PRICE",
        message: "Limit price must be a positive amount.",
      });
    }
  }
  return ok(undefined);
}

function executeValidatedTrade(params: {
  state: TradingStateSlice;
  stock: Stock;
  side: OrderSide;
  quantity: number;
  executionPricePaise: number;
  existingOrder: Order;
  nowIso: string;
  transactionId: string;
}): Result<TradingStateSlice & { executedOrder: Order; transaction: Transaction }, DomainError> {
  const { state, stock, side, quantity, executionPricePaise, existingOrder, nowIso, transactionId } = params;

  if (state.account.status !== "DEMO_ACTIVE") {
    return err({
      code: "ACCOUNT_INACTIVE",
      message: "Demo account is not active.",
    });
  }

  const grossAmountPaise = quantity * executionPricePaise;
  const feesPaise = DEMO_FEES_PAISE;
  const holdings = [...state.holdings];
  const existingIdx = holdings.findIndex((h) => h.stockId === stock.id);
  const existingHolding = existingIdx >= 0 ? holdings[existingIdx] : undefined;

  let nextCashPaise = state.account.virtualCashPaise;
  let realizedPnlPaise: number | null = null;

  if (side === "BUY") {
    const totalDebit = grossAmountPaise + feesPaise;
    if (nextCashPaise < totalDebit) {
      return err({
        code: "INSUFFICIENT_CASH",
        message: "Insufficient virtual cash for this simulated buy order.",
      });
    }
    nextCashPaise -= totalDebit;

    const newQuantity = (existingHolding?.quantity ?? 0) + quantity;
    const newTotalCostPaise = (existingHolding?.totalCostPaise ?? 0) + totalDebit;
    const updatedHolding: Holding = {
      stockId: stock.id,
      quantity: newQuantity,
      totalCostPaise: newTotalCostPaise,
      averageCostPaise: Math.round(newTotalCostPaise / newQuantity),
    };
    if (existingIdx >= 0) {
      holdings[existingIdx] = updatedHolding;
    } else {
      holdings.push(updatedHolding);
    }
  } else {
    if (!existingHolding || existingHolding.quantity < quantity) {
      return err({
        code: "INSUFFICIENT_HOLDINGS",
        message: `Insufficient shares held to sell ${quantity} ${stock.symbol}.`,
      });
    }
    const netProceeds = grossAmountPaise - feesPaise;
    nextCashPaise += netProceeds;

    const isFullSell = quantity === existingHolding.quantity;
    const costBasisRemoved = isFullSell
      ? existingHolding.totalCostPaise
      : Math.round((existingHolding.totalCostPaise * quantity) / existingHolding.quantity);

    realizedPnlPaise = netProceeds - costBasisRemoved;

    if (isFullSell) {
      holdings.splice(existingIdx, 1);
    } else {
      const remainingQty = existingHolding.quantity - quantity;
      const remainingCost = Math.max(0, existingHolding.totalCostPaise - costBasisRemoved);
      holdings[existingIdx] = {
        stockId: stock.id,
        quantity: remainingQty,
        totalCostPaise: remainingCost,
        averageCostPaise: Math.round(remainingCost / remainingQty),
      };
    }
  }

  const executedOrder: Order = {
    ...existingOrder,
    executedPricePaise: executionPricePaise,
    status: "EXECUTED",
    rejectionReason: null,
    executedAt: nowIso,
  };

  const transaction: Transaction = {
    id: transactionId,
    orderId: executedOrder.id,
    stockId: stock.id,
    side,
    quantity,
    pricePaise: executionPricePaise,
    grossAmountPaise,
    feesPaise,
    realizedPnlPaise,
    createdAt: nowIso,
  };

  const orderIndex = state.orders.findIndex((o) => o.id === executedOrder.id);
  const nextOrders =
    orderIndex >= 0
      ? state.orders.map((o, idx) => (idx === orderIndex ? executedOrder : o))
      : [executedOrder, ...state.orders];

  return ok({
    account: {
      ...state.account,
      virtualCashPaise: nextCashPaise,
    },
    holdings,
    orders: nextOrders,
    transactions: [transaction, ...state.transactions],
    executedOrder,
    transaction,
  });
}

/**
 * Validates and places a simulated MARKET or LIMIT order atomically.
 * Rejections return an error without mutating any state.
 */
export function placeOrder(
  state: TradingStateSlice,
  input: PlaceOrderInput,
): Result<PlaceOrderOutput, DomainError> {
  const duplicate = state.orders.find(
    (o) => o.clientRequestId === input.clientRequestId,
  );
  if (duplicate) {
    return err({
      code: "DUPLICATE_ORDER",
      message: "This order request was already submitted.",
    });
  }

  const basicCheck = validateOrderBasics(input);
  if (!basicCheck.ok) return basicCheck;

  const heldQty =
    state.holdings.find((h) => h.stockId === input.stock.id)?.quantity ?? 0;

  if (input.orderType === "LIMIT") {
    const limitPrice = input.limitPricePaise as number;
    if (input.side === "BUY") {
      const requiredCash = input.quantity * limitPrice + DEMO_FEES_PAISE;
      if (state.account.virtualCashPaise < requiredCash) {
        return err({
          code: "INSUFFICIENT_CASH",
          message: "Insufficient virtual cash to cover this limit buy order.",
        });
      }
    } else if (heldQty < input.quantity) {
      return err({
        code: "INSUFFICIENT_HOLDINGS",
        message: `Insufficient shares held to place a limit sell for ${input.quantity} ${input.stock.symbol}.`,
      });
    }

    const pendingOrder: Order = {
      id: input.orderId,
      stockId: input.stock.id,
      side: input.side,
      orderType: "LIMIT",
      quantity: input.quantity,
      limitPricePaise: limitPrice,
      executedPricePaise: null,
      status: "PENDING",
      rejectionReason: null,
      clientRequestId: input.clientRequestId,
      createdAt: input.nowIso,
      executedAt: null,
    };

    return ok({
      nextState: {
        ...state,
        orders: [pendingOrder, ...state.orders],
      },
      order: pendingOrder,
      transaction: null,
    });
  }

  const draftOrder: Order = {
    id: input.orderId,
    stockId: input.stock.id,
    side: input.side,
    orderType: "MARKET",
    quantity: input.quantity,
    limitPricePaise: null,
    executedPricePaise: null,
    status: "PENDING",
    rejectionReason: null,
    clientRequestId: input.clientRequestId,
    createdAt: input.nowIso,
    executedAt: null,
  };

  const execRes = executeValidatedTrade({
    state,
    stock: input.stock,
    side: input.side,
    quantity: input.quantity,
    executionPricePaise: input.stock.simulatedPricePaise,
    existingOrder: draftOrder,
    nowIso: input.nowIso,
    transactionId: input.transactionId,
  });

  if (!execRes.ok) return execRes;

  return ok({
    nextState: {
      account: execRes.value.account,
      holdings: execRes.value.holdings,
      orders: execRes.value.orders,
      transactions: execRes.value.transactions,
    },
    order: execRes.value.executedOrder,
    transaction: execRes.value.transaction,
  });
}

export function cancelPendingOrder(
  state: TradingStateSlice,
  orderId: string,
): Result<TradingStateSlice, DomainError> {
  const target = state.orders.find((o) => o.id === orderId);
  if (!target) {
    return err({ code: "ORDER_NOT_FOUND", message: "Order not found." });
  }
  if (target.status !== "PENDING") {
    return err({
      code: "ORDER_NOT_PENDING",
      message: "Only pending limit orders can be cancelled.",
    });
  }
  return ok({
    ...state,
    orders: state.orders.map((o) =>
      o.id === orderId ? { ...o, status: "CANCELLED" } : o,
    ),
  });
}

export function isLimitOrderEligible(order: Order, currentPricePaise: number): boolean {
  if (order.status !== "PENDING" || order.orderType !== "LIMIT" || order.limitPricePaise === null) {
    return false;
  }
  if (order.side === "BUY") {
    return currentPricePaise <= order.limitPricePaise;
  }
  return currentPricePaise >= order.limitPricePaise;
}

/**
 * Evaluates pending limit orders deterministically after a simulated market tick.
 * Eligible orders execute once at the current simulated price; orders that violate
 * cash or holdings at execution time transition to REJECTED.
 */
export function evaluatePendingLimitOrders(params: {
  state: TradingStateSlice;
  stocksById: ReadonlyMap<string, Stock>;
  nowIso: string;
  createTransactionId: (orderId: string) => string;
}): {
  nextState: TradingStateSlice;
  executedCount: number;
  rejectedCount: number;
} {
  let workingState: TradingStateSlice = {
    account: { ...params.state.account },
    holdings: [...params.state.holdings],
    orders: [...params.state.orders],
    transactions: [...params.state.transactions],
  };

  let executedCount = 0;
  let rejectedCount = 0;

  // Process oldest pending orders first for deterministic chronological priority
  const pendingChronological = [...workingState.orders]
    .filter((o) => o.status === "PENDING")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const order of pendingChronological) {
    const stock = params.stocksById.get(order.stockId);
    if (!stock || !isLimitOrderEligible(order, stock.simulatedPricePaise)) {
      continue;
    }

    const res = executeValidatedTrade({
      state: workingState,
      stock,
      side: order.side,
      quantity: order.quantity,
      executionPricePaise: stock.simulatedPricePaise,
      existingOrder: order,
      nowIso: params.nowIso,
      transactionId: params.createTransactionId(order.id),
    });

    if (res.ok) {
      workingState = {
        account: res.value.account,
        holdings: res.value.holdings,
        orders: res.value.orders,
        transactions: res.value.transactions,
      };
      executedCount += 1;
    } else {
      workingState = {
        ...workingState,
        orders: workingState.orders.map((o) =>
          o.id === order.id
            ? { ...o, status: "REJECTED", rejectionReason: res.error.message }
            : o,
        ),
      };
      rejectedCount += 1;
    }
  }

  return {
    nextState: workingState,
    executedCount,
    rejectedCount,
  };
}
