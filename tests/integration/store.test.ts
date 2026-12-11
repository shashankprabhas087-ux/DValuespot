import { beforeEach, describe, expect, it } from "vitest";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { loadPersistedState } from "@/lib/storage/persistence";
import { INITIAL_VIRTUAL_CASH_PAISE } from "@/utils/format";

describe("ValueSpot store integration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useValueSpotStore.getState().resetDemoData();
  });

  it("supports signup, login, buy, partial sell, limit order + tick, watchlist CRUD, and persistence", async () => {
    const store = useValueSpotStore.getState();

    // 1. Signup
    const signupRes = await store.signupDemoUser({
      fullName: "Demo Learner",
      email: "learner@valuespot.demo",
      password: "Password123",
    });
    expect(signupRes.ok).toBe(true);

    let s = useValueSpotStore.getState();
    expect(s.sessionUserId).not.toBeNull();
    expect(s.accounts[0]?.virtualCashPaise).toBe(INITIAL_VIRTUAL_CASH_PAISE);

    // 2. Market Buy
    const tcs = MOCK_STOCK_CATALOGUE.find((st) => st.symbol === "TCS")!;
    const buyRes = s.submitOrder({
      stockId: tcs.id,
      side: "BUY",
      orderType: "MARKET",
      quantity: 2,
      limitPricePaise: null,
      clientRequestId: "int-buy-1",
    });
    expect(buyRes.ok).toBe(true);

    s = useValueSpotStore.getState();
    const accId = s.accounts[0]!.id;
    expect(s.accounts[0]!.virtualCashPaise).toBe(
      INITIAL_VIRTUAL_CASH_PAISE - 2 * tcs.simulatedPricePaise,
    );
    expect(s.holdings[accId]?.[0]?.quantity).toBe(2);

    // 3. Partial Sell
    const sellRes = s.submitOrder({
      stockId: tcs.id,
      side: "SELL",
      orderType: "MARKET",
      quantity: 1,
      limitPricePaise: null,
      clientRequestId: "int-sell-1",
    });
    expect(sellRes.ok).toBe(true);
    s = useValueSpotStore.getState();
    expect(s.holdings[accId]?.[0]?.quantity).toBe(1);
    expect(s.transactions[accId]).toHaveLength(2);

    // 4. Limit order + mock tick
    const infy = MOCK_STOCK_CATALOGUE.find((st) => st.symbol === "INFY")!;
    const limRes = s.submitOrder({
      stockId: infy.id,
      side: "BUY",
      orderType: "LIMIT",
      quantity: 1,
      limitPricePaise: infy.simulatedPricePaise + 50_000, // high limit so it triggers on tick
      clientRequestId: "int-lim-1",
    });
    expect(limRes.ok).toBe(true);
    if (limRes.ok) expect(limRes.value.status).toBe("PENDING");

    const tickResult = useValueSpotStore.getState().runMockMarketTick();
    expect(tickResult.tickCount).toBe(1);
    expect(tickResult.executedCount).toBe(1);

    // 5. Watchlist create & toggle
    const wlRes = useValueSpotStore.getState().createWatchlist("IT Watch");
    expect(wlRes.ok).toBe(true);
    if (wlRes.ok) {
      const toggled = useValueSpotStore
        .getState()
        .toggleStockInWatchlist(wlRes.value.id, tcs.id);
      expect(toggled.ok).toBe(true);
    }

    // 6. Logout & re-login with verified password hash
    useValueSpotStore.getState().logoutDemoUser();
    expect(useValueSpotStore.getState().sessionUserId).toBeNull();

    const badLogin = await useValueSpotStore.getState().loginDemoUser({
      email: "learner@valuespot.demo",
      password: "WrongPassword",
    });
    expect(badLogin.ok).toBe(false);

    const goodLogin = await useValueSpotStore.getState().loginDemoUser({
      email: "learner@valuespot.demo",
      password: "Password123",
    });
    expect(goodLogin.ok).toBe(true);
  });

  it("reconnects a cloud member to the same local paper account without persisting the cloud identity", () => {
    const identity = {
      id: "fixture-cloud-user",
      email: "cloud@example.invalid",
      fullName: "Cloud Fixture",
      createdAt: "2026-12-11T00:00:00Z",
    };

    const store = useValueSpotStore.getState();
    store.connectCloudPaper(identity);
    const account = useValueSpotStore.getState().accounts[0]!;
    const stock = MOCK_STOCK_CATALOGUE[0]!;
    expect(store.submitOrder({
      stockId: stock.id,
      side: "BUY",
      orderType: "MARKET",
      quantity: 1,
      limitPricePaise: null,
      clientRequestId: "cloud-paper-fixture",
    }).ok).toBe(true);

    store.disconnectCloudPaper();
    expect(useValueSpotStore.getState().sessionUserId).toBeNull();
    const persisted = loadPersistedState().state;
    expect(persisted.users).toEqual([]);
    expect(persisted.sessionUserId).toBeNull();
    expect(persisted.holdings[account.id]?.[0]?.quantity).toBe(1);

    store.connectCloudPaper(identity);
    expect(useValueSpotStore.getState().accounts).toHaveLength(1);
    expect(useValueSpotStore.getState().accounts[0]?.virtualCashPaise)
      .toBe(INITIAL_VIRTUAL_CASH_PAISE - stock.simulatedPricePaise);
  });
});
