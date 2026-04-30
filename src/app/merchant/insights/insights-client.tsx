"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, AlertTriangle, TrendingUp, Lightbulb } from "lucide-react";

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
    <div className="mt-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button onClick={generate} disabled={loading} variant="accent">
          <Sparkles size={14} />
          {loading ? "Analyzing conversations…" : insights.length === 0 ? "Generate first report" : "Generate fresh report"}
        </Button>
        {error && <span className="text-xs text-[--color-danger]">{error}</span>}
      </div>

      {!latest && !loading && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-[--color-muted-fg]">
            No reports yet. Click <span className="font-medium text-[--color-fg]">Generate first report</span> to summarize the seeded conversations.
          </CardContent>
        </Card>
      )}

      {latest && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Executive summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed">{latest.payload.summary}</p>
              <div className="mt-4 flex gap-1.5">
                <SentimentBar label="Positive" value={latest.payload.sentiment.positive} className="bg-[--color-accent]" />
                <SentimentBar label="Neutral" value={latest.payload.sentiment.neutral} className="bg-[--color-muted]" />
                <SentimentBar label="Negative" value={latest.payload.sentiment.negative} className="bg-[--color-danger]" />
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <TrendingUp size={14} /> Top themes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {latest.payload.topThemes.map((t, i) => (
                  <div key={i} className="border-b border-[--color-border] pb-2 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{t.theme}</span>
                      <Badge variant="muted">{t.count} mention{t.count === 1 ? "" : "s"}</Badge>
                    </div>
                    <p className="mt-1 text-xs italic text-[--color-muted-fg]">&ldquo;{t.example}&rdquo;</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <AlertTriangle size={14} /> Missing products
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {latest.payload.missingProducts.length === 0 ? (
                  <p className="text-sm text-[--color-muted-fg]">No clear demand for items you don&apos;t carry.</p>
                ) : (
                  latest.payload.missingProducts.map((m, i) => (
                    <div key={i} className="border-b border-[--color-border] pb-2 last:border-0 last:pb-0">
                      <div className="text-sm font-medium">{m.description}</div>
                      <p className="mt-1 text-xs text-[--color-muted-fg]">{m.demandSignal}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <AlertTriangle size={14} /> Frustrations
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {latest.payload.frustrations.map((f, i) => (
                  <div key={i} className="border-b border-[--color-border] pb-2 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      <Badge variant={f.severity === "high" ? "danger" : f.severity === "medium" ? "muted" : "muted"}>
                        {f.severity}
                      </Badge>
                      <span className="text-sm font-medium">{f.topic}</span>
                    </div>
                    <p className="mt-1 text-xs italic text-[--color-muted-fg]">&ldquo;{f.example}&rdquo;</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Lightbulb size={14} /> Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {latest.payload.recommendations.map((r, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-[--color-accent]">→</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <div className="text-[11px] text-[--color-muted-fg]">
            Generated {new Date(latest.generatedAt).toLocaleString()} from {latest.conversationCount} conversation
            {latest.conversationCount === 1 ? "" : "s"}.
          </div>
        </>
      )}
    </div>
  );
}

function SentimentBar({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className="flex-1">
      <div className={`h-1.5 rounded-full ${className}`} style={{ width: `${value}%` }} />
      <div className="mt-1 flex items-center justify-between text-[10px] text-[--color-muted-fg]">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
    </div>
  );
}
