"use client";

import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { marketDate, marketNumber, type MarketQuote } from "@/lib/market/types";

const axisDate = { day: "numeric", month: "short" } as const;
const subscribeMotion = (notify: () => void) => {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const serverReducedMotion = () => true;

export function MarketChart({ points, name }: { points: MarketQuote["history"]; name: string }) {
  const gradientId = useId().replaceAll(":", "");
  const reduceMotion = useSyncExternalStore(subscribeMotion, prefersReducedMotion, serverReducedMotion);
  if (points.length < 2) return <div className="market-chart-empty">Price history is unavailable for this range.</div>;

  const min = Math.min(...points.map((point) => point.close));
  const max = Math.max(...points.map((point) => point.close));
  const padding = Math.max((max - min) * 0.12, max * 0.001);

  return (
    <div className="market-chart" role="group" aria-label={`${name} closing prices from ${marketDate(points[0]!.date)} to ${marketDate(points.at(-1)!.date)}`}>
      <ResponsiveContainer width="100%" height="100%" minHeight={200}>
        <AreaChart data={points} margin={{ left: -5, right: 16, top: 12, bottom: 5 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#13a878" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#13a878" stopOpacity={0.015} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#e6ebf0" strokeDasharray="4 4" />
          <XAxis dataKey="date" tickFormatter={(value: string) => marketDate(value, axisDate)} tick={{ fontSize: 10, fill: "#536174" }} tickLine={false} axisLine={false} tickMargin={12} minTickGap={32} />
          <YAxis width={57} domain={[min - padding, max + padding]} tickCount={5} tickFormatter={(value: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value)} tick={{ fontSize: 10, fill: "#536174" }} tickLine={false} axisLine={false} tickMargin={7} />
          <Tooltip
            cursor={{ stroke: "#1a956f", strokeDasharray: "4 4" }}
            labelFormatter={(value) => marketDate(String(value))}
            formatter={(value) => [marketNumber.format(Number(value)), "Close"]}
            contentStyle={{ borderRadius: 12, borderColor: "#e2e8ed", boxShadow: "0 6px 20px #13201a15", fontSize: 12 }}
          />
          <Area
            dataKey="close"
            type="linear"
            stroke="#098c65"
            strokeWidth={2.35}
            fill={`url(#${gradientId})`}
            activeDot={{ r: 4, fill: "#098c65", stroke: "white", strokeWidth: 2 }}
            isAnimationActive={!reduceMotion}
            animationDuration={570}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Sparkline({ history, positive }: { history: MarketQuote["history"]; positive: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const width = 156;
    const height = 62;
    context.clearRect(0, 0, width, height);
    const prices = history.slice(-13).map((point) => point.close);
    if (prices.length < 2) return;
    const min = Math.min(...prices);
    const spread = Math.max(...prices) - min || 1;
    const color = positive ? "#0d9970" : "#c54e5d";
    context.beginPath();
    prices.forEach((price, index) => {
      const x = 3 + (index / (prices.length - 1)) * (width - 6);
      const y = 7 + (1 - (price - min) / spread) * (height - 20);
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = color;
    context.lineWidth = 3;
    context.stroke();
    context.lineTo(width - 3, height);
    context.lineTo(3, height);
    context.closePath();
    const fill = context.createLinearGradient(0, 0, 0, height);
    fill.addColorStop(0, `${color}30`);
    fill.addColorStop(1, `${color}00`);
    context.fillStyle = fill;
    context.fill();
  }, [history, positive]);
  return <canvas className="market-sparkline" ref={canvas} width={156} height={62} aria-hidden="true" />;
}
