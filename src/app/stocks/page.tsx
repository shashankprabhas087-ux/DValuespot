import { StockCatalogue } from "@/components/market/StockCatalogue";
import { getInitialMarketOverview } from "@/lib/market/server";

export default function StocksPage() {
  return <StockCatalogue initial={getInitialMarketOverview()} />;
}
