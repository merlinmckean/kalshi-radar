import { NextRequest, NextResponse } from "next/server";

const BASE = process.env.ADJ_API_BASE!;
const KEY  = process.env.ADJ_API_KEY!;

// Allow-listed upstream paths we’ll proxy to
const ALLOW = new Set([
  "/api/markets",
  "/api/search/query",
  "/api/trade/price-history",
  "/api/markets/related", // we’ll rewrite to /api/markets/{id}/related
  "/api/news"              // we’ll rewrite to /api/news/{market}
]);

export async function GET(req: NextRequest) {
  if (!BASE || !KEY) {
    return NextResponse.json({ error: "Missing API env" }, { status: 500 });
  }

  const url = new URL(req.url);
  const endpoint = url.searchParams.get("endpoint"); 
  const marketId = url.searchParams.get("market_id"); 
  const newsFor  = url.searchParams.get("news_for");  

  if (!endpoint || !ALLOW.has(endpoint)) {
    return NextResponse.json({ error: "Endpoint not allowed" }, { status: 400 });
  }

  // Build upstream URL
  let upstream = new URL(BASE + endpoint);

  // Special routes
  if (endpoint === "/api/markets/related") {
    if (!marketId) return NextResponse.json({ error: "market_id required" }, { status: 400 });
    upstream = new URL(`${BASE}/api/markets/${encodeURIComponent(marketId)}/related`);
  } else if (endpoint === "/api/news") {
    if (!newsFor) return NextResponse.json({ error: "news_for required" }, { status: 400 });
    upstream = new URL(`${BASE}/api/news/${encodeURIComponent(newsFor)}`);
  }

  // Pass through query params
  url.searchParams.forEach((v, k) => {
    if (["endpoint", "market_id", "news_for"].includes(k)) return;
    upstream.searchParams.set(k, v);
  });

  const res = await fetch(upstream.toString(), {
    headers: { Authorization: `Bearer ${KEY}` },
    next: { revalidate: 15 }
  });

  if (!res.ok) {
    return NextResponse.json({ error: `Upstream error ${res.status}` }, { status: res.status });
  }

  const data = await res.json();
  return NextResponse.json(data, { status: 200 });
}
