"use client";

import { useEffect, useState } from "react";
import { listKalshiMarkets, type AdjMarket } from "@/lib/adjacent-client";
import RippleScanner from "@/components/RippleScanner";

export default function Home() {
  // Adjacent API markets
  const [adjMarkets, setAdjMarkets] = useState<AdjMarket[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Signals (still mock for now)
  const [signals] = useState([
    {
      time: "12:03",
      text: "CPI surprise → Fed hike lagging by ~8pp vs history",
    },
    {
      time: "11:50",
      text: "Jobs +250k → Recession odds underpriced (β=0.4)",
    },
  ]);

  useEffect(() => {
    (async () => {
      try {
        const all = await listKalshiMarkets({
          platform: "kalshi",
          limit: "10",
          sort: "updated_at:desc",
        });
        setAdjMarkets(all);
      } catch (e: any) {
        setError(e?.message ?? "Failed to load markets");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Kalshi Ripple Radar</h1>
        <span className="text-sm text-gray-500">Last update: 12:05</span>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-4">
        {["#Markets", "Mean ΔP", "#Signals", "PnL"].map((k) => (
          <div
            key={k}
            className="bg-white shadow rounded-xl p-4 flex items-center justify-center font-semibold"
          >
            {k}
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="grid grid-cols-2 gap-6">
        {/* Adjacency Graph placeholder */}
        <div className="bg-white shadow rounded-xl p-4 h-64 flex items-center justify-center text-gray-400">
          [Adjacency Graph]
        </div>

        {/* Movers table — derived from Adjacent API */}
        <div className="bg-white shadow rounded-xl p-4">
          <h2 className="font-bold mb-2">Top Movers (latest)</h2>
          {loading && <div className="text-sm text-gray-500">loading…</div>}
          {error && <div className="text-red-600 text-sm">{error}</div>}

          {!loading && !error && (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th>Market</th>
                  <th>Prob</th>
                  <th>Liquidity</th>
                </tr>
              </thead>
              <tbody>
                {adjMarkets.map((m) => (
                  <tr key={m.market_id} className="border-b last:border-none">
                    <td>{m.question}</td>
                    <td>
                      {typeof m.probability === "number"
                        ? `${(
                            m.probability > 1
                              ? m.probability
                              : m.probability * 100
                          ).toFixed(1)}%`
                        : "-"}
                    </td>
                    <td>{m.liquidity ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Adjacent Markets block */}
      <div className="bg-white shadow rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold">Markets (Adjacent API)</h2>
          <span className="text-xs text-gray-500">
            {loading
              ? "loading…"
              : error
              ? "error"
              : `${adjMarkets.length} shown`}
          </span>
        </div>

        {error && <div className="text-red-600 text-sm">{error}</div>}

        {!error && !loading && (
          <ul className="text-sm space-y-1">
            {adjMarkets.map((m) => (
              <li key={m.market_id} className="flex gap-2">
                <span className="font-medium">{m.question}</span>
                {typeof m.probability === "number" && (
                  <span className="text-gray-600">
                    {(m.probability * 100).toFixed(1)}%
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Signals feed */}
      <div className="bg-white shadow rounded-xl p-4">
        <h2 className="font-bold mb-2">Signals</h2>
        <ul className="space-y-2">
          {signals.map((s, i) => (
            <li key={i}>
              <span className="font-mono text-gray-500">{s.time}</span> —{" "}
              {s.text}
            </li>
          ))}
        </ul>
      </div>

      {/* Ripple Scanner */}
      <div className="bg-white shadow rounded-xl p-4">
        <RippleScanner />
      </div>
    </main>
  );
}
