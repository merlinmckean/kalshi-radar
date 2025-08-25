"use client";

import { useEffect, useState } from "react";
import {
  searchMarkets,
  getPriceHistoryFlexible,
  type AdjMarket,
} from "@/lib/adjacent-client";
import { pctMove, corr, rippleResidual, type RippleSignal } from "@/lib/ripples";

async function findFirstWithHistory(query: string) {
  // pull a few candidates and return the first that has real bars
  const candidates: AdjMarket[] = await searchMarkets(query, { limit: 6 });
  for (const m of candidates) {
    const { idTried, series } = await getPriceHistoryFlexible(m, {
      interval: "15m",
      limit: 48, // ~12h at 15m bars
    });
    if (series.length > 0) {
      return { market: m, idUsed: idTried, series };
    }
  }
  return null;
}

export default function RippleScanner() {
  const [signals, setSignals] = useState<RippleSignal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        // Auto-discover a CPI-like market and a Fed-rate-like market
        const driver = await findFirstWithHistory("cpi");        // A
        const target = await findFirstWithHistory("fed rate");   // B

        if (!driver || !target) {
          setError("Could not find CPI or Fed markets with history");
          return;
        }

        const dA = pctMove(driver.series, 8);
        const dB = pctMove(target.series, 8);
        const rho = corr(driver.series, target.series);

        if (dA == null || dB == null || rho == null) {
          setError("Insufficient bars to compute signal");
          return;
        }

        const resid = rippleResidual(dA, dB, rho);
        if (resid == null) {
          setError("Residual undefined");
          return;
        }

        // One-row demo signal
        setSignals([
          {
            driverId: driver.market.question ?? driver.market.market_id,
            targetId: target.market.question ?? target.market.market_id,
            rho,
            dA,
            dB,
            residual: resid,
          },
        ]);
      } catch (e: any) {
        console.error("RippleScanner error", e);
        setError(e?.message ?? "Unknown error");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div>
      <h2 className="font-bold mb-2">Ripple Radar: potential laggards</h2>

      {loading && <div className="text-sm text-gray-500">loading…</div>}
      {error && <div className="text-sm text-red-600">{error}</div>}

      {signals.length > 0 && !error && (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th>Driver (A)</th>
              <th>Target (B)</th>
              <th>ρ</th>
              <th>ΔA</th>
              <th>ΔB</th>
              <th>Residual</th>
            </tr>
          </thead>
          <tbody>
            {signals.map((s, i) => (
              <tr key={i} className="border-b last:border-none">
                <td>{s.driverId}</td>
                <td>{s.targetId}</td>
                <td>{s.rho.toFixed(2)}</td>
                <td>{(s.dA * 100).toFixed(1)}%</td>
                <td>{(s.dB * 100).toFixed(1)}%</td>
                <td className={s.residual > 0 ? "text-green-600" : "text-red-600"}>
                  {(s.residual * 100).toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
