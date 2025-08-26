import { NextRequest, NextResponse } from "next/server";
import { fetchFromAdjacent } from "@/lib/adjacent"; // 👈 named import (no default)

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get("q") ?? "";
    const limit = Number(url.searchParams.get("limit") ?? "25");

    const data = await fetchFromAdjacent("/search/query", {
      q,
      platform: "kalshi",
      limit,
    });

    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
