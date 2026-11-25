import Link from "next/link";
import { ArrowRight, BarChart3, LineChart, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16">
      <div className="text-center">
        <Badge variant="demo" className="mb-4">
          SIMULATED DEMO — NO REAL MONEY OR BROKERAGE
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Value<span className="text-[var(--vs-accent)]">Spot</span>
        </h1>
        <p className="mt-3 text-lg text-slate-500">
          Invest Smart. Trade Confidently.
        </p>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-600">
          Explore 100+ mock Indian equities, place simulated trades with
          ₹1,00,000 virtual cash, track your demo portfolio, and learn from
          explainable AI-powered stock analysis — all without risking a single
          rupee.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/signup">
            <Button size="lg">
              Create Demo Account <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </Link>
          <Link href="/stocks">
            <Button variant="outline" size="lg">
              Browse Stocks
            </Button>
          </Link>
        </div>
      </div>

      <div className="mt-20 grid gap-6 sm:grid-cols-3">
        {[
          {
            icon: LineChart,
            title: "Simulated Market",
            desc: "100+ mock Indian equities with deterministic sample charts, sector filters, and educational company overviews.",
          },
          {
            icon: BarChart3,
            title: "Virtual Trading",
            desc: "Place market and limit orders with ₹1,00,000 demo cash. See weighted-average cost, P&L, and transaction history.",
          },
          {
            icon: Shield,
            title: "AI Stock Advisor",
            desc: "Transparent rule-based scoring with factor breakdowns, risk labels, and a data-grounded educational chat.",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
          >
            <f.icon className="h-8 w-8 text-[var(--vs-accent)]" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {f.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              {f.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
