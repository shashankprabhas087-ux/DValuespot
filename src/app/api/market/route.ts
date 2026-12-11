import { type NextRequest, NextResponse } from "next/server";
import { getCurrentMarketOverview, getMarketDetail } from "@/lib/market/server";

export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get("symbol");
  const headers = { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" };
  if (symbol) {
    const quote = await getMarketDetail(symbol.toUpperCase());
    return NextResponse.json(quote, { status: quote ? 200 : 404, headers });
  }
  return NextResponse.json(await getCurrentMarketOverview(), { headers });
}
