"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import { ArrowLeft, Star, StarOff, Clock } from "lucide-react";
import Link from "next/link";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { generateDeterministicPriceSeries } from "@/data/priceSeries";
import { findStockBySymbol, getEffectiveStocks } from "@/domain/market";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/input";
import { formatInrFromPaise } from "@/utils/money";
import { formatVolume, formatMarketCapCrores, formatDemoTimestamp } from "@/utils/format";
import { analyzeStock as analyzeStockAdvisor } from "@/domain/advisor";
import type { Timeframe, OrderSide, OrderType } from "@/types/domain";
import type { MarketQuote } from "@/lib/market/types";
import { StockMarketPanel } from "./StockMarketPanel";
import { QuoteChange, SymbolTile, marketPrice } from "./MarketPrimitives";

const TIMEFRAMES: Timeframe[] = ["1D", "1W", "1M", "1Y", "5Y"];

export function StockDetail({ symbol, initial }: { symbol: string; initial: MarketQuote | null }) {
  const [marketQuote, setMarketQuote] = useState(initial);
  const [showPaper, setShowPaper] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/market?symbol=${encodeURIComponent(symbol)}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<MarketQuote> : null)
      .then((quote) => { if (quote && !controller.signal.aborted) setMarketQuote(quote); })
      .catch(() => { /* The published snapshot remains available. */ });
    return () => controller.abort();
  }, [symbol]);
  const marketTick = useValueSpotStore((s) => s.marketTick);
  const sessionUserId = useValueSpotStore((s) => s.sessionUserId);
  const hydrated = useValueSpotStore((s) => s.hydrated);
  const submitOrder = useValueSpotStore((s) => s.submitOrder);
  const accounts = useValueSpotStore((s) => s.accounts);
  const watchlists = useValueSpotStore((s) => s.watchlists);
  const toggleStockInWatchlist = useValueSpotStore((s) => s.toggleStockInWatchlist);

  const [timeframe, setTimeframe] = useState<Timeframe>("1M");
  const [side, setSide] = useState<OrderSide>("BUY");
  const [orderType, setOrderType] = useState<OrderType>("MARKET");
  const [quantity, setQuantity] = useState("");
  const [limitPrice, setLimitPrice] = useState("");
  const [selectedWatchlistId, setSelectedWatchlistId] = useState<string>("");
  const [orderMsg, setOrderMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const stock = useMemo(
    () => findStockBySymbol(symbol, marketTick, MOCK_STOCK_CATALOGUE),
    [symbol, marketTick],
  );

  const allStocks = useMemo(
    () => getEffectiveStocks(marketTick, MOCK_STOCK_CATALOGUE),
    [marketTick],
  );

  const series = useMemo(
    () => (stock ? generateDeterministicPriceSeries(stock, timeframe) : []),
    [stock, timeframe],
  );

  const recommendation = useMemo(
    () => (stock ? analyzeStockAdvisor(stock, allStocks, new Date().toISOString()) : null),
    [stock, allStocks],
  );

  const account = accounts.find((a) => a.userId === sessionUserId);
  const accountWatchlists = useMemo(
    () => (account ? watchlists[account.id] ?? [] : []),
    [account, watchlists],
  );
  const activeWatchlist =
    accountWatchlists.find((w) => w.id === selectedWatchlistId) ?? accountWatchlists[0];
  const isInWatchlist = activeWatchlist && stock ? activeWatchlist.stockIds.includes(stock.id) : false;

  const handleToggleWatchlist = useCallback(() => {
    if (activeWatchlist && stock) {
      toggleStockInWatchlist(activeWatchlist.id, stock.id);
    }
  }, [activeWatchlist, stock, toggleStockInWatchlist]);

  if (!stock) return null;

  function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOrderMsg(null);
    const trimmedQty = quantity.trim();
    if (!/^\d+$/.test(trimmedQty)) {
      setOrderMsg({
        type: "error",
        text: "Quantity must be a positive whole number (at least 1 share).",
      });
      return;
    }
    const qty = Number.parseInt(trimmedQty, 10);
    const lpFloat = Number.parseFloat(limitPrice);
    const lp =
      orderType === "LIMIT"
        ? Number.isFinite(lpFloat)
          ? Math.round(lpFloat * 100)
          : -1
        : null;
    const res = submitOrder({
      stockId: stock!.id,
      side,
      orderType,
      quantity: qty,
      limitPricePaise: lp,
      clientRequestId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    });
    if (res.ok) {
      setOrderMsg({
        type: "success",
        text: `${side} ${orderType} order for ${qty} ${stock!.symbol} ${res.value.status === "EXECUTED" ? "executed" : "placed"} successfully.`,
      });
      setQuantity("");
      setLimitPrice("");
    } else {
      setOrderMsg({ type: "error", text: res.error.message });
    }
  }

  const validWholeQty = /^\d+$/.test(quantity.trim()) ? Number.parseInt(quantity.trim(), 10) : 0;
  const parsedLimitPaise =
    orderType === "LIMIT" && Number.isFinite(Number.parseFloat(limitPrice))
      ? Math.round(Number.parseFloat(limitPrice) * 100)
      : 0;
  const estimatedOrderPaise =
    validWholeQty > 0
      ? validWholeQty * (orderType === "MARKET" ? stock.simulatedPricePaise : parsedLimitPaise)
      : 0;

  const chartData = series.map((p) => ({
    label: p.label,
    price: p.closePaise / 100,
  }));

  return (
    <div className="workspace-content stock-detail rise-in">
      <Link href="/stocks" className="market-link mb-4 !flex w-fit">
        <ArrowLeft className="h-4 w-4" /> Back to stocks
      </Link>
      <header className="page-heading">
        <div className="flex items-center gap-3">
          <SymbolTile symbol={stock.symbol} />
          <div><h1>{stock.symbol}</h1><p>{stock.companyName} · {stock.sector}</p></div>
        </div>
        {marketQuote ? <div className="text-left sm:text-right">
          <p className="!text-2xl !font-extrabold text-slate-900 tabular-nums">{marketPrice(marketQuote.close)}</p>
          <QuoteChange value={marketQuote.changePct} pill />
        </div> : <p>NSE quote unavailable. Paper trading is available.</p>}
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Chart + Metrics */}
        <div className="lg:col-span-2 space-y-4">
          {marketQuote && (
            <>
              <div className="range-options w-fit" role="group" aria-label="Chart data source">
                <button type="button" aria-pressed={!showPaper} onClick={() => setShowPaper(false)}>NSE prices</button>
                <button type="button" aria-pressed={showPaper} onClick={() => setShowPaper(true)}>Simulation</button>
              </div>
              {!showPaper && <StockMarketPanel quote={marketQuote} />}
            </>
          )}
          {(showPaper || !marketQuote) && <Card>
            <CardContent className="p-4">
              <div className="mb-3 flex items-center gap-1" role="group" aria-label="Chart timeframe">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    aria-pressed={timeframe === tf}
                    onClick={() => setTimeframe(tf)}
                    className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                      timeframe === tf
                        ? "bg-emerald-50 text-emerald-700"
                        : "text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={60} tickFormatter={(v: number) => `₹${v.toFixed(0)}`} />
                    <Tooltip formatter={(v) => [`₹${Number(v ?? 0).toFixed(2)}`, "Price"]} />
                    <Line type="monotone" dataKey="price" stroke="var(--vs-accent)" dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-right text-[10px] text-slate-400 flex items-center justify-end gap-1">
                <Clock className="h-3 w-3" /> Simulated data as of {formatDemoTimestamp(stock.updatedAt)}
              </p>
            </CardContent>
          </Card>}

          {/* Key Metrics */}
          <Card>
            <CardHeader><CardTitle>Simulation metrics</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-3">
                {[
                  ["Previous Close", formatInrFromPaise(stock.previousClosePaise)],
                  ["Volume", formatVolume(stock.volume)],
                  ["Avg Vol (30d)", stock.averageVolume30d ? formatVolume(stock.averageVolume30d) : "N/A"],
                  ["52W High", formatInrFromPaise(stock.week52HighPaise)],
                  ["52W Low", formatInrFromPaise(stock.week52LowPaise)],
                  ["Market Cap", formatMarketCapCrores(stock.marketCapPaise)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="font-medium text-slate-800 tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          {/* Company Overview */}
          <Card>
            <CardHeader><CardTitle>Company Overview</CardTitle></CardHeader>
            <CardContent><p className="text-xs text-slate-600 leading-relaxed">{stock.overview}</p></CardContent>
          </Card>

          {/* Advisor Snapshot */}
          {recommendation && (
            <Card>
              <CardHeader><CardTitle>AI Advisor Snapshot</CardTitle>
              <p className="text-xs text-slate-500">Based on simulated market data</p></CardHeader>
              <CardContent>
                <div className="mb-2 flex items-center gap-3">
                  <span className="text-lg font-bold">{recommendation.score}/100</span>
                  <Badge variant={recommendation.score >= 65 ? "gain" : recommendation.score >= 48 ? "neutral" : "loss"}>
                    {recommendation.category}
                  </Badge>
                  <Badge variant={recommendation.riskLevel === "LOW" ? "gain" : recommendation.riskLevel === "MEDIUM" ? "warning" : "loss"}>
                    Risk: {recommendation.riskLevel}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mb-2">Data coverage: {recommendation.dataCoveragePct}%</p>
                <ul className="space-y-1 text-xs text-slate-600">
                  {recommendation.factors.map((f) => (
                    <li key={f.name}>
                      <strong>{f.name}:</strong> {f.available && f.normalizedScore !== null ? `${f.normalizedScore}/100` : "Unavailable"} — {f.explanation}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[10px] text-amber-700">
                  Educational demo analysis only. Not investment advice. No returns guaranteed.
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Order Panel + Watchlist */}
        <div className="space-y-4">
          {hydrated && sessionUserId && activeWatchlist && (
            <div className="space-y-2">
              {accountWatchlists.length > 1 && (
                <Select
                  aria-label="Select watchlist"
                  value={activeWatchlist.id}
                  onChange={(e) => setSelectedWatchlistId(e.target.value)}
                >
                  {accountWatchlists.map((wl) => (
                    <option key={wl.id} value={wl.id}>{wl.name}</option>
                  ))}
                </Select>
              )}
              <Button
                variant={isInWatchlist ? "secondary" : "outline"}
                className="w-full"
                onClick={handleToggleWatchlist}
              >
                {isInWatchlist ? <StarOff className="h-4 w-4" /> : <Star className="h-4 w-4" />}
                {isInWatchlist ? `Remove from ${activeWatchlist.name}` : `Add to ${activeWatchlist.name}`}
              </Button>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Place Simulated Order</CardTitle>
              <p className="text-xs text-slate-600">Paper execution price <strong>{formatInrFromPaise(stock.simulatedPricePaise)}</strong></p>
            </CardHeader>
            <CardContent>
              {!hydrated || !sessionUserId ? (
                <div className="text-center py-4">
                  <p className="text-xs text-slate-500 mb-3">Sign in to place simulated orders.</p>
                  <Link href="/login"><Button size="sm">Sign In</Button></Link>
                </div>
              ) : (
                <form onSubmit={handleOrderSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2" role="group" aria-label="Order side">
                    <button
                      type="button"
                      aria-pressed={side === "BUY"}
                      onClick={() => setSide("BUY")}
                      className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                        side === "BUY"
                          ? "bg-green-600 text-white"
                          : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      BUY
                    </button>
                    <button
                      type="button"
                      aria-pressed={side === "SELL"}
                      onClick={() => setSide("SELL")}
                      className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                        side === "SELL"
                          ? "bg-red-600 text-white"
                          : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      SELL
                    </button>
                  </div>
                  <div>
                    <label htmlFor="orderType" className="mb-1 block text-xs font-medium text-slate-700">Order Type</label>
                    <Select id="orderType" value={orderType} onChange={(e) => setOrderType(e.target.value as OrderType)}>
                      <option value="MARKET">Market Order</option>
                      <option value="LIMIT">Limit Order</option>
                    </Select>
                  </div>
                  <div>
                    <label htmlFor="qty" className="mb-1 block text-xs font-medium text-slate-700">Quantity</label>
                    <Input id="qty" type="number" min={1} step={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} required placeholder="Shares" />
                  </div>
                  {orderType === "LIMIT" && (
                    <div>
                      <label htmlFor="lp" className="mb-1 block text-xs font-medium text-slate-700">Limit Price (₹)</label>
                      <Input id="lp" type="number" min={0.01} step={0.01} value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} required placeholder="₹" />
                    </div>
                  )}
                  {estimatedOrderPaise > 0 && (
                    <p className="text-xs text-slate-500">
                      Estimated: {formatInrFromPaise(estimatedOrderPaise)} (₹0 demo fees)
                    </p>
                  )}
                  {account && (
                    <p className="text-xs text-slate-400">
                      Virtual cash: {formatInrFromPaise(account.virtualCashPaise)}
                    </p>
                  )}
                  {orderMsg && (
                    <p className={`rounded-lg px-3 py-2 text-xs ${orderMsg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`} role="alert">
                      {orderMsg.text}
                    </p>
                  )}
                  <Button type="submit" className={`w-full ${side === "SELL" ? "bg-red-600 hover:bg-red-700" : ""}`}>
                    {side === "BUY" ? "Confirm Buy" : "Confirm Sell"} (Demo)
                  </Button>
                  <p className="text-center text-[10px] text-slate-400">
                    Simulated order • No real money involved
                  </p>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
