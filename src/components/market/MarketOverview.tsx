"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity, ArrowDownRight, ArrowLeftRight, ArrowRight, ArrowUpRight, ChevronRight, Clock3, FlaskConical, Layers3, Plus, Star,
} from "lucide-react";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { INDICES, marketDate, marketNumber, type IndexId, type MarketOverview as Overview, type MarketQuote } from "@/lib/market/types";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { MarketChart, Sparkline } from "./MarketChart";
import { MarketSource, QuoteChange, SymbolTile, marketPrice } from "./MarketPrimitives";
import { useMarketOverview } from "./useMarketOverview";

const STOCKS = new Map(MOCK_STOCK_CATALOGUE.map((stock) => [stock.symbol, stock]));
const SYMBOLS = new Map(MOCK_STOCK_CATALOGUE.map((stock) => [stock.id, stock.symbol]));
const DEFAULT_TRACKED = ["RELIANCE", "TCS", "HDFCBANK", "INFY"];
const RANGES = [{ label: "1W", days: 7 }, { label: "1M", days: 30 }, { label: "3M", days: 90 }] as const;
const MOVER_TABS = ["Gainers", "Losers", "Most active"] as const;
type MoverTab = (typeof MOVER_TABS)[number];

function MarketLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link className="market-link" href={href}>{children}<ArrowRight size={15} aria-hidden="true" /></Link>;
}

function Watchlist({ bySymbol }: { bySymbol: Map<string, MarketQuote> }) {
  const session = useValueSpotStore((state) => state.sessionUserId);
  const accounts = useValueSpotStore((state) => state.accounts);
  const watchlists = useValueSpotStore((state) => state.watchlists);
  const account = accounts.find((item) => item.userId === session);
  const list = account ? watchlists[account.id]?.[0] : undefined;
  const symbols = account ? (list?.stockIds.flatMap((id) => SYMBOLS.get(id) ?? []) ?? []).slice(0, 4) : DEFAULT_TRACKED;

  return (
    <section className="market-card watch-card" aria-labelledby="watch-title">
      <header className="market-card-heading">
        <div className="section-label"><span className="section-icon violet"><Star size={17} /></span><h2 id="watch-title">Watchlist</h2></div>
        <Link href={account ? "/watchlist" : "/stocks"} className="icon-action" aria-label={account ? "Manage watchlists" : "Browse stocks for your watchlist"}><Plus size={17} /></Link>
      </header>
      <div className="watch-rows">
        {symbols.map((symbol) => {
          const quote = bySymbol.get(symbol);
          return (
            <Link key={symbol} href={`/stocks/${symbol}`} className="watch-row">
              <SymbolTile symbol={symbol} />
              <span className="watch-symbol"><strong>{symbol}</strong><small>{STOCKS.get(symbol)?.companyName}</small></span>
              <span className="watch-quote">
                <strong>{quote ? marketPrice(quote.close) : "—"}</strong>
                {quote && <QuoteChange value={quote.changePct} />}
              </span>
            </Link>
          );
        })}
        {symbols.length === 0 && <p className="watch-empty">Add a stock from its detail page to track it here.</p>}
      </div>
      <MarketLink href={account ? "/watchlist" : "/stocks"}>{account ? "View watchlists" : "Explore stocks"}</MarketLink>
    </section>
  );
}

function Movers({ equities }: { equities: MarketQuote[] }) {
  const [tab, setTab] = useState<MoverTab>("Gainers");
  const filtered = useMemo(() => {
    if (tab === "Most active") return [...equities].sort((a, b) => b.volume - a.volume).slice(0, 5);
    const gainers = tab === "Gainers";
    return equities.filter(({ changePct }) => gainers ? changePct > 0 : changePct < 0)
      .sort((a, b) => gainers ? b.changePct - a.changePct : a.changePct - b.changePct)
      .slice(0, 5);
  }, [equities, tab]);
  return (
    <section className="market-card movers-card" aria-labelledby="movers-title">
      <header className="market-card-heading">
        <div className="section-label"><span className="section-icon mint"><ArrowLeftRight size={17} /></span><h2 id="movers-title">Market movers</h2></div>
        <MarketLink href="/stocks">All stocks</MarketLink>
      </header>
      <div className="mover-tabs" role="group" aria-label="Market movers">
        {MOVER_TABS.map((label) => <button key={label} type="button" aria-pressed={tab === label} onClick={() => setTab(label)}>{label}</button>)}
      </div>
      <div className="market-table-wrap">
        <table className="market-table">
          <thead><tr><th>Company</th><th>Price</th><th>Change</th><th className="desktop-cell">{tab === "Most active" ? "Volume" : "Trend"}</th></tr></thead>
          <tbody>
            {filtered.map((quote) => (
              <tr key={quote.symbol}>
                <td><Link href={`/stocks/${quote.symbol}`} className="company-cell"><SymbolTile symbol={quote.symbol} /><span><strong>{quote.symbol}</strong><small>{STOCKS.get(quote.symbol)?.companyName}</small></span></Link></td>
                <td className="price-cell">{marketPrice(quote.close)}</td>
                <td><QuoteChange value={quote.changePct} /></td>
                <td className="desktop-cell">{tab === "Most active" ? quote.volume.toLocaleString("en-IN") : <Sparkline history={quote.history} positive={quote.change >= 0} />}</td>
              </tr>
            ))}
            {!filtered.length && <tr><td colSpan={4}>No stocks in this category for the latest session.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MarketBreadth({ equities }: { equities: MarketQuote[] }) {
  const advancing = equities.filter(({ change }) => change > 0).length;
  const declining = equities.filter(({ change }) => change < 0).length;
  const unchanged = equities.length - advancing - declining;
  const counts = [
    { label: "Advancing", value: advancing, icon: ArrowUpRight, tone: "positive" },
    { label: "Declining", value: declining, icon: ArrowDownRight, tone: "negative" },
    { label: "Unchanged", value: unchanged, icon: Activity, tone: "flat" },
  ] as const;
  return (
    <section className="market-card breadth-card" aria-labelledby="breadth-title">
      <header className="market-card-heading">
        <div className="section-label"><span className="section-icon blue"><Activity size={17} /></span><h2 id="breadth-title">Market breadth</h2></div>
      </header>
      <p>Across {equities.length} tracked NSE equities</p>
      <div className="breadth-bar" aria-hidden="true">{counts.map(({ label, value, tone }) => value > 0 && <span className={tone} key={label} style={{ flex: value }} />)}</div>
      <dl>{counts.map(({ label, value, icon: Icon, tone }) => <div key={label}><dt><Icon size={15} className={tone} />{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>
  );
}

export function MarketOverview({ initial }: { initial: Overview }) {
  const market = useMarketOverview(initial);
  const [selected, setSelected] = useState<IndexId>("NIFTY");
  const [range, setRange] = useState<(typeof RANGES)[number]>(RANGES[1]);
  const session = useValueSpotStore((state) => state.sessionUserId);
  const quote = market.indices.find((item) => item.symbol === selected);
  const definition = INDICES.find((index) => index.id === selected)!;
  const bySymbol = useMemo(() => new Map(market.equities.map((item) => [item.symbol, item])), [market.equities]);
  const todaysEquities = useMemo(() => market.equities.filter((item) => item.date === market.date), [market]);
  const cutoff = quote ? new Date(Date.parse(quote.date) - range.days * 86_400_000).toISOString().slice(0, 10) : "";
  const history = quote?.history.filter((point) => point.date >= cutoff) ?? [];

  return (
    <div className="workspace-content market-overview">
      <header className="page-heading rise-in">
        <div>
          <div className="page-kicker"><span /> INDIAN MARKETS</div>
          <h1>Market overview</h1>
          <p>Follow the market and build confidence with paper trading.</p>
        </div>
        <MarketSource date={market.date} />
      </header>

      <section className="indices-grid rise-in" aria-label="Market indices">
        {INDICES.map((index) => {
          const item = market.indices.find((entry) => entry.symbol === index.id);
          return (
            <button type="button" key={index.id} aria-pressed={selected === index.id} onClick={() => setSelected(index.id)} className="market-card index-card">
              <span className="index-name"><SymbolTile symbol={index.id} index /><span>{index.name}</span></span>
              <span className="index-price">{item ? marketNumber.format(item.close) : "—"}</span>
              {item && <><QuoteChange value={item.changePct} pill /><Sparkline history={item.history} positive={item.change >= 0} /></>}
            </button>
          );
        })}
      </section>

      <div className="overview-grid rise-in">
        <section className="market-card index-chart-card" aria-labelledby="index-chart-title">
          <header className="market-card-heading chart-heading">
            <div className="section-label"><span className="section-icon mint"><Activity size={17} /></span><h2 id="index-chart-title">Index performance</h2></div>
            <div className="range-options" role="group" aria-label="Index chart range">
              {RANGES.map((option) => <button key={option.label} type="button" aria-pressed={range === option} onClick={() => setRange(option)}>{option.label}</button>)}
            </div>
          </header>
          <div className="index-summary">
            <span>{definition.name}<span className="index-summary-dot" />{definition.label}</span>
            <div><strong>{quote ? marketNumber.format(quote.close) : "—"}</strong>{quote && <QuoteChange value={quote.changePct} pill />}</div>
          </div>
          <MarketChart key={`${selected}-${range.label}`} points={history} name={definition.name} />
          <div className="chart-note"><span><i /> Closing price</span>{quote && <span><Clock3 size={13} /> {marketDate(quote.date)} close</span>}</div>
        </section>
        <div className="market-rail">
          <Watchlist bySymbol={bySymbol} />
          <section className="practice-card" aria-labelledby="practice-title">
            <div className="practice-title"><FlaskConical size={15} /><span>Paper trading</span></div>
            <h2 id="practice-title">Practise with ₹1,00,000</h2>
            <Link href={session ? "/dashboard" : "/signup"}>{session ? "Open simulator" : "Start practising"} <ChevronRight size={16} /></Link>
          </section>
        </div>
      </div>

      <div className="overview-grid market-bottom rise-in">
        <Movers equities={todaysEquities} />
        <div className="market-rail">
          <MarketBreadth equities={todaysEquities} />
          <Link href="/advisor" className="market-card advisor-shortcut"><span className="section-icon violet"><Layers3 size={17} /></span><span><strong>AI Advisor</strong><small>Compare stocks using paper-market data</small></span><ArrowUpRight size={16} /></Link>
        </div>
      </div>
    </div>
  );
}
