import { generateDeterministicPriceSeries } from "@/data/priceSeries";
import type { EnrichedHolding, PortfolioSummary } from "@/domain/portfolio";
import type { StockWithQuote } from "@/domain/market";
import type {
  Recommendation,
  RecommendationCategory,
  RecommendationFactor,
  RiskLevel,
  Sector,
} from "@/types/domain";
import { formatSignedPercent } from "@/utils/format";
import { formatInrFromPaise } from "@/utils/money";

export const ADVISOR_DISCLAIMER =
  "Educational demo analysis based on simulated/sample data. Not investment advice. No returns are guaranteed.";

const FACTOR_WEIGHTS = {
  momentum: 0.3,
  relativeVolume: 0.2,
  stability: 0.25,
  sectorStrength: 0.25,
} as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function computeSectorAvgChangeMap(
  stocks: readonly StockWithQuote[],
): Map<Sector, number> {
  const sums = new Map<Sector, { total: number; count: number }>();
  for (const s of stocks) {
    const entry = sums.get(s.sector) ?? { total: 0, count: 0 };
    entry.total += s.changePct;
    entry.count += 1;
    sums.set(s.sector, entry);
  }
  const averages = new Map<Sector, number>();
  for (const [sector, { total, count }] of sums.entries()) {
    averages.set(sector, count > 0 ? total / count : 0);
  }
  return averages;
}

/**
 * Computes an explainable, rule-based educational score (0-100) using only available stock data.
 */
export function analyzeStock(
  stock: StockWithQuote,
  allStocks: readonly StockWithQuote[],
  generatedAt: string,
  sectorAvgMap?: Map<Sector, number>,
): Recommendation {
  const sectorAverages = sectorAvgMap ?? computeSectorAvgChangeMap(allStocks);
  const series = generateDeterministicPriceSeries(stock, "1M");
  const caveats: string[] = [
    "Simulated demo metrics only; does not reflect live exchange fundamentals or news.",
    "Heuristic ranking is not a probability of future profit.",
  ];

  // 1. Trailing 1M price momentum
  const firstClose = series[0]?.closePaise ?? 0;
  const lastClose = series[series.length - 1]?.closePaise ?? stock.simulatedPricePaise;
  const hasMomentum = series.length >= 2 && firstClose > 0;
  const momentumPct = hasMomentum
    ? ((lastClose - firstClose) / firstClose) * 100
    : 0;
  const momentumScore = hasMomentum
    ? Math.round(clamp(50 + momentumPct * 2.5, 5, 95))
    : null;

  // 2. Relative volume vs 30d average
  const hasRelVol =
    stock.averageVolume30d !== null &&
    stock.averageVolume30d > 0 &&
    stock.volume > 0;
  const relVolRatio =
    hasRelVol && stock.averageVolume30d
      ? stock.volume / stock.averageVolume30d
      : null;
  const relVolScore =
    relVolRatio !== null
      ? Math.round(clamp(relVolRatio * 55, 10, 95))
      : null;

  if (!hasRelVol) {
    caveats.push(
      "30-day average volume is missing in mock dataset; relative volume factor was omitted rather than fabricated.",
    );
  }

  // 3. Historical volatility / stability
  const returns: number[] = [];
  for (let i = 1; i < series.length; i += 1) {
    const prev = series[i - 1]?.closePaise ?? 0;
    const curr = series[i]?.closePaise ?? 0;
    if (prev > 0) returns.push((curr - prev) / prev);
  }
  const hasVol = returns.length >= 3;
  let stdDev = 0;
  if (hasVol) {
    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance =
      returns.reduce((acc, r) => acc + (r - mean) ** 2, 0) / returns.length;
    stdDev = Math.sqrt(variance);
  }
  const stabilityScore = hasVol
    ? Math.round(clamp(100 - stdDev * 2500, 10, 95))
    : null;

  let riskLevel: RiskLevel = "HIGH";
  if (hasVol) {
    if (stdDev <= 0.014) riskLevel = "LOW";
    else if (stdDev <= 0.025) riskLevel = "MEDIUM";
    else riskLevel = "HIGH";
  } else {
    caveats.push("Insufficient series history for volatility classification; defaulted to HIGH risk.");
  }

  // 4. Sector relative strength
  const sectorAvg = sectorAverages.get(stock.sector) ?? 0;
  const relSectorDelta = stock.changePct - sectorAvg;
  const sectorScore = Math.round(clamp(55 + relSectorDelta * 12, 10, 95));

  const rawFactors: Array<{
    name: string;
    weight: number;
    score: number | null;
    explanation: string;
  }> = [
    {
      name: "1M Price Momentum",
      weight: FACTOR_WEIGHTS.momentum,
      score: momentumScore,
      explanation: hasMomentum
        ? `Trailing 1M mock series moved ${formatSignedPercent(momentumPct)} (${formatInrFromPaise(firstClose)} to ${formatInrFromPaise(lastClose)}).`
        : "Trailing 1M series unavailable.",
    },
    {
      name: "Relative Volume",
      weight: FACTOR_WEIGHTS.relativeVolume,
      score: relVolScore,
      explanation:
        relVolRatio !== null
          ? `Mock volume is ${relVolRatio.toFixed(2)}x its 30-day average (${stock.volume.toLocaleString("en-IN")}).`
          : "Unavailable: averageVolume30d is not present in the mock record.",
    },
    {
      name: "Volatility Stability",
      weight: FACTOR_WEIGHTS.stability,
      score: stabilityScore,
      explanation: hasVol
        ? `Trailing mock series dispersion is ${(stdDev * 100).toFixed(2)}% (${riskLevel} volatility band).`
        : "Unavailable: insufficient trailing data points.",
    },
    {
      name: "Sector Relative Strength",
      weight: FACTOR_WEIGHTS.sectorStrength,
      score: sectorScore,
      explanation: `Stock daily move (${formatSignedPercent(stock.changePct)}) vs ${stock.sector} average (${formatSignedPercent(sectorAvg)}).`,
    },
  ];

  let availableWeight = 0;
  let weightedSum = 0;
  for (const f of rawFactors) {
    if (f.score !== null) {
      availableWeight += f.weight;
      weightedSum += f.score * f.weight;
    }
  }

  const finalScore =
    availableWeight > 0 ? Math.round(weightedSum / availableWeight) : 0;
  const dataCoveragePct = Math.round(availableWeight * 100);

  const factors: RecommendationFactor[] = rawFactors.map((f) => ({
    name: f.name,
    weight: f.weight,
    normalizedScore: f.score,
    contribution:
      f.score !== null && availableWeight > 0
        ? Math.round((f.score * f.weight) / availableWeight)
        : 0,
    available: f.score !== null,
    explanation: f.explanation,
  }));

  let category: RecommendationCategory = "Watchlist candidate";
  if (finalScore >= 65) category = "Positive outlook";
  else if (finalScore >= 48) category = "Neutral outlook";

  return {
    stockId: stock.id,
    score: finalScore,
    category,
    riskLevel,
    dataCoveragePct,
    factors,
    caveats,
    generatedAt,
  };
}

export function analyzeAllStocks(
  stocks: readonly StockWithQuote[],
  generatedAt: string,
): Map<string, Recommendation> {
  const sectorAvgMap = computeSectorAvgChangeMap(stocks);
  const map = new Map<string, Recommendation>();
  for (const s of stocks) {
    map.set(s.id, analyzeStock(s, stocks, generatedAt, sectorAvgMap));
  }
  return map;
}

export interface SectorObservation {
  sector: Sector;
  stockCount: number;
  avgChangePct: number;
  avgScore: number;
  topSymbol: string;
}

export function getSectorObservations(
  stocks: readonly StockWithQuote[],
  recommendations: ReadonlyMap<string, Recommendation>,
): SectorObservation[] {
  const grouped = new Map<Sector, StockWithQuote[]>();
  for (const s of stocks) {
    const list = grouped.get(s.sector) ?? [];
    list.push(s);
    grouped.set(s.sector, list);
  }

  return Array.from(grouped.entries())
    .map(([sector, list]) => {
      const avgChangePct =
        list.reduce((sum, s) => sum + s.changePct, 0) / list.length;
      const scores = list.map((s) => recommendations.get(s.id)?.score ?? 0);
      const avgScore = Math.round(
        scores.reduce((a, b) => a + b, 0) / list.length,
      );
      const top = [...list].sort(
        (a, b) =>
          (recommendations.get(b.id)?.score ?? 0) -
          (recommendations.get(a.id)?.score ?? 0),
      )[0];

      return {
        sector,
        stockCount: list.length,
        avgChangePct,
        avgScore,
        topSymbol: top?.symbol ?? "-",
      };
    })
    .sort((a, b) => b.avgScore - a.avgScore);
}

export interface AdvisorChatContext {
  stocks: readonly StockWithQuote[];
  recommendations: ReadonlyMap<string, Recommendation>;
  portfolioSummary: PortfolioSummary | null;
  holdings: readonly EnrichedHolding[];
}

const UNAVAILABLE_METRICS = [
  "pe ratio",
  "p/e",
  "eps",
  "roe",
  "debt",
  "dividend",
  "earnings",
  "news",
  "target price",
  "price target",
  "guarantee",
  "live price",
];

/**
 * Produces strictly data-grounded educational responses from ValueSpot's local catalogue and portfolio.
 */
export function answerAdvisorQuestion(
  question: string,
  ctx: AdvisorChatContext,
): { reply: string; referencedStockIds: string[] } {
  const trimmed = question.trim();
  if (!trimmed) {
    return {
      reply:
        "Ask about any stock in the ValueSpot mock catalogue (e.g., TCS, HDFCBANK), compare two symbols, review your simulated portfolio, or ask how the scoring methodology works.",
      referencedStockIds: [],
    };
  }

  const lower = trimmed.toLowerCase();

  // Guard unsupported claims/data
  if (UNAVAILABLE_METRICS.some((term) => lower.includes(term))) {
    return {
      reply:
        "That information is unavailable in ValueSpot's current simulated dataset. ValueSpot only stores mock prices, previous close, volume, 30-day average volume (where available), 52-week range, market cap, and your simulated portfolio—not verified company fundamentals (P/E, EPS, dividends), live market news, target prices, or guaranteed returns. Educational demo only.",
      referencedStockIds: [],
    };
  }

  // Match any stocks mentioned by symbol or company word
  const matchedStocks = ctx.stocks.filter((s) => {
    const symMatch = new RegExp(`\\b${s.symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(
      trimmed,
    );
    const nameToken = s.companyName.split(" ")[0]?.toLowerCase() ?? "";
    const nameMatch =
      nameToken.length >= 4 &&
      new RegExp(`\\b${nameToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(
        lower,
      );
    return symMatch || nameMatch;
  });

  if (matchedStocks.length >= 2) {
    const [a, b] = matchedStocks;
    if (a && b) {
      const recA = ctx.recommendations.get(a.id);
      const recB = ctx.recommendations.get(b.id);
      return {
        reply: [
          `Educational comparison (${a.symbol} vs ${b.symbol} — simulated data):`,
          `• ${a.symbol} (${a.sector}): ${formatInrFromPaise(a.simulatedPricePaise)} (${formatSignedPercent(a.changePct)}), Advisor score ${recA?.score ?? "N/A"}/100 (${recA?.category ?? "N/A"}), Risk ${recA?.riskLevel ?? "N/A"}, Coverage ${recA?.dataCoveragePct ?? 0}%.`,
          `• ${b.symbol} (${b.sector}): ${formatInrFromPaise(b.simulatedPricePaise)} (${formatSignedPercent(b.changePct)}), Advisor score ${recB?.score ?? "N/A"}/100 (${recB?.category ?? "N/A"}), Risk ${recB?.riskLevel ?? "N/A"}, Coverage ${recB?.dataCoveragePct ?? 0}%.`,
          "Note: Scores reflect trailing mock momentum, relative volume, volatility stability, and sector relative strength—not investment advice.",
        ].join("\n"),
        referencedStockIds: [a.id, b.id],
      };
    }
  }

  if (matchedStocks.length === 1) {
    const s = matchedStocks[0];
    if (s) {
      const rec = ctx.recommendations.get(s.id);
      const factorLines = (rec?.factors ?? [])
        .map((f) => `- ${f.name}: ${f.available && f.normalizedScore !== null ? `${f.normalizedScore}/100` : "Unavailable"} (${f.explanation})`)
        .join("\n");
      return {
        reply: [
          `${s.companyName} (${s.symbol} · ${s.exchange} · ${s.sector}) — SIMULATED DATA:`,
          `Quote: ${formatInrFromPaise(s.simulatedPricePaise)} (${formatSignedPercent(s.changePct)}), 52W range ${formatInrFromPaise(s.week52LowPaise)}–${formatInrFromPaise(s.week52HighPaise)}.`,
          `Rule-based score: ${rec?.score ?? "N/A"}/100 (${rec?.category ?? "N/A"}), Risk: ${rec?.riskLevel ?? "N/A"}, Data coverage: ${rec?.dataCoveragePct ?? 0}%.`,
          factorLines,
          "Educational demo analysis only; not financial advice.",
        ].join("\n"),
        referencedStockIds: [s.id],
      };
    }
  }

  if (
    lower.includes("portfolio") ||
    lower.includes("holding") ||
    lower.includes("cash") ||
    lower.includes("p&l") ||
    lower.includes("pnl")
  ) {
    if (!ctx.portfolioSummary) {
      return {
        reply:
          "No active demo portfolio is signed in right now. Create or sign in to a demo account to inspect your ₹1,00,000 virtual wallet and simulated holdings.",
        referencedStockIds: [],
      };
    }
    const p = ctx.portfolioSummary;
    const holdingsSummary =
      ctx.holdings.length === 0
        ? "You currently hold 0 stocks."
        : `Holdings (${ctx.holdings.length}): ${ctx.holdings
            .slice(0, 5)
            .map(
              (h) =>
                `${h.symbol} (${h.quantity} qty, value ${formatInrFromPaise(h.marketValuePaise)})`,
            )
            .join(", ")}.`;

    return {
      reply: [
        "Simulated Portfolio Snapshot:",
        `• Virtual Cash: ${formatInrFromPaise(p.virtualCashPaise)}`,
        `• Holdings Value: ${formatInrFromPaise(p.currentHoldingsValuePaise)} (Invested ${formatInrFromPaise(p.investedPaise)})`,
        `• Unrealized P&L: ${formatInrFromPaise(p.unrealizedPnlPaise)} | Realized P&L: ${formatInrFromPaise(p.realizedPnlPaise)}`,
        `• Total Portfolio Value: ${formatInrFromPaise(p.totalPortfolioValuePaise)} (${formatSignedPercent(p.totalReturnPct)} total return)`,
        holdingsSummary,
      ].join("\n"),
      referencedStockIds: ctx.holdings.map((h) => h.stockId),
    };
  }

  if (
    lower.includes("top") ||
    lower.includes("best") ||
    lower.includes("recommend") ||
    lower.includes("score") ||
    lower.includes("methodology")
  ) {
    const top5 = [...ctx.stocks]
      .sort(
        (a, b) =>
          (ctx.recommendations.get(b.id)?.score ?? 0) -
          (ctx.recommendations.get(a.id)?.score ?? 0),
      )
      .slice(0, 5);

    const listText = top5
      .map((s) => {
        const r = ctx.recommendations.get(s.id);
        return `• ${s.symbol}: ${r?.score ?? 0}/100 (${r?.category ?? ""}, Risk ${r?.riskLevel ?? ""})`;
      })
      .join("\n");

    return {
      reply: [
        "Methodology: ValueSpot scores stocks transparently on 4 simulated factors — 1M Price Momentum (30%), Relative Volume (20%), Volatility Stability (25%), and Sector Relative Strength (25%). Missing inputs lower coverage rather than fabricating values.",
        "Top heuristic rankings in current mock data:",
        listText,
        "Educational demo only; scores are heuristic rankings, not guaranteed return predictions.",
      ].join("\n"),
      referencedStockIds: top5.map((s) => s.id),
    };
  }

  return {
    reply:
      "I can only answer using ValueSpot's local simulated stock catalogue, scoring methodology, and your current demo portfolio. Try asking about a specific symbol (e.g., 'Analyze INFY'), comparing two symbols ('Compare TCS and WIPRO'), or asking 'How is my portfolio doing?'.",
    referencedStockIds: [],
  };
}
