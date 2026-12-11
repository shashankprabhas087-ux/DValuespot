"use client";

import { useEffect, useState } from "react";
import type { MarketOverview } from "@/lib/market/types";

export function useMarketOverview(initial: MarketOverview) {
  const [market, setMarket] = useState(initial);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/market", { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<MarketOverview> : null)
      .then((latest) => { if (latest?.date && !controller.signal.aborted) setMarket(latest); })
      .catch(() => { /* The UI displays the date of the available snapshot. */ });
    return () => controller.abort();
  }, []);
  return market;
}
