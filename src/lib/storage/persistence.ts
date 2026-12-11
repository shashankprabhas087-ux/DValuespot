import { isCloudPaperId } from "@/lib/account/cloudIdentity";
import { BASE_CATALOGUE_TIMESTAMP } from "@/data/stocks";
import type { MarketTickState, PersistedAppState } from "@/types/domain";

export const STORAGE_KEY = "valuespot:demo:v1";
export const CURRENT_SCHEMA_VERSION = 1 as const;

export function createInitialMarketTick(): MarketTickState {
  return {
    tickCount: 0,
    lastTickAt: BASE_CATALOGUE_TIMESTAMP,
    quoteOverrides: {},
  };
}

export function createEmptyPersistedState(): PersistedAppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    users: [],
    sessionUserId: null,
    accounts: [],
    holdings: {},
    orders: {},
    transactions: {},
    watchlists: {},
    marketTick: createInitialMarketTick(),
  };
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

/**
 * Validates parsed localStorage payload safely, returning null when corrupt or incompatible.
 */
export function validatePersistedState(raw: unknown): PersistedAppState | null {
  if (!isRecord(raw)) return null;
  if (raw.schemaVersion !== CURRENT_SCHEMA_VERSION) return null;
  if (!Array.isArray(raw.users) || !Array.isArray(raw.accounts)) return null;
  if (raw.sessionUserId !== null && typeof raw.sessionUserId !== "string") {
    return null;
  }
  if (
    !isRecord(raw.holdings) ||
    !isRecord(raw.orders) ||
    !isRecord(raw.transactions) ||
    !isRecord(raw.watchlists) ||
    !isRecord(raw.marketTick)
  ) {
    return null;
  }

  for (const user of raw.users) {
    if (
      !isRecord(user) ||
      typeof user.id !== "string" ||
      typeof user.email !== "string" ||
      typeof user.fullName !== "string" ||
      typeof user.passwordHash !== "string" ||
      typeof user.passwordSalt !== "string"
    ) {
      return null;
    }
  }

  for (const account of raw.accounts) {
    if (
      !isRecord(account) ||
      typeof account.id !== "string" ||
      typeof account.userId !== "string" ||
      account.status !== "DEMO_ACTIVE" ||
      !Number.isSafeInteger(account.virtualCashPaise)
    ) {
      return null;
    }
  }

  if (
    typeof raw.marketTick.tickCount !== "number" ||
    typeof raw.marketTick.lastTickAt !== "string" ||
    !isRecord(raw.marketTick.quoteOverrides)
  ) {
    return null;
  }

  return raw as unknown as PersistedAppState;
}

export function loadPersistedState(): {
  state: PersistedAppState;
  corruptRecovered: boolean;
} {
  if (typeof window === "undefined") {
    return { state: createEmptyPersistedState(), corruptRecovered: false };
  }

  try {
    const rawText = window.localStorage.getItem(STORAGE_KEY);
    if (!rawText) {
      return { state: createEmptyPersistedState(), corruptRecovered: false };
    }
    const parsed: unknown = JSON.parse(rawText);
    const validated = validatePersistedState(parsed);
    if (!validated) {
      const clean = createEmptyPersistedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return { state: clean, corruptRecovered: true };
    }
    return { state: validated, corruptRecovered: false };
  } catch {
    const clean = createEmptyPersistedState();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota errors during corrupt-state fallback
    }
    return { state: clean, corruptRecovered: true };
  }
}

export function savePersistedState(state: PersistedAppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      ...state,
      users: state.users.filter((user) => !isCloudPaperId(user.id)),
      sessionUserId: isCloudPaperId(state.sessionUserId) ? null : state.sessionUserId,
    }));
  } catch {
    // Storage write errors are handled gracefully without crashing UI
  }
}

export function clearPersistedState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
