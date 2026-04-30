"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Insight = {
  id: string;
  generatedAt: string;
  conversationCount: number;
  summary: string;
  payload: {
    summary: string;
    topThemes: Array<{ theme: string; count: number; example: string }>;
    missingProducts: Array<{ description: string; demandSignal: string }>;
    frustrations: Array<{ topic: string; severity: "low" | "medium" | "high"; example: string }>;
    sentiment: { positive: number; neutral: number; negative: number };
    recommendations: string[];
  };
};

export function InsightsClient({ initialInsights }: { initialInsights: Insight[] }) {
  const [insights, setInsights] = useState<Insight[]>(initialInsights);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/merchant/insights", { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed");
      }
      const data = (await res.json()) as Insight;
      setInsights((prev) => [data, ...prev]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const latest = insights[0];

  return (
    <div className="mt-10 space-y-12">
      <div className="flex items-center gap-4 border-y border-[--color-rule] py-4">
        <Button onClick={generate} disabled={loading} variant="accent" shape="rect">
          {loading
            ? "Reading the volume…"
            : insights.length === 0
              ? "Compose this week's letter"
              : "Compose a fresh letter"}
        </Button>
        {error && <span className="font-mono text-[11px] uppercase tracking-wider text-[--color-warn]">{error}</span>}
      </div>

      {!latest && !loading && (
        <div className="border border-dashed border-[--color-rule] py-16 text-center">
          <p className="font-display italic text-[20px] text-[--color-ink-faint]">
            No letter yet. Press the button above to compose one.
          </p>
        </div>
      )}

      {latest && (
        <article className="rise">
          {/* Lede */}
          <header className="grid grid-cols-12 gap-6 border-b border-[--color-ink] pb-6">
            <div className="col-span-12 lg:col-span-3">
              <div className="eyebrow">Volume {insights.length}</div>
              <div className="folio mt-2 italic">{new Date(latest.generatedAt).toLocaleDateString()}</div>
              <div className="folio">{latest.conversationCount} conversations</div>
            </div>
            <div className="col-span-12 lg:col-span-9">
              <div className="eyebrow mb-3">A summary, in plain prose</div>
              <p className="dropcap font-display text-[22px] italic leading-[1.45] text-[--color-ink]">
                {latest.payload.summary}
              </p>
            </div>
          </header>

          {/* Sentiment ribbon */}
          <section className="mt-8">
            <div className="folio mb-2">SENTIMENT, BY VOLUME</div>
            <div className="flex h-1 w-full overflow-hidden">
              <div className="bg-[--color-leaf] hairline" style={{ width: `${latest.payload.sentiment.positive}%` }} />
              <div className="bg-[--color-rule]" style={{ width: `${latest.payload.sentiment.neutral}%` }} />
              <div className="bg-[--color-warn]" style={{ width: `${latest.payload.sentiment.negative}%` }} />
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[--color-ink-faint]">
              <span>positive · {latest.payload.sentiment.positive}%</span>
              <span>neutral · {latest.payload.sentiment.neutral}%</span>
              <span>negative · {latest.payload.sentiment.negative}%</span>
            </div>
          </section>

          {/* Body — 12-col asymmetric editorial */}
          <div className="mt-12 grid grid-cols-12 gap-x-8 gap-y-12">
            {/* Themes */}
            <section className="col-span-12 lg:col-span-6 lg:border-r lg:pr-8">
              <div className="eyebrow mb-4"><span className="ornament">§</span> Frequently spoken of</div>
              <ol className="editorial space-y-5">
                {latest.payload.topThemes.map((t, i) => (
                  <li key={i}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-display text-[19px] italic">{t.theme}</span>
                      <Badge variant="paper">{t.count}×</Badge>
                    </div>
                    <p className="mt-1 text-[13px] italic leading-relaxed text-[--color-ink-faint]">
                      &ldquo;{t.example}&rdquo;
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Missing */}
            <section className="col-span-12 lg:col-span-6">
              <div className="eyebrow mb-4">
                <span className="ornament">☞</span> Asked for, not yet stocked
              </div>
              {latest.payload.missingProducts.length === 0 ? (
                <p className="font-display italic text-[18px] text-[--color-ink-faint]">
                  No clear demand for items you don&apos;t carry — your shelf is well-tuned this week.
                </p>
              ) : (
                <ol className="editorial space-y-5">
                  {latest.payload.missingProducts.map((m, i) => (
                    <li key={i}>
                      <div className="font-display text-[19px] italic">{m.description}</div>
                      <p className="mt-1 text-[13px] leading-relaxed text-[--color-ink-faint]">
                        {m.demandSignal}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* Frustrations */}
            <section className="col-span-12 lg:col-span-6 lg:border-r lg:pr-8">
              <div className="eyebrow mb-4"><span className="ornament">※</span> Where the prose snagged</div>
              <ol className="editorial space-y-5">
                {latest.payload.frustrations.map((f, i) => (
                  <li key={i}>
                    <div className="flex items-baseline gap-2">
                      <Badge variant={f.severity === "high" ? "warn" : "paper"}>{f.severity}</Badge>
                      <span className="font-display text-[19px] italic">{f.topic}</span>
                    </div>
                    <p className="mt-1 text-[13px] italic leading-relaxed text-[--color-ink-faint]">
                      &ldquo;{f.example}&rdquo;
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Recommendations */}
            <section className="col-span-12 lg:col-span-6">
              <div className="eyebrow mb-4"><span className="ornament">✦</span> Suggested next moves</div>
              <ol className="editorial space-y-4">
                {latest.payload.recommendations.map((r, i) => (
                  <li key={i} className="font-display text-[18px] italic leading-snug text-[--color-ink]">
                    {r}
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <footer className="mt-16 flex items-center justify-between border-t border-[--color-ink] pt-3">
            <div className="folio">— Composed by the assistant</div>
            <div className="folio italic">{new Date(latest.generatedAt).toLocaleString()}</div>
          </footer>
        </article>
      )}
    </div>
  );
}
