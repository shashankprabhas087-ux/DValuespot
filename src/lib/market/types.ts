export const INDICES = [
  { id: "NIFTY", name: "NIFTY 50", archiveName: "Nifty 50", label: "Broad market" },
  { id: "BANK", name: "NIFTY BANK", archiveName: "Nifty Bank", label: "Banking" },
  { id: "IT", name: "NIFTY IT", archiveName: "Nifty IT", label: "Technology" },
  { id: "NEXT", name: "NIFTY NEXT 50", archiveName: "Nifty Next 50", label: "Large caps" },
] as const;

export type IndexId = (typeof INDICES)[number]["id"];
export type MarketBar = [date: string, close: number, previousClose: number, volume: number, open: number, high: number, low: number];
export type MarketArchive = { indices: Partial<Record<IndexId, MarketBar[]>>; equities: Record<string, MarketBar[]> };

export interface MarketQuote {
  symbol: string;
  date: string;
  close: number;
  previousClose: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  change: number;
  changePct: number;
  history: { date: string; close: number }[];
}

export interface MarketOverview {
  indices: MarketQuote[];
  equities: MarketQuote[];
  date: string | null;
}

export function marketDate(date: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

export const marketNumber = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
