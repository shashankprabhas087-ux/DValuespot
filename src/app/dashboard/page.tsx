"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, TrendingUp, Wallet, Zap } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MovementIndicator } from "@/components/ui/status-indicator";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { getEffectiveStocks, getTopGainersAndLosers } from "@/domain/market";
import { computeEnrichedHoldings, computePortfolioSummary } from "@/domain/portfolio";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { formatInrFromPaise } from "@/utils/money";
import { formatSignedPercent } from "@/utils/format";

export default function DashboardPage() {
  return (
    <AuthGuard>
      <DashboardContent />
    </AuthGuard>
  );
}

function DashboardContent() {
  const sessionUserId = useValueSpotStore((s) => s.sessionUserId);
  const accounts = useValueSpotStore((s) => s.accounts);
  const holdingsMap = useValueSpotStore((s) => s.holdings);
  const transactionsMap = useValueSpotStore((s) => s.transactions);
  const ordersMap = useValueSpotStore((s) => s.orders);
  const watchlistsMap = useValueSpotStore((s) => s.watchlists);
  const marketTick = useValueSpotStore((s) => s.marketTick);
  const runMockMarketTick = useValueSpotStore((s) => s.runMockMarketTick);
  const [tickFeedback, setTickFeedback] = useState<string | null>(null);

  const account = accounts.find((a) => a.userId === sessionUserId);

  const effectiveStocks = useMemo(
    () => getEffectiveStocks(marketTick, MOCK_STOCK_CATALOGUE),
    [marketTick],
  );
  const stocksById = useMemo(
    () => new Map(effectiveStocks.map((s) => [s.id, s])),
    [effectiveStocks],
  );

  const holdings = useMemo(
    () => computeEnrichedHoldings(account ? holdingsMap[account.id] ?? [] : [], stocksById),
    [account, holdingsMap, stocksById],
  );

  const transactions = useMemo(
    () => (account ? transactionsMap[account.id] ?? [] : []),
    [account, transactionsMap],
  );
  const orders = useMemo(
    () => (account ? ordersMap[account.id] ?? [] : []),
    [account, ordersMap],
  );
  const watchlists = useMemo(
    () => (account ? watchlistsMap[account.id] ?? [] : []),
    [account, watchlistsMap],
  );

  const summary = useMemo(
    () =>
      account
        ? computePortfolioSummary({
            virtualCashPaise: account.virtualCashPaise,
            holdings,
            transactions,
          })
        : null,
    [account, holdings, transactions],
  );

  const { gainers, losers } = useMemo(
    () => getTopGainersAndLosers(effectiveStocks, 3),
    [effectiveStocks],
  );

  const recentOrders = orders.slice(0, 5);
  const watchlistStocks = useMemo(() => {
    const wl = watchlists[0];
    if (!wl) return [];
    return wl.stockIds
      .slice(0, 5)
      .map((id) => effectiveStocks.find((s) => s.id === id))
      .filter(Boolean);
  }, [watchlists, effectiveStocks]);

  const pendingCount = orders.filter((o) => o.status === "PENDING").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Badge variant="demo">DEMO MODE</Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const res = runMockMarketTick();
              setTickFeedback(
                `Mock tick #${res.tickCount} applied (${res.executedCount} limit order${res.executedCount === 1 ? "" : "s"} executed, ${res.rejectedCount} rejected).`,
              );
            }}
          >
            <Zap className="mr-1 h-3.5 w-3.5" /> Run Mock Tick
          </Button>
          {pendingCount > 0 && (
            <Badge variant="info">{pendingCount} pending order{pendingCount > 1 ? "s" : ""}</Badge>
          )}
        </div>
      </div>

      {tickFeedback && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800" role="status">
          {tickFeedback}
        </p>
      )}

      {/* Portfolio cards */}
      {summary && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Portfolio",
              value: formatInrFromPaise(summary.totalPortfolioValuePaise),
              sub: (
                <MovementIndicator
                  value={summary.totalReturnPaise}
                  label={`${formatInrFromPaise(summary.totalReturnPaise)} (${formatSignedPercent(summary.totalReturnPct)})`}
                  className="text-xs"
                />
              ),
              icon: TrendingUp,
            },
            {
              label: "Virtual Cash",
              value: formatInrFromPaise(summary.virtualCashPaise),
              sub: <span className="text-xs text-slate-500">Available to invest</span>,
              icon: Wallet,
            },
            {
              label: "Daily P&L",
              value: formatInrFromPaise(summary.dailyPnlPaise),
              sub: (
                <MovementIndicator value={summary.dailyPnlPaise} label="Simulated day change" className="text-xs" />
              ),
              icon: Activity,
            },
            {
              label: "Realized P&L",
              value: formatInrFromPaise(summary.realizedPnlPaise),
              sub: <span className="text-xs text-slate-500">Cumulative from sells</span>,
              icon: Activity,
            },
          ].map((card) => (
            <Card key={card.label}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{card.label}</p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">{card.value}</p>
                    <div className="mt-0.5">{card.sub}</div>
                  </div>
                  <card.icon className="h-5 w-5 text-slate-300" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Holdings preview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Holdings ({holdings.length})</CardTitle>
            <Link href="/portfolio"><Button size="sm" variant="ghost">View All →</Button></Link>
          </CardHeader>
          <CardContent>
            {holdings.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No holdings yet. Buy your first stock!</p>
            ) : (
              <ul className="space-y-2">
                {holdings.slice(0, 5).map((h) => (
                  <li key={h.stockId} className="flex items-center justify-between text-xs">
                    <div>
                      <Link href={`/stocks/${h.symbol}`} className="font-semibold text-slate-800 hover:text-[var(--vs-accent)]">{h.symbol}</Link>
                      <span className="ml-1 text-slate-400">{h.quantity} qty</span>
                    </div>
                    <MovementIndicator value={h.unrealizedPnlPaise} label={formatInrFromPaise(h.unrealizedPnlPaise)} className="text-xs" />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Watchlist preview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Watchlist</CardTitle>
            <Link href="/watchlist"><Button size="sm" variant="ghost">Manage →</Button></Link>
          </CardHeader>
          <CardContent>
            {watchlistStocks.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">Your watchlist is empty.</p>
            ) : (
              <ul className="space-y-2">
                {watchlistStocks.map((s) => s && (
                  <li key={s.id} className="flex items-center justify-between text-xs">
                    <Link href={`/stocks/${s.symbol}`} className="font-semibold text-slate-800 hover:text-[var(--vs-accent)]">{s.symbol}</Link>
                    <div className="text-right">
                      <span className="font-medium tabular-nums">{formatInrFromPaise(s.simulatedPricePaise)}</span>
                      <MovementIndicator value={s.changePct} label={formatSignedPercent(s.changePct)} className="text-xs ml-2" />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Market Movers */}
        <Card>
          <CardHeader><CardTitle>Market Movers</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="mb-1 text-xs font-semibold text-green-700">Gainers</p>
                <ul className="space-y-1">
                  {gainers.map((s) => (
                    <li key={s.id} className="flex items-center justify-between text-xs">
                      <Link href={`/stocks/${s.symbol}`} className="font-medium hover:text-[var(--vs-accent)]">{s.symbol}</Link>
                      <MovementIndicator value={s.changePct} label={formatSignedPercent(s.changePct)} className="text-xs" />
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold text-red-700">Losers</p>
                <ul className="space-y-1">
                  {losers.map((s) => (
                    <li key={s.id} className="flex items-center justify-between text-xs">
                      <Link href={`/stocks/${s.symbol}`} className="font-medium hover:text-[var(--vs-accent)]">{s.symbol}</Link>
                      <MovementIndicator value={s.changePct} label={formatSignedPercent(s.changePct)} className="text-xs" />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Orders</CardTitle>
            <Link href="/orders"><Button size="sm" variant="ghost">View All →</Button></Link>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No orders yet.</p>
            ) : (
              <ul className="space-y-2">
                {recentOrders.map((o) => {
                  const stock = effectiveStocks.find((s) => s.id === o.stockId);
                  return (
                    <li key={o.id} className="flex items-center justify-between text-xs">
                      <div>
                        <span className={`font-semibold ${o.side === "BUY" ? "text-green-700" : "text-red-700"}`}>{o.side}</span>{" "}
                        <span className="text-slate-700">{stock?.symbol ?? o.stockId}</span>{" "}
                        <span className="text-slate-400">× {o.quantity}</span>
                      </div>
                      <Badge variant={o.status === "EXECUTED" ? "gain" : o.status === "PENDING" ? "info" : o.status === "CANCELLED" ? "neutral" : "loss"}>
                        {o.status}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
