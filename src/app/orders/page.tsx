"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { getEffectiveStocks } from "@/domain/market";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { formatInrFromPaise } from "@/utils/money";
import { formatDemoTimestamp } from "@/utils/format";
import { ListOrdered, XCircle } from "lucide-react";
import type { OrderStatus } from "@/types/domain";

export default function OrdersPage() {
  return <AuthGuard><OrdersContent /></AuthGuard>;
}

function OrdersContent() {
  const sessionUserId = useValueSpotStore((s) => s.sessionUserId);
  const accounts = useValueSpotStore((s) => s.accounts);
  const ordersMap = useValueSpotStore((s) => s.orders);
  const transactionsMap = useValueSpotStore((s) => s.transactions);
  const marketTick = useValueSpotStore((s) => s.marketTick);
  const cancelOrder = useValueSpotStore((s) => s.cancelOrder);

  const [statusFilter, setStatusFilter] = useState<OrderStatus | "ALL">("ALL");
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const account = accounts.find((a) => a.userId === sessionUserId);
  const orders = useMemo(
    () => (account ? ordersMap[account.id] ?? [] : []),
    [account, ordersMap],
  );
  const transactions = account ? transactionsMap[account.id] ?? [] : [];
  const effectiveStocks = useMemo(() => getEffectiveStocks(marketTick, MOCK_STOCK_CATALOGUE), [marketTick]);
  const stocksById = useMemo(() => new Map(effectiveStocks.map((s) => [s.id, s])), [effectiveStocks]);

  const filteredOrders = useMemo(
    () => statusFilter === "ALL" ? orders : orders.filter((o) => o.status === statusFilter),
    [orders, statusFilter],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-slate-900">Orders & Transactions</h1>
        <div className="flex items-center gap-2">
          <Badge variant="demo">SIMULATED</Badge>
          <Select aria-label="Filter orders by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as OrderStatus | "ALL")} className="w-36">
            <option value="ALL">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="EXECUTED">Executed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REJECTED">Rejected</option>
          </Select>
        </div>
      </div>

      {actionMsg && (
        <p className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700" role="status">
          {actionMsg}
        </p>
      )}

      {filteredOrders.length === 0 ? (
        <EmptyState icon={<ListOrdered className="h-6 w-6" />} title="No orders" description="Place a simulated order from any stock detail page." />
      ) : (
        <Card className="mb-8">
          <CardHeader><CardTitle>Orders ({filteredOrders.length})</CardTitle></CardHeader>
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Stock</TableHead>
                <TableHead>Side</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Date</TableHead>
                <TableHead></TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((o) => {
                const stock = stocksById.get(o.stockId);
                return (
                  <TableRow key={o.id}>
                    <TableCell>
                      {stock?.symbol ? (
                        <Link href={`/stocks/${stock.symbol}`} className="font-semibold hover:text-[var(--vs-accent)]">
                          {stock.symbol}
                        </Link>
                      ) : (
                        <span className="font-semibold">{o.stockId}</span>
                      )}
                    </TableCell>
                    <TableCell><Badge variant={o.side === "BUY" ? "gain" : "loss"}>{o.side}</Badge></TableCell>
                    <TableCell className="text-xs text-slate-500">{o.orderType}</TableCell>
                    <TableCell className="text-right tabular-nums">{o.quantity}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">
                      {o.executedPricePaise ? formatInrFromPaise(o.executedPricePaise) : o.limitPricePaise ? `Limit ${formatInrFromPaise(o.limitPricePaise)}` : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={o.status === "EXECUTED" ? "gain" : o.status === "PENDING" ? "info" : o.status === "CANCELLED" ? "neutral" : "loss"}>
                        {o.status}
                      </Badge>
                      {o.rejectionReason && <p className="mt-0.5 text-[10px] text-red-500">{o.rejectionReason}</p>}
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-500">{formatDemoTimestamp(o.executedAt ?? o.createdAt)}</TableCell>
                    <TableCell>
                      {o.status === "PENDING" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Cancel pending ${stock?.symbol ?? o.stockId} order`}
                          onClick={() => {
                            const res = cancelOrder(o.id);
                            setActionMsg(res.ok ? `Cancelled pending order for ${stock?.symbol ?? o.stockId}.` : res.error.message);
                          }}
                        >
                          <XCircle className="mr-1 h-4 w-4 text-red-500" />
                          <span className="text-xs text-red-600">Cancel</span>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Transaction ledger */}
      {transactions.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Transaction Ledger ({transactions.length})</CardTitle></CardHeader>
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Stock</TableHead>
                <TableHead>Side</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Gross</TableHead>
                <TableHead className="text-right">Realized P&L</TableHead>
                <TableHead className="text-right">Date</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {transactions.map((tx) => {
                const stock = stocksById.get(tx.stockId);
                return (
                  <TableRow key={tx.id}>
                    <TableCell className="font-semibold">{stock?.symbol ?? tx.stockId}</TableCell>
                    <TableCell><Badge variant={tx.side === "BUY" ? "gain" : "loss"}>{tx.side}</Badge></TableCell>
                    <TableCell className="text-right tabular-nums">{tx.quantity}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">{formatInrFromPaise(tx.pricePaise)}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">{formatInrFromPaise(tx.grossAmountPaise)}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">
                      {tx.realizedPnlPaise !== null ? formatInrFromPaise(tx.realizedPnlPaise) : "—"}
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-500">{formatDemoTimestamp(tx.createdAt)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
