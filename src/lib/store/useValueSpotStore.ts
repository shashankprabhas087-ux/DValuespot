"use client";

import { create } from "zustand";
import { cloudPaperId, isCloudPaperId } from "@/lib/account/cloudIdentity";
import {
  createDemoAccountBundle,
  validateLoginInput,
  validateSignupInput,
  type LoginFields,
  type SignupFields,
} from "@/domain/auth";
import { advanceMockMarketTick, getEffectiveStocks } from "@/domain/market";
import {
  cancelPendingOrder,
  evaluatePendingLimitOrders,
  placeOrder,
} from "@/domain/trading";
import {
  generateSaltHex,
  hashDemoPassword,
  verifyDemoPassword,
} from "@/lib/crypto/passwordHash";
import {
  clearPersistedState,
  createEmptyPersistedState,
  loadPersistedState,
  savePersistedState,
} from "@/lib/storage/persistence";
import { err, ok, type DomainError, type Result } from "@/types/common";
import type {
  DemoAccount,
  Holding,
  Order,
  OrderSide,
  OrderType,
  PersistedAppState,
  Transaction,
  User,
  Watchlist,
} from "@/types/domain";

function createId(prefix: string): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function extractPersisted(state: ValueSpotStoreState): PersistedAppState {
  return {
    schemaVersion: state.schemaVersion,
    users: state.users,
    sessionUserId: state.sessionUserId,
    accounts: state.accounts,
    holdings: state.holdings,
    orders: state.orders,
    transactions: state.transactions,
    watchlists: state.watchlists,
    marketTick: state.marketTick,
  };
}

export interface ValueSpotStoreState extends PersistedAppState {
  hydrated: boolean;
  corruptRecovered: boolean;
  cloudReady: boolean;
  connectCloudPaper: (identity: Pick<User, "id" | "fullName" | "email" | "createdAt">) => void;
  disconnectCloudPaper: () => void;
  hydrate: () => void;
  dismissCorruptWarning: () => void;
  signupDemoUser: (input: SignupFields) => Promise<Result<User, DomainError>>;
  loginDemoUser: (input: LoginFields) => Promise<Result<User, DomainError>>;
  logoutDemoUser: () => void;
  submitOrder: (input: {
    stockId: string;
    side: OrderSide;
    orderType: OrderType;
    quantity: number;
    limitPricePaise: number | null;
    clientRequestId: string;
  }) => Result<Order, DomainError>;
  cancelOrder: (orderId: string) => Result<void, DomainError>;
  runMockMarketTick: () => {
    tickCount: number;
    executedCount: number;
    rejectedCount: number;
  };
  createWatchlist: (name: string) => Result<Watchlist, DomainError>;
  renameWatchlist: (watchlistId: string, name: string) => Result<void, DomainError>;
  deleteWatchlist: (watchlistId: string) => Result<void, DomainError>;
  toggleStockInWatchlist: (
    watchlistId: string,
    stockId: string,
  ) => Result<boolean, DomainError>;
  resetDemoData: () => void;
}

export const useValueSpotStore = create<ValueSpotStoreState>((set, get) => ({
  ...createEmptyPersistedState(),
  hydrated: false,
  corruptRecovered: false,
  cloudReady: false,

  connectCloudPaper: (identity) => {
    get().hydrate();
    const state = get();
    const userId = cloudPaperId(identity.id);
    const accountId = cloudPaperId(`paper-${identity.id}`);
    const bundle = createDemoAccountBundle({
      ...identity,
      userId,
      accountId,
      watchlistId: cloudPaperId(`watch-${identity.id}`),
      passwordHash: "",
      passwordSalt: "",
    });
    const existing = state.accounts.some((account) => account.id === accountId);
    const next: PersistedAppState = {
      ...extractPersisted(state),
      sessionUserId: userId,
      users: [...state.users.filter((user) => !isCloudPaperId(user.id)), bundle.user],
      accounts: existing ? state.accounts : [...state.accounts, bundle.account],
      watchlists: existing ? state.watchlists : { ...state.watchlists, [accountId]: [bundle.defaultWatchlist] },
    };
    savePersistedState(next);
    set({ ...next, cloudReady: true });
  },

  disconnectCloudPaper: () => {
    const state = get();
    const sessionUserId = isCloudPaperId(state.sessionUserId) ? null : state.sessionUserId;
    set({
      cloudReady: true,
      sessionUserId,
      users: state.users.filter((user) => !isCloudPaperId(user.id)),
    });
  },

  hydrate: () => {
    if (get().hydrated) return;
    const { state, corruptRecovered } = loadPersistedState();
    set({
      ...state,
      hydrated: true,
      corruptRecovered,
    });
  },

  dismissCorruptWarning: () => {
    set({ corruptRecovered: false });
  },

  signupDemoUser: async (input) => {
    const validated = validateSignupInput(input);
    if (!validated.ok) return validated;

    const current = get();
    const existing = current.users.find(
      (u) => u.email.toLowerCase() === validated.value.email,
    );
    if (existing) {
      return err({
        code: "EMAIL_EXISTS",
        message: "A demo account with this email already exists. Please sign in.",
      });
    }

    const salt = generateSaltHex();
    const passwordHash = await hashDemoPassword(validated.value.password, salt);
    const nowIso = new Date().toISOString();

    const bundle = createDemoAccountBundle({
      userId: createId("usr"),
      accountId: createId("acc"),
      watchlistId: createId("wl"),
      fullName: validated.value.fullName,
      email: validated.value.email,
      passwordHash,
      passwordSalt: salt,
      createdAt: nowIso,
    });

    const nextPersisted: PersistedAppState = {
      ...extractPersisted(get()),
      users: [...get().users, bundle.user],
      sessionUserId: bundle.user.id,
      accounts: [...get().accounts, bundle.account],
      holdings: { ...get().holdings, [bundle.account.id]: [] },
      orders: { ...get().orders, [bundle.account.id]: [] },
      transactions: { ...get().transactions, [bundle.account.id]: [] },
      watchlists: {
        ...get().watchlists,
        [bundle.account.id]: [bundle.defaultWatchlist],
      },
    };

    savePersistedState(nextPersisted);
    set(nextPersisted);
    return ok(bundle.user);
  },

  loginDemoUser: async (input) => {
    const validated = validateLoginInput(input);
    if (!validated.ok) return validated;

    const user = get().users.find(
      (u) => !isCloudPaperId(u.id) && u.email.toLowerCase() === validated.value.email,
    );
    if (!user) {
      return err({
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      });
    }

    const validPassword = await verifyDemoPassword(
      validated.value.password,
      user.passwordSalt,
      user.passwordHash,
    );
    if (!validPassword) {
      return err({
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      });
    }

    const nextPersisted: PersistedAppState = {
      ...extractPersisted(get()),
      sessionUserId: user.id,
    };
    savePersistedState(nextPersisted);
    set({ sessionUserId: user.id });
    return ok(user);
  },

  logoutDemoUser: () => {
    const nextPersisted: PersistedAppState = {
      ...extractPersisted(get()),
      sessionUserId: null,
    };
    savePersistedState(nextPersisted);
    set({ sessionUserId: null });
  },

  submitOrder: (input) => {
    const state = get();
    const account = state.accounts.find((a) => a.userId === state.sessionUserId);
    if (!account) {
      return err({
        code: "UNAUTHENTICATED",
        message: "Sign in to a demo account to place simulated orders.",
      });
    }

    const effectiveStocks = getEffectiveStocks(state.marketTick);
    const stock = effectiveStocks.find((s) => s.id === input.stockId);
    if (!stock) {
      return err({ code: "STOCK_NOT_FOUND", message: "Stock not found." });
    }

    const slice = {
      account,
      holdings: state.holdings[account.id] ?? [],
      orders: state.orders[account.id] ?? [],
      transactions: state.transactions[account.id] ?? [],
    };

    const res = placeOrder(slice, {
      stock,
      side: input.side,
      orderType: input.orderType,
      quantity: input.quantity,
      limitPricePaise: input.limitPricePaise,
      clientRequestId: input.clientRequestId,
      nowIso: new Date().toISOString(),
      orderId: createId("ord"),
      transactionId: createId("tx"),
    });

    if (!res.ok) return res;

    const nextPersisted: PersistedAppState = {
      ...extractPersisted(state),
      accounts: state.accounts.map((a) =>
        a.id === account.id ? res.value.nextState.account : a,
      ),
      holdings: {
        ...state.holdings,
        [account.id]: res.value.nextState.holdings,
      },
      orders: {
        ...state.orders,
        [account.id]: res.value.nextState.orders,
      },
      transactions: {
        ...state.transactions,
        [account.id]: res.value.nextState.transactions,
      },
    };

    savePersistedState(nextPersisted);
    set(nextPersisted);
    return ok(res.value.order);
  },

  cancelOrder: (orderId) => {
    const state = get();
    const account = state.accounts.find((a) => a.userId === state.sessionUserId);
    if (!account) {
      return err({ code: "UNAUTHENTICATED", message: "Sign in required." });
    }
    const slice = {
      account,
      holdings: state.holdings[account.id] ?? [],
      orders: state.orders[account.id] ?? [],
      transactions: state.transactions[account.id] ?? [],
    };
    const res = cancelPendingOrder(slice, orderId);
    if (!res.ok) return res;

    const nextPersisted: PersistedAppState = {
      ...extractPersisted(state),
      orders: {
        ...state.orders,
        [account.id]: res.value.orders,
      },
    };
    savePersistedState(nextPersisted);
    set(nextPersisted);
    return ok(undefined);
  },

  runMockMarketTick: () => {
    const state = get();
    const nowIso = new Date().toISOString();
    const nextTick = advanceMockMarketTick(state.marketTick, nowIso);
    const updatedStocks = getEffectiveStocks(nextTick);
    const stocksById = new Map(updatedStocks.map((s) => [s.id, s]));

    let executedCount = 0;
    let rejectedCount = 0;

    const nextAccounts: DemoAccount[] = [];
    const nextHoldings: Record<string, Holding[]> = { ...state.holdings };
    const nextOrders: Record<string, Order[]> = { ...state.orders };
    const nextTransactions: Record<string, Transaction[]> = { ...state.transactions };

    for (const acc of state.accounts) {
      const evaluated = evaluatePendingLimitOrders({
        state: {
          account: acc,
          holdings: state.holdings[acc.id] ?? [],
          orders: state.orders[acc.id] ?? [],
          transactions: state.transactions[acc.id] ?? [],
        },
        stocksById,
        nowIso,
        createTransactionId: () => createId("tx"),
      });

      executedCount += evaluated.executedCount;
      rejectedCount += evaluated.rejectedCount;
      nextAccounts.push(evaluated.nextState.account);
      nextHoldings[acc.id] = evaluated.nextState.holdings;
      nextOrders[acc.id] = evaluated.nextState.orders;
      nextTransactions[acc.id] = evaluated.nextState.transactions;
    }

    const nextPersisted: PersistedAppState = {
      ...extractPersisted(state),
      accounts: nextAccounts,
      holdings: nextHoldings,
      orders: nextOrders,
      transactions: nextTransactions,
      marketTick: nextTick,
    };

    savePersistedState(nextPersisted);
    set(nextPersisted);
    return {
      tickCount: nextTick.tickCount,
      executedCount,
      rejectedCount,
    };
  },

  createWatchlist: (name) => {
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 40) {
      return err({
        code: "INVALID_WATCHLIST_NAME",
        message: "Watchlist name must be 1 to 40 characters.",
      });
    }
    const state = get();
    const account = state.accounts.find((a) => a.userId === state.sessionUserId);
    if (!account) {
      return err({ code: "UNAUTHENTICATED", message: "Sign in required." });
    }
    const existing = state.watchlists[account.id] ?? [];
    if (existing.some((w) => w.name.toLowerCase() === trimmed.toLowerCase())) {
      return err({
        code: "DUPLICATE_WATCHLIST",
        message: "A watchlist with this name already exists.",
      });
    }

    const created: Watchlist = {
      id: createId("wl"),
      name: trimmed,
      stockIds: [],
      createdAt: new Date().toISOString(),
    };
    const nextPersisted: PersistedAppState = {
      ...extractPersisted(state),
      watchlists: {
        ...state.watchlists,
        [account.id]: [...existing, created],
      },
    };
    savePersistedState(nextPersisted);
    set(nextPersisted);
    return ok(created);
  },

  renameWatchlist: (watchlistId, name) => {
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 40) {
      return err({
        code: "INVALID_WATCHLIST_NAME",
        message: "Watchlist name must be 1 to 40 characters.",
      });
    }
    const state = get();
    const account = state.accounts.find((a) => a.userId === state.sessionUserId);
    if (!account) {
      return err({ code: "UNAUTHENTICATED", message: "Sign in required." });
    }
    const existing = state.watchlists[account.id] ?? [];
    const target = existing.find((w) => w.id === watchlistId);
    if (!target) {
      return err({ code: "NOT_FOUND", message: "Watchlist not found." });
    }
    if (
      existing.some(
        (w) =>
          w.id !== watchlistId &&
          w.name.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      return err({
        code: "DUPLICATE_WATCHLIST",
        message: "Another watchlist already uses that name.",
      });
    }

    const nextPersisted: PersistedAppState = {
      ...extractPersisted(state),
      watchlists: {
        ...state.watchlists,
        [account.id]: existing.map((w) =>
          w.id === watchlistId ? { ...w, name: trimmed } : w,
        ),
      },
    };
    savePersistedState(nextPersisted);
    set(nextPersisted);
    return ok(undefined);
  },

  deleteWatchlist: (watchlistId) => {
    const state = get();
    const account = state.accounts.find((a) => a.userId === state.sessionUserId);
    if (!account) {
      return err({ code: "UNAUTHENTICATED", message: "Sign in required." });
    }
    const existing = state.watchlists[account.id] ?? [];
    if (existing.length <= 1) {
      return err({
        code: "MIN_WATCHLIST_REQUIRED",
        message: "At least one watchlist must remain.",
      });
    }

    const nextPersisted: PersistedAppState = {
      ...extractPersisted(state),
      watchlists: {
        ...state.watchlists,
        [account.id]: existing.filter((w) => w.id !== watchlistId),
      },
    };
    savePersistedState(nextPersisted);
    set(nextPersisted);
    return ok(undefined);
  },

  toggleStockInWatchlist: (watchlistId, stockId) => {
    const state = get();
    const account = state.accounts.find((a) => a.userId === state.sessionUserId);
    if (!account) {
      return err({ code: "UNAUTHENTICATED", message: "Sign in required." });
    }
    const existing = state.watchlists[account.id] ?? [];
    const target = existing.find((w) => w.id === watchlistId);
    if (!target) {
      return err({ code: "NOT_FOUND", message: "Watchlist not found." });
    }

    const isPresent = target.stockIds.includes(stockId);
    const updatedIds = isPresent
      ? target.stockIds.filter((id) => id !== stockId)
      : [...target.stockIds, stockId];

    const nextPersisted: PersistedAppState = {
      ...extractPersisted(state),
      watchlists: {
        ...state.watchlists,
        [account.id]: existing.map((w) =>
          w.id === watchlistId ? { ...w, stockIds: updatedIds } : w,
        ),
      },
    };
    savePersistedState(nextPersisted);
    set(nextPersisted);
    return ok(!isPresent);
  },

  resetDemoData: () => {
    clearPersistedState();
    const fresh = createEmptyPersistedState();
    savePersistedState(fresh);
    set({
      ...fresh,
      hydrated: true,
      corruptRecovered: false,
    });
  },
}));
