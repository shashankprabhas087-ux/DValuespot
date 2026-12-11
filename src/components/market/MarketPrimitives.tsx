import { ArrowDownRight, ArrowUpRight, CircleDot, Minus } from "lucide-react";
import { marketDate, marketNumber } from "@/lib/market/types";

export function QuoteChange({ value, pill = false }: { value: number; pill?: boolean }) {
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <span className={`quote-change ${value > 0 ? "positive" : value < 0 ? "negative" : "flat"} ${pill ? "quote-pill" : ""}`}>
      <Icon size={13} aria-hidden="true" />
      {value > 0 ? "+" : ""}{value.toFixed(2)}%
    </span>
  );
}

const TILE_STYLES: Record<string, { text: string; theme: string }> = {
  RELIANCE: { text: "R", theme: "sand" },
  TCS: { text: "T", theme: "blue" },
  HDFCBANK: { text: "H", theme: "rose" },
  INFY: { text: "I", theme: "violet" },
  SBIN: { text: "S", theme: "blue" },
  BHARTIARTL: { text: "A", theme: "rose" },
  NIFTY: { text: "N", theme: "mint" },
  BANK: { text: "B", theme: "blue" },
  IT: { text: "IT", theme: "violet" },
  NEXT: { text: "N", theme: "sand" },
};
const THEMES = ["mint", "violet", "blue", "sand", "rose"];

export function SymbolTile({ symbol, index = false }: { symbol: string; index?: boolean }) {
  const style = TILE_STYLES[symbol] ?? { text: symbol.slice(0, 2), theme: THEMES[symbol.charCodeAt(0) % THEMES.length] };
  return <span className={`symbol-tile ${style.theme} ${index ? "index-tile" : ""}`} aria-hidden="true">{style.text}</span>;
}

export function MarketSource({ date }: { date: string | null }) {
  return <div className="market-source"><CircleDot size={14} aria-hidden="true" /><span>NSE end-of-day</span>{date && <time dateTime={date}>{marketDate(date)}</time>}</div>;
}

export const marketPrice = (value: number) => `₹${marketNumber.format(value)}`;
