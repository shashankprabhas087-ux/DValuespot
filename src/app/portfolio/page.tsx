"use client";

import { useMemo } from "react";
import Link from "next/link";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MovementIndicator } from "@/components/ui/status-indicator";
import { EmptyState } from "@/components/ui/empty-state";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { getEffectiveStocks } from "@/domain/market";
import { computeEnrichedHoldings, computePortfolioSummary, computeSectorAllocation } from "@/domain/portfolio";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { formatInrFromPaise } from "@/utils/money";
import { formatSignedPercent } from "@/utils/format";
import { BriefcaseBusiness } from "lucide-react";

const SECTOR_COLORS = ["#00b386", "#0ea5e9", "#6366f1", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#a3a3a3", "#78716c"];

export default function PortfolioPage() {
  return <AuthGuard><PortfolioContent /></AuthGuard>;
}

function PortfolioContent() {
  const sessionUserId = useValueSpotStore((s) => s.sessionUserId);
  const accounts = useValueSpotStore((s) => s.accounts);
  const holdingsMap = useValueSpotStore((s) => s.holdings);
  const transactionsMap = useValueSpotStore((s) => s.transactions);
  const marketTick = useValueSpotStore((s) => s.marketTick);

  const account = accounts.find((a) => a.userId === sessionUserId);
  const effectiveStocks = useMemo(() => getEffectiveStocks(marketTick, MOCK_STOCK_CATALOGUE), [marketTick]);
  const stocksById = useMemo(() => new Map(effectiveStocks.map((s) => [s.id, s])), [effectiveStocks]);
  const holdings = useMemo(() => computeEnrichedHoldings(account ? holdingsMap[account.id] ?? [] : [], stocksById), [account, holdingsMap, stocksById]);
  const transactions = useMemo(
    () => (account ? transactionsMap[account.id] ?? [] : []),
    [account, transactionsMap],
  );
  const summary = useMemo(
    () => account ? computePortfolioSummary({ virtualCashPaise: account.virtualCashPaise, holdings, transactions }) : null,
    [account, holdings, transactions],
  );
  const sectorAllocation = useMemo(() => computeSectorAllocation(holdings), [holdings]);
  const pieData = sectorAllocation.map((s, i) => ({ name: s.sector, value: s.weightPct, fill: SECTOR_COLORS[i % SECTOR_COLORS.length] }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-4 text-xl font-bold text-slate-900">Portfolio</h1>
      <Badge variant="demo" className="mb-4">SIMULATED DATA</Badge>

      {summary && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Invested", formatInrFromPaise(summary.investedPaise)],
            ["Current Value", formatInrFromPaise(summary.currentHoldingsValuePaise)],
            ["Unrealized P&L", formatInrFromPaise(summary.unrealizedPnlPaise)],
            ["Realized P&L", formatInrFromPaise(summary.realizedPnlPaise)],
            ["Total Return", `${formatInrFromPaise(summary.totalReturnPaise)} (${formatSignedPercent(summary.totalReturnPct)})`],
          ].map(([label, value]) => (
            <Card key={label}><CardContent className="p-4">
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 text-sm font-bold tabular-nums">{value}</p>
            </CardContent></Card>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {holdings.length === 0 ? (
            <EmptyState icon={<BriefcaseBusiness className="h-6 w-6" />} title="No holdings" description="Place a simulated buy order to start building your demo portfolio." />
          ) : (
            <Card>
              <CardHeader><CardTitle>Holdings ({holdings.length})</CardTitle></CardHeader>
              <Table>
                <TableHeader>
                  <tr>
                    <TableHead>Stock</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Avg Cost</TableHead>
                    <TableHead className="text-right">CMP</TableHead>
                    <TableHead className="text-right">P&L</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {holdings.map((h) => (
                    <TableRow key={h.stockId}>
                      <TableCell>
                        <Link href={`/stocks/${h.symbol}`} className="font-semibold hover:text-[var(--vs-accent)]">{h.symbol}</Link>
                        <span className="ml-1 text-xs text-slate-400">{h.sector}</span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{h.quantity}</TableCell>
                      <TableCell className="text-right tabular-nums text-xs">{formatInrFromPaise(h.averageCostPaise)}</TableCell>
                      <TableCell className="text-right tabular-nums text-xs">{formatInrFromPaise(h.currentPricePaise)}</TableCell>
                      <TableCell className="text-right">
                        <MovementIndicator value={h.unrealizedPnlPaise} label={`${formatInrFromPaise(h.unrealizedPnlPaise)} (${formatSignedPercent(h.unrealizedPnlPct)})`} className="text-xs justify-end" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </div>

        {sectorAllocation.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Sector Allocation</CardTitle></CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={35}>
                      {pieData.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                    </Pie>
                    <Tooltip formatter={(v) => `${Number(v ?? 0).toFixed(1)}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1">
                {sectorAllocation.map((s, i) => (
                  <li key={s.sector} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: SECTOR_COLORS[i % SECTOR_COLORS.length] }} />
                      {s.sector}
                    </span>
                    <span className="tabular-nums font-medium">{s.weightPct.toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
