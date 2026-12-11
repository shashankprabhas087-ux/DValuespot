"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ArrowUpDown } from "lucide-react";
import { MOCK_STOCK_CATALOGUE, ALL_SECTORS } from "@/data/stocks";
import { getEffectiveStocks, filterAndSortStocks, getTopGainersAndLosers, type StockSortField, type SortDirection } from "@/domain/market";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MovementIndicator } from "@/components/ui/status-indicator";
import { formatInrFromPaise } from "@/utils/money";
import { formatSignedPercent, formatVolume, formatDemoTimestamp } from "@/utils/format";
import type { Exchange, Sector } from "@/types/domain";

export default function StocksPage() {
  const marketTick = useValueSpotStore((s) => s.marketTick);
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState<Sector | "ALL">("ALL");
  const [exchange, setExchange] = useState<Exchange | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<StockSortField>("name");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");

  const effectiveStocks = useMemo(
    () => getEffectiveStocks(marketTick, MOCK_STOCK_CATALOGUE),
    [marketTick],
  );

  const filtered = useMemo(
    () => filterAndSortStocks(effectiveStocks, { search, sector, exchange, sortBy, sortDir }),
    [effectiveStocks, search, sector, exchange, sortBy, sortDir],
  );

  const { gainers, losers } = useMemo(
    () => getTopGainersAndLosers(effectiveStocks, 5),
    [effectiveStocks],
  );

  function toggleSort(field: StockSortField) {
    if (sortBy === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "name" ? "asc" : "desc");
    }
  }

  const timestamp = effectiveStocks[0]?.updatedAt ?? "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <Link className="market-link mb-3" href="/stocks">← NSE stock catalogue</Link>
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Mock Stock Catalogue</h1>
          <p className="text-xs text-slate-500">
            {effectiveStocks.length} simulated Indian equities •{" "}
            <Badge variant="demo" className="ml-1">SIMULATED DATA</Badge>{" "}
            {timestamp && <span>as of {formatDemoTimestamp(timestamp)}</span>}
          </p>
        </div>
      </div>

      {/* Top Gainers / Losers */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="py-3"><CardTitle className="text-sm">Top Gainers</CardTitle></CardHeader>
          <CardContent className="px-4 py-2">
            {gainers.length === 0 ? <p className="text-xs text-slate-400">No gainers today</p> : (
              <ul className="space-y-1">
                {gainers.map((s) => (
                  <li key={s.id} className="flex items-center justify-between text-xs">
                    <Link href={`/stocks/${s.symbol}`} className="font-medium text-slate-800 hover:text-[var(--vs-accent)]">{s.symbol}</Link>
                    <MovementIndicator value={s.changePct} label={formatSignedPercent(s.changePct)} className="text-xs" />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="py-3"><CardTitle className="text-sm">Top Losers</CardTitle></CardHeader>
          <CardContent className="px-4 py-2">
            {losers.length === 0 ? <p className="text-xs text-slate-400">No losers today</p> : (
              <ul className="space-y-1">
                {losers.map((s) => (
                  <li key={s.id} className="flex items-center justify-between text-xs">
                    <Link href={`/stocks/${s.symbol}`} className="font-medium text-slate-800 hover:text-[var(--vs-accent)]">{s.symbol}</Link>
                    <MovementIndicator value={s.changePct} label={formatSignedPercent(s.changePct)} className="text-xs" />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            aria-label="Search stocks"
            placeholder="Search by symbol, company, or sector…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select aria-label="Filter by sector" value={sector} onChange={(e) => setSector(e.target.value as Sector | "ALL")} className="sm:w-48">
          <option value="ALL">All Sectors</option>
          {ALL_SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select aria-label="Filter by exchange" value={exchange} onChange={(e) => setExchange(e.target.value as Exchange | "ALL")} className="sm:w-28">
          <option value="ALL">All</option>
          <option value="NSE">NSE</option>
          <option value="BSE">BSE</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-16 text-center">
          <p className="text-sm font-medium text-slate-500">No stocks match your filters.</p>
        </div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <tr>
                <TableHead aria-sort={sortBy === "name" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                  <button type="button" onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 font-medium hover:text-slate-900">
                    Company <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>Exchange</TableHead>
                <TableHead className="text-right" aria-sort={sortBy === "price" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                  <button type="button" onClick={() => toggleSort("price")} className="inline-flex items-center gap-1 justify-end font-medium hover:text-slate-900">
                    Price <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-right" aria-sort={sortBy === "changePct" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                  <button type="button" onClick={() => toggleSort("changePct")} className="inline-flex items-center gap-1 justify-end font-medium hover:text-slate-900">
                    Change <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="hidden text-right sm:table-cell" aria-sort={sortBy === "volume" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                  <button type="button" onClick={() => toggleSort("volume")} className="inline-flex items-center gap-1 justify-end font-medium hover:text-slate-900">
                    Volume <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="hidden text-right md:table-cell">Sector</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {filtered.map((stock) => (
                <TableRow key={stock.id}>
                  <TableCell>
                    <Link href={`/stocks/${stock.symbol}`} className="hover:text-[var(--vs-accent)]">
                      <span className="font-semibold text-slate-900">{stock.symbol}</span>
                      <span className="ml-1.5 text-xs text-slate-500">{stock.companyName}</span>
                    </Link>
                  </TableCell>
                  <TableCell><Badge variant="neutral">{stock.exchange}</Badge></TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatInrFromPaise(stock.simulatedPricePaise)}</TableCell>
                  <TableCell className="text-right">
                    <MovementIndicator value={stock.changePct} label={formatSignedPercent(stock.changePct)} className="text-xs justify-end" />
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums text-xs text-slate-500 sm:table-cell">{formatVolume(stock.volume)}</TableCell>
                  <TableCell className="hidden text-right text-xs text-slate-500 md:table-cell">{stock.sector}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
