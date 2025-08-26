// lib/adjacent.ts
const BASE_URL = "https://api.data.adj.news/api";

type KV = Record<string, string | number>;

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

export async function fetchFromAdjacent(path: string, params: KV = {}, tries = 3) {
  if (!process.env.ADJ_API_KEY) throw new Error("Missing ADJ_API_KEY");
  const url = new URL(`${BASE_URL}${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));

  for (let i = 0; i < tries; i++) {
    console.log("[fetchFromAdjacent] GET", url.toString());
    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${process.env.ADJ_API_KEY}` },
      cache: "no-store",
    });
    const txt = await res.text();

    if (res.ok) {
      try { return JSON.parse(txt); }
      catch { throw new Error(`Adjacent JSON parse failed: ${txt.slice(0, 400)}`); }
    }

    // Retry only for 5xx
    if (res.status >= 500 && i < tries - 1) {
      console.warn("[Adjacent] 5xx, retrying…", res.status, txt.slice(0, 200));
      await sleep(300 * (i + 1));
      continue;
    }
    throw new Error(`Adjacent ${res.status}: ${txt.slice(0, 400)}`);
  }
  throw new Error("Unexpected: retries exhausted");
}

function normalize(s?: string) {
  if (!s) return "";
  return s.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

export async function searchKalshi(q: string, limit = 25) {
  return fetchFromAdjacent("/search/query", { q, platform: "kalshi", limit });
}

function pickExactByTicker(results: any[], ticker: string) {
  const N = normalize(ticker);
  return results?.find((r) => normalize(r?.ticker) === N);
}

function summarize(results: any[], n = 6) {
  return (results || [])
    .slice(0, n)
    .map((r: any) => ({ id: r?.id, ticker: r?.ticker, title: r?.title }));
}

// MAIN: robust resolver
export async function getAdjacentMarketIdFromTicker(ticker: string) {
  // Shortcut: allow direct passing of Adjacent IDs
  if (ticker.startsWith("market_")) return ticker;

  // Strategy A — targeted searches (in order of strictness)
  const queries = [
    ticker,                                  // full
    ticker.replace(/-/g, " "),               // spaces instead of dashes
    ticker.split("-")[0] ?? "",              // prefix token (e.g., KXCPI)
    ticker.split("-").slice(0, 2).join(" "), // first two tokens
  ].filter(Boolean);

  for (const q of queries) {
    const a = await searchKalshi(q, 50);
    const exact = pickExactByTicker(a?.results || [], ticker);
    if (exact?.id) return exact.id as string;
    if (a?.results?.length) {
      console.log("[resolve:A] candidates", summarize(a.results));
    }
  }

  // Strategy B — broad list then exact‑match locally
  // (Some Adjacent deployments return a list for empty q)
  const b = await searchKalshi("", 200);
  const exactB = pickExactByTicker(b?.results || [], ticker);
  if (exactB?.id) return exactB.id as string;

  // Strategy C — partial match fallback (last resort)
  const N = normalize(ticker);
  const fuzzy = (b?.results || []).find((r: any) => normalize(r?.ticker).includes(N));
  if (fuzzy?.id) return fuzzy.id as string;

  // Give actionable debugging output
  throw new Error(
    `No Adjacent market found for ticker "${ticker}".\n` +
    `Tried queries: ${JSON.stringify(queries)}\n` +
    `Sample from search(""): ${JSON.stringify(summarize(b?.results || []))}\n` +
    `Tip: hit /api/adjacent/debug-search?q=<term>&limit=50 to inspect Adjacent’s index.`
  );
}

export async function getAdjacentPriceHistoryByTicker(opts: {
  ticker: string; interval?: string; limit?: number;
  start_time?: string; end_time?: string;
  side?: "buy" | "sell" | "yes" | "no";
}) {
  const { ticker, interval = "15m", limit, start_time, end_time, side } = opts;
  console.log("[resolver] ticker→id:", ticker);
  const market_id = await getAdjacentMarketIdFromTicker(ticker);

  return fetchFromAdjacent("/trade/price-history", {
    market_id,
    interval,
    ...(limit ? { limit } : {}),
    ...(start_time ? { start_time } : {}),
    ...(end_time ? { end_time } : {}),
    ...(side ? { side } : {}),
  });
}


