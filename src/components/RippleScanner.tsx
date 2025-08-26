// components/RippleScanner.tsx
"use client";

import { useEffect, useState } from "react";

export default function RippleScanner({
  ticker = "KXCPICOREYOY-25MAR-T3.0", // ✅ default fallback
  interval = "15m",
  limit = 48,
}: {
  ticker?: string;
  interval?: string;
  limit?: number;
}) {
  const [data, setData] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticker) return;
    (async () => {
      try {
        const qs = new URLSearchParams({
          ticker,
          interval,
          limit: String(limit),
        });
        const res = await fetch(`/api/adjacent/price-history?${qs}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error ?? `HTTP ${res.status}`);
        setData(json);
      } catch (e: any) {
        setError(e?.message ?? "Failed to fetch");
      }
    })();
  }, [ticker, interval, limit]);

  if (!ticker) return <div className="text-gray-500 text-sm">No ticker provided</div>;
  if (error) return <div className="text-red-600 text-sm">{error}</div>;
  if (!data) return <div className="text-gray-500 text-sm">Loading…</div>;

  return (
    <div>
      <h2 className="font-semibold">Ripple Scanner ({ticker})</h2>
      <pre className="text-xs whitespace-pre-wrap">{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
}
