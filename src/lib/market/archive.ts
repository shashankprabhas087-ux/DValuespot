import { INDICES, type IndexId, type MarketArchive, type MarketBar, type MarketOverview, type MarketQuote } from "./types";

export const NSE_ARCHIVE = "https://archives.nseindia.com";

export function archiveUrls(date: string) {
  const stamp = date.split("-").reverse().join("");
  return {
    index: `${NSE_ARCHIVE}/content/indices/ind_close_all_${stamp}.csv`,
    equity: `${NSE_ARCHIVE}/products/content/sec_bhavdata_full_${stamp}.csv`,
  };
}

function parseBar(date: string, fields: (string | number | undefined)[]): MarketBar | null {
  if (fields.some((value) => value === undefined || value === "")) return null;
  const [close, previous, volume, open, high, low] = fields.map(Number);
  if (
    close === undefined || previous === undefined || volume === undefined || open === undefined || high === undefined || low === undefined ||
    !fields.map(Number).every(Number.isFinite) || close <= 0 || previous <= 0 || volume < 0 || open <= 0 || high < low || low <= 0
  ) return null;
  return [date, close, previous, volume, open, high, low];
}

export function readIndexReport(csv: string, date: string) {
  const bars: Partial<Record<IndexId, MarketBar>> = {};
  if (!csv.startsWith("Index Name,Index Date,")) return bars;
  const expectedDate = date.split("-").reverse().join("-");
  for (const row of csv.split(/\r?\n/).slice(1)) {
    const [name, reportDate, open, high, low, close, change, , volume] = row.split(",").map((cell) => cell.trim());
    const index = INDICES.find((item) => item.archiveName === name);
    if (!index || reportDate !== expectedDate || !close || !change) continue;
    const bar = parseBar(date, [close, Math.round((Number(close) - Number(change)) * 100) / 100, volume || "0", open, high, low]);
    if (bar) bars[index.id] = bar;
  }
  return bars;
}

export function readEquityReport(csv: string, date: string, symbols: ReadonlySet<string>) {
  const bars: Record<string, MarketBar> = {};
  if (!csv.startsWith("SYMBOL, SERIES, DATE1,")) return bars;
  const reportDay = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`)).replaceAll(" ", "-").toLowerCase();
  for (const row of csv.split(/\r?\n/).slice(1)) {
    const [symbol, series, reportedDay, previous, open, high, low, , close, , volume] = row.split(",").map((cell) => cell.trim());
    if (!symbol || !symbols.has(symbol) || series !== "EQ" || reportedDay?.toLowerCase() !== reportDay) continue;
    const bar = parseBar(date, [close, previous, volume, open, high, low]);
    if (bar) bars[symbol] = bar;
  }
  return bars;
}

export function toMarketQuote(symbol: string, bars: MarketBar[], days?: number): MarketQuote | null {
  const last = bars.at(-1);
  if (!last) return null;
  const [date, close, previousClose, volume, open, high, low] = last;
  const change = Math.round((close - previousClose) * 100) / 100;
  return {
    symbol, date, close, previousClose, volume, open, high, low, change,
    changePct: (change / previousClose) * 100,
    history: bars.slice(days === undefined ? 0 : -days).map(([date, close]) => ({ date, close })),
  };
}

export function marketOverview(archive: MarketArchive): MarketOverview {
  const indices = INDICES.flatMap(({ id }) => toMarketQuote(id, archive.indices[id] ?? []) ?? []);
  const equities = Object.entries(archive.equities).flatMap(([symbol, bars]) => toMarketQuote(symbol, bars, 23) ?? []);
  const date = [...indices, ...equities].map((quote) => quote.date).sort().at(-1) ?? null;
  return { indices, equities, date };
}
