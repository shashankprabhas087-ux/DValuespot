"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownUp, ArrowLeft, ArrowRight, Search } from "lucide-react";
import { ALL_SECTORS, MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { type MarketOverview, type MarketQuote, marketDate } from "@/lib/market/types";
import { Input, Select } from "@/components/ui/input";
import { formatVolume } from "@/utils/format";
import { MarketSource, marketPrice, QuoteChange, SymbolTile } from "./MarketPrimitives";
import { useMarketOverview } from "./useMarketOverview";

const PAGE_SIZE = 15;
const STOCKS = new Map(MOCK_STOCK_CATALOGUE.map((stock) => [stock.symbol, stock]));
const SORT_FIELDS = {
  symbol: "Company",
  close: "Price",
  changePct: "Change",
  volume: "Volume",
} satisfies Partial<Record<keyof MarketQuote, string>>;
type SortField = keyof typeof SORT_FIELDS;

export function StockCatalogue({ initial }: { initial: MarketOverview }) {
  const market = useMarketOverview(initial);
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("");
  const [sort, setSort] = useState<{ field: SortField; ascending: boolean }>({ field: "symbol", ascending: true });
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => {
    const term = query.trim().toUpperCase();
    return market.equities
      .filter((quote) => {
        const company = STOCKS.get(quote.symbol);
        return (!sector || company?.sector === sector) &&
          (!term || quote.symbol.includes(term) || company?.companyName.toUpperCase().includes(term));
      })
      .sort((a, b) => {
        const order = sort.field === "symbol" ? a.symbol.localeCompare(b.symbol) : a[sort.field] - b[sort.field];
        return sort.ascending ? order : -order;
      });
  }, [market, query, sector, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visiblePage = Math.min(page, pageCount);
  const first = (visiblePage - 1) * PAGE_SIZE;

  function toggleSort(field: SortField) {
    setSort((current) => ({ field, ascending: field === current.field ? !current.ascending : field === "symbol" }));
    setPage(1);
  }

  function sortHead(field: SortField, classes?: string) {
    return <th scope="col" className={classes} aria-sort={sort.field === field ? sort.ascending ? "ascending" : "descending" : undefined}>
      <button type="button" onClick={() => toggleSort(field)}>{SORT_FIELDS[field]} <ArrowDownUp size={12} /></button>
    </th>;
  }

  return (
    <div className="workspace-content rise-in">
      <header className="page-heading">
        <div><div className="page-kicker"><span /> INDIAN EQUITIES</div><h1>Stocks</h1><p>Explore NSE-listed companies, closing prices, and volume.</p></div>
        <MarketSource date={market.date} />
      </header>
      <div className="catalogue-switch"><Link href="/stocks/paper">Open paper catalogue</Link><span>{market.equities.length} NSE equities with published closing prices</span></div>
      <section className="market-card catalogue-card" aria-label="NSE stock catalogue">
        <div className="catalogue-tools">
          <div className="catalogue-search"><Search size={16} /><Input aria-label="Search stocks" placeholder="Search symbol or company" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></div>
          <Select aria-label="Filter by sector" value={sector} onChange={(event) => { setSector(event.target.value); setPage(1); }}>
            <option value="">All sectors</option>{ALL_SECTORS.map((name) => <option key={name}>{name}</option>)}
          </Select>
        </div>
        <div className="market-table-wrap">
          <table className="market-table">
            <thead><tr>{sortHead("symbol")}{sortHead("close")}{sortHead("changePct")}{sortHead("volume", "desktop-cell")}<th scope="col" className="desktop-cell">Session</th></tr></thead>
            <tbody>
              {filtered.slice(first, first + PAGE_SIZE).map((quote) => {
                const company = STOCKS.get(quote.symbol);
                return <tr key={quote.symbol}>
                  <td><Link href={`/stocks/${quote.symbol}`} className="company-cell"><SymbolTile symbol={quote.symbol} /><span><strong>{quote.symbol}</strong><small>{company?.companyName}</small></span></Link></td>
                  <td className="price-cell">{marketPrice(quote.close)}</td>
                  <td><QuoteChange value={quote.changePct} /></td>
                  <td className="desktop-cell">{formatVolume(quote.volume)}</td>
                  <td className="desktop-cell"><time dateTime={quote.date}>{marketDate(quote.date)}</time></td>
                </tr>;
              })}
              {!filtered.length && <tr><td colSpan={5}>No NSE stocks match your search and filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="catalogue-footer">
          <span aria-live="polite">{filtered.length ? `${first + 1}–${Math.min(first + PAGE_SIZE, filtered.length)} of ${filtered.length} stocks` : "0 stocks"}</span>
          <div>
            <button type="button" className="icon-action" disabled={visiblePage <= 1} aria-label="Previous page" onClick={() => setPage(visiblePage - 1)}><ArrowLeft size={14} /></button>
            <span>{visiblePage} / {pageCount}</span>
            <button type="button" className="icon-action" disabled={visiblePage >= pageCount} aria-label="Next page" onClick={() => setPage(visiblePage + 1)}><ArrowRight size={14} /></button>
          </div>
        </div>
      </section>
    </div>
  );
}
