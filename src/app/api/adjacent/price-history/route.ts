// app/api/adjacent/price-history/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getAdjacentPriceHistoryByTicker } from "@/lib/adjacent";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const ticker = url.searchParams.get("ticker");
    if (!ticker) {
      return NextResponse.json({ error: "Missing 'ticker' query param" }, { status: 400 });
    }

    const interval = url.searchParams.get("interval") ?? undefined;
    const limit = url.searchParams.get("limit") ? Number(url.searchParams.get("limit")) : undefined;
    const start_time = url.searchParams.get("start_time") ?? undefined;
    const end_time = url.searchParams.get("end_time") ?? undefined;
    const side = (url.searchParams.get("side") as "buy" | "sell" | "yes" | "no") ?? undefined;
    const platform = url.searchParams.get("platform") ?? "kalshi";

    // helpful trace for any 400s from Adjacent
    console.log("[price-history] params", {
      ticker, platform, interval, limit, start_time, end_time, side,
    });

    // explicit logs requested
    console.log("ADJ key present?", !!process.env.ADJ_API_KEY);
    console.log("ticker param", ticker);

    const data = await getAdjacentPriceHistoryByTicker({
      ticker,
      interval,
      limit,
      start_time,
      end_time,
      side,
    });

    return NextResponse.json(data, { status: 200 });
  } catch (e: any) {
    console.error("[price-history] raw error", e);
    return NextResponse.json({ error: e?.message ?? "Unknown", stack: e?.stack }, { status: 500 });
  }
}
