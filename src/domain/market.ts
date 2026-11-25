import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import type { Exchange, MarketTickState, Sector, Stock } from "@/types/domain";

export type StockSortField = "name" | "price" | "changePct" | "volume";
export type SortDirection = "asc" | "desc";

export interface StockQueryOptions {
  search?: string;
  sector?: Sector | "ALL";
  exchange?: Exchange | "ALL";
  sortBy?: StockSortField;
  sortDir?: SortDirection;
}

export interface StockWithQuote extends Stock {
  changePaise: number;
  changePct: number;
}

/**
 * Applies persisted mock-tick quote overrides onto the base deterministic stock catalogue.
 */
export function getEffectiveStocks(
  marketTick?: MarketTickState,
  baseCatalogue: readonly Stock[] = MOCK_STOCK_CATALOGUE,
): StockWithQuote[] {
  return baseCatalogue.map((stock) => {
    const override = marketTick?.quoteOverrides[stock.id];
    const effective: Stock = override
      ? {
          ...stock,
          simulatedPricePaise: override.simulatedPricePaise,
          previousClosePaise: override.previousClosePaise,
          volume: override.volume,
          updatedAt: override.updatedAt,
        }
      : stock;

    const changePaise =
      effective.simulatedPricePaise - effective.previousClosePaise;
    const changePct =
      effective.previousClosePaise > 0
        ? (changePaise / effective.previousClosePaise) * 100
        : 0;

    return {
      ...effective,
      changePaise,
      changePct,
    };
  });
}

export function findStockBySymbol(
  symbol: string,
  marketTick?: MarketTickState,
  baseCatalogue: readonly Stock[] = MOCK_STOCK_CATALOGUE,
): StockWithQuote | undefined {
  const normalized = symbol.trim().toUpperCase();
  return getEffectiveStocks(marketTick, baseCatalogue).find(
    (s) => s.symbol.toUpperCase() === normalized,
  );
}

export function filterAndSortStocks(
  stocks: readonly StockWithQuote[],
  options: StockQueryOptions,
): StockWithQuote[] {
  const query = (options.search ?? "").trim().toLowerCase();
  const sector = options.sector ?? "ALL";
  const exchange = options.exchange ?? "ALL";
  const sortBy = options.sortBy ?? "name";
  const sortDir = options.sortDir ?? "asc";

  const filtered = stocks.filter((stock) => {
    if (sector !== "ALL" && stock.sector !== sector) return false;
    if (exchange !== "ALL" && stock.exchange !== exchange) return false;
    if (!query) return true;
    return (
      stock.symbol.toLowerCase().includes(query) ||
      stock.companyName.toLowerCase().includes(query) ||
      stock.sector.toLowerCase().includes(query)
    );
  });

  const multiplier = sortDir === "asc" ? 1 : -1;
  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "price":
        return (a.simulatedPricePaise - b.simulatedPricePaise) * multiplier;
      case "changePct":
        return (a.changePct - b.changePct) * multiplier;
      case "volume":
        return (a.volume - b.volume) * multiplier;
      case "name":
      default:
        return a.companyName.localeCompare(b.companyName) * multiplier;
    }
  });
}

export function getTopGainersAndLosers(
  stocks: readonly StockWithQuote[],
  limit = 5,
): { gainers: StockWithQuote[]; losers: StockWithQuote[] } {
  const sorted = [...stocks].sort((a, b) => b.changePct - a.changePct);
  const gainers = sorted.filter((s) => s.changePct > 0).slice(0, limit);
  const losers = [...sorted]
    .reverse()
    .filter((s) => s.changePct < 0)
    .slice(0, limit);
  return { gainers, losers };
}

/**
 * Deterministically advances all mock quotes by one simulated market tick.
 * Produces repeatable price steps without non-deterministic render-time randomness.
 */
export function advanceMockMarketTick(
  currentTick: MarketTickState,
  nowIso: string,
  baseCatalogue: readonly Stock[] = MOCK_STOCK_CATALOGUE,
): MarketTickState {
  const nextCount = currentTick.tickCount + 1;
  const quoteOverrides: MarketTickState["quoteOverrides"] = {};

  for (let i = 0; i < baseCatalogue.length; i += 1) {
    const base = baseCatalogue[i];
    if (!base) continue;
    const prev = currentTick.quoteOverrides[base.id];
    const currentPrice = prev ? prev.simulatedPricePaise : base.simulatedPricePaise;
    const currentVol = prev ? prev.volume : base.volume;

    // Deterministic pseudo-wave in [-2.8%, +2.8%] keyed by stock index and tick count
    const phase = ((i * 37 + nextCount * 19) % 29) - 14;
    const pctDelta = phase * 0.002;
    const nextPrice = Math.max(100, Math.round(currentPrice * (1 + pctDelta)));
    const volumeBump = Math.max(500, Math.round(currentVol * 0.015));

    quoteOverrides[base.id] = {
      simulatedPricePaise: nextPrice,
      previousClosePaise: base.previousClosePaise,
      volume: currentVol + volumeBump,
      updatedAt: nowIso,
    };
  }

  return {
    tickCount: nextCount,
    lastTickAt: nowIso,
    quoteOverrides,
  };
}
