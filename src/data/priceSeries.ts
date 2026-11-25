import type { PricePoint, Stock, Timeframe } from "@/types/domain";

const TIMEFRAME_CONFIG: Record<
  Timeframe,
  { points: number; stepMs: number; volatility: number }
> = {
  "1D": { points: 24, stepMs: 15 * 60 * 1000, volatility: 0.004 },
  "1W": { points: 28, stepMs: 6 * 60 * 60 * 1000, volatility: 0.01 },
  "1M": { points: 30, stepMs: 24 * 60 * 60 * 1000, volatility: 0.022 },
  "1Y": { points: 26, stepMs: 14 * 24 * 60 * 60 * 1000, volatility: 0.055 },
  "5Y": { points: 30, stepMs: 60 * 24 * 60 * 60 * 1000, volatility: 0.11 },
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPrng(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function formatPointLabel(iso: string, timeframe: Timeframe): string {
  const date = new Date(iso);
  if (timeframe === "1D") {
    return new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }).format(date);
  }
  if (timeframe === "1W" || timeframe === "1M") {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
    }).format(date);
  }
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "2-digit",
  }).format(date);
}

/**
 * Deterministically generates a mock historical price series anchored to the stock's current simulated price.
 */
export function generateDeterministicPriceSeries(
  stock: Stock,
  timeframe: Timeframe,
): PricePoint[] {
  const cfg = TIMEFRAME_CONFIG[timeframe];
  const rand = createPrng(hashSeed(`${stock.id}:${timeframe}`));
  const endMs = new Date(stock.updatedAt).getTime();
  const safeEndMs = Number.isNaN(endMs) ? Date.now() : endMs;

  const rawMultipliers: number[] = [1];
  for (let i = 1; i < cfg.points; i += 1) {
    const prev = rawMultipliers[i - 1] ?? 1;
    const shock = (rand() - 0.485) * cfg.volatility;
    rawMultipliers.push(Math.max(0.45, prev * (1 + shock)));
  }

  const lastMultiplier = rawMultipliers[rawMultipliers.length - 1] ?? 1;
  const startPriceAnchor =
    timeframe === "1D" ? stock.previousClosePaise : stock.simulatedPricePaise;

  return rawMultipliers.map((mult, index) => {
    const isLast = index === cfg.points - 1;
    const isFirst1D = timeframe === "1D" && index === 0;
    let closePaise: number;
    if (isLast) {
      closePaise = stock.simulatedPricePaise;
    } else if (isFirst1D) {
      closePaise = startPriceAnchor;
    } else {
      const scaled = (stock.simulatedPricePaise * mult) / lastMultiplier;
      closePaise = Math.max(100, Math.round(scaled));
    }

    const pointTime = new Date(
      safeEndMs - (cfg.points - 1 - index) * cfg.stepMs,
    ).toISOString();

    return {
      stockId: stock.id,
      timeframe,
      timestamp: pointTime,
      label: formatPointLabel(pointTime, timeframe),
      closePaise,
      volume:
        stock.volume > 0
          ? Math.max(1000, Math.round((stock.volume / cfg.points) * (0.65 + rand() * 0.7)))
          : null,
    };
  });
}
