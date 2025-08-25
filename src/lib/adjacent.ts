export type AdjMarket = {
    id: string;
    platform: string;     // "kalshi", "polymarket", etc.
    title: string;
    probability?: number; // 0..1 if provided
    volume?: number;
    tags?: string[];
    last_updated?: string;
  };
  
  const BASE = process.env.NEXT_PUBLIC_ADJ_API ?? "https://api.adj.news";
  
  export async function listKalshiMarkets(): Promise<AdjMarket[]> {
    const url = `${BASE}/markets?platform=kalshi`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Adjacent /markets failed: ${res.status}`);
    const data = (await res.json()) as AdjMarket[];
    return data;
  }
  