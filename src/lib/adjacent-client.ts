"use client";

export type AdjMarket = {
  market_id: string;
  question: string;
  probability?: number;
  liquidity?: number;
  [key: string]: any; // allow extra fields Adjacent sends
};

export type PricePoint = {
  time: string;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  price?: number;
  volume?: number;
};

/**
 * Proxy base for hitting our Next.js API route
 */
const LOCAL = "/api/adjacent";

/**
 * List Kalshi markets from Adjacent
 */
export async function listKalshiMarkets(
  opts?: Record<string, string | number>
): Promise<AdjMarket[]> {
  const params = new URLSearchParams();
  params.set("endpoint", "/api/markets");
  params.set("platform", "kalshi");
  if (opts) {
    for (const [k, v] of Object.entries(opts)) {
      params.set(k, String(v));
    }
  }

  const res = await fetch(`${LOCAL}?${params}`);
  if (!res.ok) throw new Error("listKalshiMarkets failed");
  const json = await res.json();
  return json?.data ?? [];
}

/**
 * Search markets by keyword(s)
 */
export async function searchMarkets(
  q: string,
  opts?: Record<string, string | number>
): Promise<AdjMarket[]> {
  const params = new URLSearchParams();
  params.set("endpoint", "/api/search/query");
  params.set("q", q);
  params.set("platform", "kalshi");
  if (opts) {
    for (const [k, v] of Object.entries(opts)) {
      params.set(k, String(v));
    }
  }

  const res = await fetch(`${LOCAL}?${params}`);
  if (!res.ok) throw new Error("searchMarkets failed");
  const json = await res.json();
  return json?.data ?? [];
}

/**
 * Get price history for a given market.
 * Supports optional { interval, limit } params.
 */
export async function getPriceHistory(
    marketId: string,
    opts?: { interval?: string; limit?: number }
  ): Promise<PricePoint[]> {
    const params = new URLSearchParams();
    params.set("endpoint", "/api/trade/price-history");
    params.set("market_id", marketId);
    if (opts?.interval) params.set("interval", opts.interval);
    if (opts?.limit) params.set("limit", String(opts.limit));
  
    const res = await fetch(`${LOCAL}?${params}`);
    const text = await res.text(); // grab raw body
    if (!res.ok) {
      console.error("getPriceHistory upstream error:", res.status, text);
      throw new Error(`getPriceHistory failed (${res.status})`);
    }
    try {
      const json = JSON.parse(text);
      return json?.data ?? [];
    } catch {
      console.error("getPriceHistory parse error:", text);
      return [];
    }
  }
  

/**
 * Get markets related to a given market
 */
export async function getRelatedMarkets(
  marketId: string
): Promise<AdjMarket[]> {
  const params = new URLSearchParams();
  params.set("endpoint", "/api/markets/related");
  params.set("market_id", marketId);

  const res = await fetch(`${LOCAL}?${params}`);
  if (!res.ok) throw new Error("getRelatedMarkets failed");
  const json = await res.json();
  return json?.data ?? [];
}

// Try multiple possible identifiers for a market until one returns history.
// This removes the "kalshi_" prefix when present and also tries ticker/slug.
export async function getPriceHistoryFlexible(
    market: AdjMarket,
    opts?: { interval?: string; limit?: number }
  ) {
    const candidates: string[] = [];
  
    const rawId = String(market.market_id ?? "");
    const noPrefix = rawId.startsWith("kalshi_") ? rawId.replace(/^kalshi_/, "") : rawId;
  
    // Ordered guesses (most likely first)
    [
      rawId,             // e.g., "kalshi_KXCPI-25MAR-T0.1"
      noPrefix,          // e.g., "KXCPI-25MAR-T0.1"
      market.ticker,     // often equals the plain id
      market.market_slug // sometimes identical to ticker
    ]
      .filter(Boolean)
      .forEach((x) => { if (!candidates.includes(String(x))) candidates.push(String(x)); });
  
    // Try each candidate; return the first that succeeds
    for (const id of candidates) {
      try {
        const series = await getPriceHistoryById(id, opts);
        if (Array.isArray(series) && series.length > 0) {
          return { idTried: id, series };
        }
      } catch {
        // ignore and try next
      }
    }
    // nothing worked
    return { idTried: candidates[candidates.length - 1] ?? "", series: [] as any[] };
  }
  
  // Low-level: hit the proxy with a specific id
  export async function getPriceHistoryById(
    id: string,
    opts?: { interval?: string; limit?: number }
  ) {
    const params = new URLSearchParams();
    params.set("endpoint", "/api/trade/price-history");
    params.set("market_id", id);
    if (opts?.interval) params.set("interval", opts.interval);
    if (opts?.limit) params.set("limit", String(opts.limit));
  
    const res = await fetch(`${LOCAL}?${params}`);
    const text = await res.text();
    if (!res.ok) {
      // surface info to console but don't explode callers that want to try the next id
      console.error("price-history 400/404 for id:", id, "body:", text);
      throw new Error(`history failed (${res.status})`);
    }
    try {
      const json = JSON.parse(text);
      return json?.data ?? [];
    } catch {
      return [];
    }
  }
  