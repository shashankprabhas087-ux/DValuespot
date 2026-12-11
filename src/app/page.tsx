import { MarketOverview } from "@/components/market/MarketOverview";
import { getInitialMarketOverview } from "@/lib/market/server";

export default function HomePage() {
  return <MarketOverview initial={getInitialMarketOverview()} />;
}
