import { notFound } from "next/navigation";
import { StockDetail } from "@/components/market/StockDetail";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { getInitialMarketDetail } from "@/lib/market/server";

export default async function StockDetailPage({ params }: { params: Promise<{ symbol: string }> }) {
  const symbol = (await params).symbol.toUpperCase();
  if (!MOCK_STOCK_CATALOGUE.some((stock) => stock.symbol === symbol)) notFound();
  return <StockDetail key={symbol} symbol={symbol} initial={getInitialMarketDetail(symbol)} />;
}
