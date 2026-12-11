import snapshot from "@/data/nse-snapshot.json";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { archiveUrls, marketOverview, readEquityReport, readIndexReport, toMarketQuote } from "./archive";
import type { MarketArchive, MarketBar } from "./types";

const knownSymbols = new Set(MOCK_STOCK_CATALOGUE.map((stock) => stock.symbol));
// The snapshot is generated from the NSE CSV reports by scripts/refresh-market-snapshot.py.
const archive = snapshot as unknown as MarketArchive;

function mergeBars(
  cached: Record<string, MarketBar[] | undefined>,
  newer: Record<string, MarketBar>[],
) {
  const result = Object.fromEntries(Object.entries(cached).map(([key, bars]) => [key, [...(bars ?? [])]]));
  for (const report of newer) {
    for (const [symbol, bar] of Object.entries(report)) {
      (result[symbol] ??= []).push(bar);
    }
  }
  return result;
}

function tradingDates(after: string | undefined) {
  const today = new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Kolkata",
  }).format();
  const dates: string[] = [];
  for (let offset = 0; offset < 10; offset++) {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - offset);
    if ([0, 6].includes(date.getUTCDay())) continue;
    const day = date.toISOString().slice(0, 10);
    if (!after || day > after) dates.push(day);
  }
  return dates.reverse();
}

async function getReport(url: string) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4500), next: { revalidate: 900 } });
    return response.ok ? await response.text() : "";
  } catch {
    // The last published snapshot remains available if the archive is temporarily offline.
    return "";
  }
}

async function currentArchive(): Promise<MarketArchive> {
  const lastIndexDate = archive.indices.NIFTY?.at(-1)?.[0];
  const lastEquityDate = archive.equities.TCS?.at(-1)?.[0];
  const indices = await Promise.all([
    Promise.all(tradingDates(lastIndexDate).map(async (date) => readIndexReport(await getReport(archiveUrls(date).index), date))),
    Promise.all(tradingDates(lastEquityDate).map(async (date) => readEquityReport(await getReport(archiveUrls(date).equity), date, knownSymbols))),
  ]);
  return {
    indices: mergeBars(archive.indices, indices[0]),
    equities: mergeBars(archive.equities, indices[1]),
  };
}

let cached: { until: number; archive: Promise<MarketArchive> } | undefined;
function getArchive() {
  if (!cached || cached.until < Date.now()) {
    cached = { until: Date.now() + 5 * 60_000, archive: currentArchive() };
  }
  return cached.archive;
}

export function getInitialMarketOverview() {
  return marketOverview(archive);
}

export async function getCurrentMarketOverview() {
  return marketOverview(await getArchive());
}

export async function getMarketDetail(symbol: string) {
  if (!knownSymbols.has(symbol)) return null;
  return toMarketQuote(symbol, (await getArchive()).equities[symbol] ?? []);
}

export function getInitialMarketDetail(symbol: string) {
  return toMarketQuote(symbol, archive.equities[symbol] ?? []);
}
