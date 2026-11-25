"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Edit2, Plus, Star, Trash2 } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { MovementIndicator } from "@/components/ui/status-indicator";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { getEffectiveStocks, type StockWithQuote } from "@/domain/market";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { formatInrFromPaise } from "@/utils/money";
import { formatSignedPercent } from "@/utils/format";

export default function WatchlistPage() {
  return <AuthGuard><WatchlistContent /></AuthGuard>;
}

function WatchlistContent() {
  const sessionUserId = useValueSpotStore((s) => s.sessionUserId);
  const accounts = useValueSpotStore((s) => s.accounts);
  const watchlistsMap = useValueSpotStore((s) => s.watchlists);
  const marketTick = useValueSpotStore((s) => s.marketTick);
  const createWatchlist = useValueSpotStore((s) => s.createWatchlist);
  const renameWatchlist = useValueSpotStore((s) => s.renameWatchlist);
  const deleteWatchlist = useValueSpotStore((s) => s.deleteWatchlist);
  const toggleStockInWatchlist = useValueSpotStore((s) => s.toggleStockInWatchlist);

  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameName, setRenameName] = useState("");
  const [error, setError] = useState("");

  const account = accounts.find((a) => a.userId === sessionUserId);
  const watchlists = account ? watchlistsMap[account.id] ?? [] : [];
  const effectiveStocks = useMemo(() => getEffectiveStocks(marketTick, MOCK_STOCK_CATALOGUE), [marketTick]);
  const stocksById = useMemo(() => new Map(effectiveStocks.map((s) => [s.id, s])), [effectiveStocks]);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = createWatchlist(createName);
    if (res.ok) { setCreateOpen(false); setCreateName(""); }
    else setError(res.error.message);
  }

  function handleRename(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!renameId) return;
    const res = renameWatchlist(renameId, renameName);
    if (res.ok) { setRenameId(null); setRenameName(""); }
    else setError(res.error.message);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Watchlists</h1>
        <Button size="sm" onClick={() => { setCreateOpen(true); setError(""); }}>
          <Plus className="mr-1 h-3.5 w-3.5" /> New Watchlist
        </Button>
      </div>

      {watchlists.length === 0 ? (
        <EmptyState icon={<Star className="h-6 w-6" />} title="No watchlists" description="Create a watchlist to track stocks." />
      ) : (
        <div className="space-y-6">
          {watchlists.map((wl) => {
            const stocks = wl.stockIds.map((id) => stocksById.get(id)).filter(Boolean) as StockWithQuote[];
            return (
              <Card key={wl.id}>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    {wl.name}
                    <Badge variant="neutral">{stocks.length}</Badge>
                  </CardTitle>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Rename watchlist ${wl.name}`}
                      onClick={() => { setRenameId(wl.id); setRenameName(wl.name); setError(""); }}
                    >
                      <Edit2 className="h-4 w-4 text-slate-400" />
                    </Button>
                    {watchlists.length > 1 && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete watchlist ${wl.name}`}
                        onClick={() => deleteWatchlist(wl.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {stocks.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">No stocks in this watchlist. Add from any stock detail page.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {stocks.map((s) => (
                        <li key={s.id} className="flex items-center justify-between py-2">
                          <Link href={`/stocks/${s.symbol}`} className="font-semibold text-sm text-slate-800 hover:text-[var(--vs-accent)]">
                            {s.symbol} <span className="text-xs font-normal text-slate-400">{s.companyName}</span>
                          </Link>
                          <div className="flex items-center gap-3">
                            <span className="tabular-nums text-sm font-medium">{formatInrFromPaise(s.simulatedPricePaise)}</span>
                            <MovementIndicator value={s.changePct} label={formatSignedPercent(s.changePct)} className="text-xs" />
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label={`Remove ${s.symbol} from ${wl.name}`}
                              onClick={() => toggleStockInWatchlist(wl.id, s.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-slate-400" />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="New Watchlist">
        <form onSubmit={handleCreate} className="space-y-3">
          <Input value={createName} onChange={(e) => setCreateName(e.target.value)} placeholder="Watchlist name" required maxLength={40} />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <Button type="submit" className="w-full">Create</Button>
        </form>
      </Dialog>

      <Dialog open={renameId !== null} onClose={() => setRenameId(null)} title="Rename Watchlist">
        <form onSubmit={handleRename} className="space-y-3">
          <Input value={renameName} onChange={(e) => setRenameName(e.target.value)} placeholder="New name" required maxLength={40} />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <Button type="submit" className="w-full">Save</Button>
        </form>
      </Dialog>
    </div>
  );
}
