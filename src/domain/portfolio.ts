import type { Holding, Sector, Stock, Transaction } from "@/types/domain";
import { INITIAL_VIRTUAL_CASH_PAISE } from "@/utils/format";

export interface EnrichedHolding extends Holding {
  symbol: string;
  companyName: string;
  sector: Sector;
  exchange: Stock["exchange"];
  currentPricePaise: number;
  previousClosePaise: number;
  marketValuePaise: number;
  unrealizedPnlPaise: number;
  unrealizedPnlPct: number;
  dailyPnlPaise: number;
}

export interface PortfolioSummary {
  virtualCashPaise: number;
  investedPaise: number;
  currentHoldingsValuePaise: number;
  totalPortfolioValuePaise: number;
  unrealizedPnlPaise: number;
  realizedPnlPaise: number;
  dailyPnlPaise: number;
  totalReturnPaise: number;
  totalReturnPct: number;
}

export interface SectorAllocationItem {
  sector: Sector;
  marketValuePaise: number;
  weightPct: number;
}

export function computeEnrichedHoldings(
  holdings: readonly Holding[],
  stocksById: ReadonlyMap<string, Stock>,
): EnrichedHolding[] {
  const result: EnrichedHolding[] = [];
  for (const h of holdings) {
    const stock = stocksById.get(h.stockId);
    if (!stock || h.quantity <= 0) continue;

    const marketValuePaise = h.quantity * stock.simulatedPricePaise;
    const unrealizedPnlPaise = marketValuePaise - h.totalCostPaise;
    const unrealizedPnlPct =
      h.totalCostPaise > 0 ? (unrealizedPnlPaise / h.totalCostPaise) * 100 : 0;
    const dailyPnlPaise =
      h.quantity * (stock.simulatedPricePaise - stock.previousClosePaise);

    result.push({
      ...h,
      averageCostPaise: Math.round(h.totalCostPaise / h.quantity),
      symbol: stock.symbol,
      companyName: stock.companyName,
      sector: stock.sector,
      exchange: stock.exchange,
      currentPricePaise: stock.simulatedPricePaise,
      previousClosePaise: stock.previousClosePaise,
      marketValuePaise,
      unrealizedPnlPaise,
      unrealizedPnlPct,
      dailyPnlPaise,
    });
  }
  return result.sort((a, b) => b.marketValuePaise - a.marketValuePaise);
}

export function computePortfolioSummary(params: {
  virtualCashPaise: number;
  holdings: readonly EnrichedHolding[];
  transactions: readonly Transaction[];
  initialCashPaise?: number;
}): PortfolioSummary {
  const initialCash = params.initialCashPaise ?? INITIAL_VIRTUAL_CASH_PAISE;
  let investedPaise = 0;
  let currentHoldingsValuePaise = 0;
  let dailyPnlPaise = 0;

  for (const h of params.holdings) {
    investedPaise += h.totalCostPaise;
    currentHoldingsValuePaise += h.marketValuePaise;
    dailyPnlPaise += h.dailyPnlPaise;
  }

  let realizedPnlPaise = 0;
  for (const tx of params.transactions) {
    if (tx.realizedPnlPaise !== null) {
      realizedPnlPaise += tx.realizedPnlPaise;
    }
  }

  const unrealizedPnlPaise = currentHoldingsValuePaise - investedPaise;
  const totalPortfolioValuePaise =
    params.virtualCashPaise + currentHoldingsValuePaise;
  const totalReturnPaise = totalPortfolioValuePaise - initialCash;
  const totalReturnPct =
    initialCash > 0 ? (totalReturnPaise / initialCash) * 100 : 0;

  return {
    virtualCashPaise: params.virtualCashPaise,
    investedPaise,
    currentHoldingsValuePaise,
    totalPortfolioValuePaise,
    unrealizedPnlPaise,
    realizedPnlPaise,
    dailyPnlPaise,
    totalReturnPaise,
    totalReturnPct,
  };
}

export function computeSectorAllocation(
  holdings: readonly EnrichedHolding[],
): SectorAllocationItem[] {
  const totals = new Map<Sector, number>();
  let grandTotal = 0;

  for (const h of holdings) {
    grandTotal += h.marketValuePaise;
    totals.set(h.sector, (totals.get(h.sector) ?? 0) + h.marketValuePaise);
  }

  if (grandTotal <= 0) return [];

  return Array.from(totals.entries())
    .map(([sector, marketValuePaise]) => ({
      sector,
      marketValuePaise,
      weightPct: (marketValuePaise / grandTotal) * 100,
    }))
    .sort((a, b) => b.marketValuePaise - a.marketValuePaise);
}
