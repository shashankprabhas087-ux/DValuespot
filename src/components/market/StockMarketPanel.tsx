"use client";

import { useState } from "react";
import { Activity } from "lucide-react";
import type { MarketQuote } from "@/lib/market/types";
import { formatVolume } from "@/utils/format";
import { MarketChart } from "./MarketChart";
import { MarketSource, marketPrice } from "./MarketPrimitives";

const NSE_RANGES = [{ label: "1W", days: 7 }, { label: "1M", days: 30 }, { label: "3M", days: 90 }] as const;

export function StockMarketPanel({ quote }: { quote: MarketQuote }) {
  const [range, setRange] = useState<(typeof NSE_RANGES)[number]>(NSE_RANGES[1]);
  const cutoff = new Date(Date.parse(quote.date) - range.days * 86_400_000).toISOString().slice(0, 10);
  const history = quote.history.filter(({ date }) => date >= cutoff);
  const data = [
    ["Open", marketPrice(quote.open)], ["High", marketPrice(quote.high)], ["Low", marketPrice(quote.low)],
    ["Previous close", marketPrice(quote.previousClose)], ["Volume", formatVolume(quote.volume)],
  ];
  return (
    <section className="market-card">
      <div className="market-card-heading chart-heading">
        <div className="section-label"><span className="section-icon mint"><Activity size={17} /></span><h2>Price history</h2></div>
        <div className="range-options" role="group" aria-label="NSE chart range">
          {NSE_RANGES.map((option) => <button type="button" key={option.label} aria-pressed={option === range} onClick={() => setRange(option)}>{option.label}</button>)}
        </div>
      </div>
      <MarketChart key={range.label} points={history} name={quote.symbol} />
      <dl className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-3 xl:grid-cols-5">
        {data.map(([label, value]) => <div key={label}><dt className="text-slate-600">{label}</dt><dd className="mt-0.5 font-bold tabular-nums">{value}</dd></div>)}
      </dl>
      <div className="stock-quote-meta"><MarketSource date={quote.date} /></div>
    </section>
  );
}
