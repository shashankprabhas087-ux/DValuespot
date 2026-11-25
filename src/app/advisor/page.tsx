"use client";

import { useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { MessageSquare, Send } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MovementIndicator } from "@/components/ui/status-indicator";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { getEffectiveStocks } from "@/domain/market";
import { computeEnrichedHoldings, computePortfolioSummary } from "@/domain/portfolio";
import { analyzeAllStocks, getSectorObservations, answerAdvisorQuestion, ADVISOR_DISCLAIMER, type AdvisorChatContext } from "@/domain/advisor";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { formatSignedPercent } from "@/utils/format";
import type { AdvisorChatMessage } from "@/types/domain";

export default function AdvisorPage() {
  return <AuthGuard><AdvisorContent /></AuthGuard>;
}

function AdvisorContent() {
  const sessionUserId = useValueSpotStore((s) => s.sessionUserId);
  const accounts = useValueSpotStore((s) => s.accounts);
  const holdingsMap = useValueSpotStore((s) => s.holdings);
  const transactionsMap = useValueSpotStore((s) => s.transactions);
  const marketTick = useValueSpotStore((s) => s.marketTick);

  const [chatMessages, setChatMessages] = useState<AdvisorChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");

  const account = accounts.find((a) => a.userId === sessionUserId);
  const effectiveStocks = useMemo(() => getEffectiveStocks(marketTick, MOCK_STOCK_CATALOGUE), [marketTick]);
  const stocksById = useMemo(() => new Map(effectiveStocks.map((s) => [s.id, s])), [effectiveStocks]);
  const recommendations = useMemo(() => analyzeAllStocks(effectiveStocks, new Date().toISOString()), [effectiveStocks]);
  const sectorObs = useMemo(() => getSectorObservations(effectiveStocks, recommendations), [effectiveStocks, recommendations]);

  const holdings = useMemo(
    () => computeEnrichedHoldings(account ? holdingsMap[account.id] ?? [] : [], stocksById),
    [account, holdingsMap, stocksById],
  );
  const transactions = useMemo(
    () => (account ? transactionsMap[account.id] ?? [] : []),
    [account, transactionsMap],
  );
  const portfolioSummary = useMemo(
    () => account ? computePortfolioSummary({ virtualCashPaise: account.virtualCashPaise, holdings, transactions }) : null,
    [account, holdings, transactions],
  );

  const chatCtx: AdvisorChatContext = useMemo(() => ({
    stocks: effectiveStocks,
    recommendations,
    portfolioSummary,
    holdings,
  }), [effectiveStocks, recommendations, portfolioSummary, holdings]);

  const topStocks = useMemo(
    () => [...effectiveStocks].sort((a, b) => (recommendations.get(b.id)?.score ?? 0) - (recommendations.get(a.id)?.score ?? 0)).slice(0, 10),
    [effectiveStocks, recommendations],
  );

  const handleSendChat = useCallback(() => {
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    const userMsg: AdvisorChatMessage = { id: `msg-${Date.now()}-u`, role: "user", content: trimmed, referencedStockIds: [], createdAt: new Date().toISOString() };
    const { reply, referencedStockIds } = answerAdvisorQuestion(trimmed, chatCtx);
    const assistantMsg: AdvisorChatMessage = { id: `msg-${Date.now()}-a`, role: "assistant", content: reply, referencedStockIds, createdAt: new Date().toISOString() };
    setChatMessages((prev) => [...prev, userMsg, assistantMsg]);
    setChatInput("");
  }, [chatInput, chatCtx]);

  const handleCompare = useCallback(() => {
    const q = `Compare ${compareA.trim()} and ${compareB.trim()}`;
    const { reply, referencedStockIds } = answerAdvisorQuestion(q, chatCtx);
    const userMsg: AdvisorChatMessage = { id: `msg-${Date.now()}-u`, role: "user", content: q, referencedStockIds: [], createdAt: new Date().toISOString() };
    const assistantMsg: AdvisorChatMessage = { id: `msg-${Date.now()}-a`, role: "assistant", content: reply, referencedStockIds, createdAt: new Date().toISOString() };
    setChatMessages((prev) => [...prev, userMsg, assistantMsg]);
  }, [compareA, compareB, chatCtx]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">AI Stock Advisor</h1>
        <Badge variant="demo">EDUCATIONAL DEMO</Badge>
      </div>
      <p className="mb-6 rounded-lg bg-amber-50 px-4 py-2 text-xs text-amber-700 border border-amber-200">{ADVISOR_DISCLAIMER}</p>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Top recommendations */}
          <Card>
            <CardHeader><CardTitle>Top Heuristic Rankings</CardTitle></CardHeader>
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>Stock</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead className="text-right">Coverage</TableHead>
                  <TableHead className="text-right">Day Change</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {topStocks.map((s) => {
                  const r = recommendations.get(s.id);
                  return (
                    <TableRow key={s.id}>
                      <TableCell>
                        <Link href={`/stocks/${s.symbol}`} className="font-semibold hover:text-[var(--vs-accent)]">{s.symbol}</Link>
                        <span className="ml-1 text-xs text-slate-400">{s.sector}</span>
                      </TableCell>
                      <TableCell className="text-right font-bold tabular-nums">{r?.score ?? 0}</TableCell>
                      <TableCell><Badge variant={r?.score && r.score >= 65 ? "gain" : r?.score && r.score >= 48 ? "neutral" : "loss"}>{r?.category ?? ""}</Badge></TableCell>
                      <TableCell><Badge variant={r?.riskLevel === "LOW" ? "gain" : r?.riskLevel === "MEDIUM" ? "warning" : "loss"}>{r?.riskLevel ?? ""}</Badge></TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{r?.dataCoveragePct ?? 0}%</TableCell>
                      <TableCell className="text-right"><MovementIndicator value={s.changePct} label={formatSignedPercent(s.changePct)} className="text-xs justify-end" /></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          {/* Sector observations */}
          <Card>
            <CardHeader><CardTitle>Sector Observations</CardTitle></CardHeader>
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>Sector</TableHead>
                  <TableHead className="text-right">Stocks</TableHead>
                  <TableHead className="text-right">Avg Score</TableHead>
                  <TableHead className="text-right">Avg Day Chg</TableHead>
                  <TableHead>Top Symbol</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {sectorObs.map((o) => (
                  <TableRow key={o.sector}>
                    <TableCell className="font-medium">{o.sector}</TableCell>
                    <TableCell className="text-right tabular-nums">{o.stockCount}</TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">{o.avgScore}</TableCell>
                    <TableCell className="text-right"><MovementIndicator value={o.avgChangePct} label={formatSignedPercent(o.avgChangePct)} className="text-xs justify-end" /></TableCell>
                    <TableCell><Link href={`/stocks/${o.topSymbol}`} className="text-[var(--vs-accent)] hover:underline">{o.topSymbol}</Link></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {/* Compare */}
          <Card>
            <CardHeader><CardTitle>Compare Two Stocks</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input aria-label="First stock symbol" placeholder="Symbol A (e.g. TCS)" value={compareA} onChange={(e) => setCompareA(e.target.value)} />
                <Input aria-label="Second stock symbol" placeholder="Symbol B (e.g. INFY)" value={compareB} onChange={(e) => setCompareB(e.target.value)} />
                <Button onClick={handleCompare} disabled={!compareA.trim() || !compareB.trim()}>Compare</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Chat */}
        <Card className="flex flex-col" style={{ maxHeight: "80vh" }}>
          <CardHeader className="shrink-0">
            <CardTitle className="flex items-center gap-2"><MessageSquare className="h-4 w-4" /> Advisor Chat</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col overflow-hidden p-4">
            <div className="flex-1 space-y-3 overflow-y-auto pr-1 mb-3">
              {chatMessages.length === 0 && (
                <p className="text-xs text-slate-400 py-6 text-center">Ask about any stock, your portfolio, or how the scoring works.</p>
              )}
              {chatMessages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "ml-auto max-w-[80%] bg-emerald-50 text-emerald-900"
                      : "mr-auto max-w-[90%] bg-slate-100 text-slate-800"
                  }`}
                >
                  <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
                </div>
              ))}
            </div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {[
                "Compare TCS and INFY",
                "How is my portfolio?",
                "How does scoring work?",
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setChatInput(prompt)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 hover:bg-slate-100"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form
              className="flex gap-2 shrink-0"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat();
              }}
            >
              <Input
                aria-label="Ask the AI stock advisor"
                placeholder="Ask about a stock, your portfolio…"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" size="icon" aria-label="Send message" disabled={!chatInput.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
