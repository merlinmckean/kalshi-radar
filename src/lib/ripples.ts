import { PricePoint } from "./adjacent-client";

// compute % change over the last N bars, with OHLC or price fallback
export function pctMove(series: PricePoint[], bars: number): number | null {
  if (!series?.length || series.length < bars + 1) return null;
  const last  = series[series.length - 1];
  const prior = series[series.length - 1 - bars];
  const p1 = last.close ?? last.price ?? last.open ?? null;
  const p0 = prior.close ?? prior.price ?? prior.open ?? null;
  if (p0 == null || p1 == null || p0 === 0) return null;
  return (p1 - p0) / p0;
}


// Pearson correlation for two equally spaced series (close/price)
export function corr(a: PricePoint[], b: PricePoint[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n < 10) return null;

  const va: number[] = [];
  const vb: number[] = [];
  for (let i=0;i<n;i++) {
    const pa = a[a.length - n + i].close ?? a[a.length - n + i].price;
    const pb = b[b.length - n + i].close ?? b[b.length - n + i].price;
    if (pa == null || pb == null) continue;
    va.push(pa); vb.push(pb);
  }
  const mA = va.reduce((s,x)=>s+x,0)/va.length;
  const mB = vb.reduce((s,x)=>s+x,0)/vb.length;
  let num = 0, dA = 0, dB = 0;
  for (let i=0;i<va.length;i++) {
    const da = va[i]-mA, db = vb[i]-mB;
    num += da*db; dA += da*da; dB += db*db;
  }
  if (dA === 0 || dB === 0) return null;
  return num / Math.sqrt(dA*dB);
}

/**
 * Given recent moves in A & B and their historical corr, estimate “expected” B move
 * using a naive proportional rule: dB_hat = rho * dA. Return residual = dB_hat - dB.
 */
export function rippleResidual(dA: number, dB: number, rho: number): number | null {
  if (dA == null || dB == null || rho == null) return null;
  return rho * dA - dB;
}

export type RippleSignal = {
  driverId: string;
  targetId: string;
  rho: number;
  dA: number;
  dB: number;
  residual: number; // positive => B “lagging” A (underreacting), negative => overreacting
};
