// Next.js (App Router) server route
import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.KALSHI_API_KEY!;
  const base = process.env.KALSHI_BASE_URL ?? "https://api.kalshi.com"; // example
  // TODO: set correct endpoint per Kalshi docs, include auth headers
  const res = await fetch(`${base}/v1/markets`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    // include any required headers per Kalshi docs
    cache: "no-store",
  });
  if (!res.ok) return NextResponse.json({ error: "kalshi fetch failed" }, { status: 500 });
  const data = await res.json();
  return NextResponse.json(data);
}
