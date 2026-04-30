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

const SEVERITY: Record<"low" | "medium" | "high", string> = {
  low: "輕微",
  medium: "中等",
  high: "嚴重",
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
        throw new Error(body.error ?? "失敗");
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
        <Button onClick={generate} disabled={loading}>
          {loading ? "正在分析對話…" : insights.length === 0 ? "產生本週報告" : "產生最新報告"}
        </Button>
        {error && <span className="label text-[--color-warn]">{error}</span>}
      </div>

      {!latest && !loading && (
        <div className="border border-dashed border-[--color-rule] py-16 text-center">
          <p className="text-[14px] text-[--color-fg-faint]">
            尚未產生任何報告。點擊上方按鈕即可開始。
          </p>
        </div>
      )}

      {latest && (
        <article className="fade-up">
          <header className="grid grid-cols-12 gap-6 border-b border-[--color-fg] pb-6">
            <div className="col-span-12 lg:col-span-3">
              <div className="label">第 {insights.length} 期</div>
              <div className="label num mt-2">{new Date(latest.generatedAt).toLocaleDateString("zh-Hant")}</div>
              <div className="label num">{latest.conversationCount} 段對話</div>
            </div>
            <div className="col-span-12 lg:col-span-9">
              <div className="label mb-3">摘要</div>
              <p className="text-[16px] leading-[1.85] text-[--color-fg]">
                {latest.payload.summary}
              </p>
            </div>
          </header>

          <section className="mt-10">
            <div className="label mb-3">整體情緒分布</div>
            <div className="flex h-1 w-full overflow-hidden bg-[--color-rule-soft]">
              <div className="bg-[--color-ok]" style={{ width: `${latest.payload.sentiment.positive}%` }} />
              <div className="bg-[--color-fg-faint]" style={{ width: `${latest.payload.sentiment.neutral}%` }} />
              <div className="bg-[--color-warn]" style={{ width: `${latest.payload.sentiment.negative}%` }} />
            </div>
            <div className="mt-2 flex justify-between label num">
              <span>正面 · {latest.payload.sentiment.positive}%</span>
              <span>中性 · {latest.payload.sentiment.neutral}%</span>
              <span>負面 · {latest.payload.sentiment.negative}%</span>
            </div>
          </section>

          <div className="mt-12 grid grid-cols-12 gap-x-12 gap-y-12">
            <section className="col-span-12 lg:col-span-6 lg:border-r lg:pr-12">
              <div className="label mb-5">常被提及的話題</div>
              <ol className="space-y-5">
                {latest.payload.topThemes.map((t, i) => (
                  <li key={i} className="grid grid-cols-[2rem_1fr] gap-3">
                    <span className="label num">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[14px]">{t.theme}</span>
                        <Badge variant="outline">{t.count}×</Badge>
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-[--color-fg-faint]">
                        「{t.example}」
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="col-span-12 lg:col-span-6">
              <div className="label mb-5">顧客想要但目前未提供</div>
              {latest.payload.missingProducts.length === 0 ? (
                <p className="text-[14px] text-[--color-fg-faint]">
                  本週沒有明顯的缺貨需求。商品線與顧客期待相符。
                </p>
              ) : (
                <ol className="space-y-5">
                  {latest.payload.missingProducts.map((m, i) => (
                    <li key={i} className="grid grid-cols-[2rem_1fr] gap-3">
                      <span className="label num">{String(i + 1).padStart(2, "0")}</span>
                      <div>
                        <div className="text-[14px]">{m.description}</div>
                        <p className="mt-1 text-[12px] leading-relaxed text-[--color-fg-faint]">
                          {m.demandSignal}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className="col-span-12 lg:col-span-6 lg:border-r lg:pr-12">
              <div className="label mb-5">顧客困惑或不滿之處</div>
              <ol className="space-y-5">
                {latest.payload.frustrations.map((f, i) => (
                  <li key={i} className="grid grid-cols-[2rem_1fr] gap-3">
                    <span className="label num">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <div className="flex items-baseline gap-2">
                        <Badge variant={f.severity === "high" ? "warn" : "outline"}>
                          {SEVERITY[f.severity]}
                        </Badge>
                        <span className="text-[14px]">{f.topic}</span>
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-[--color-fg-faint]">
                        「{f.example}」
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="col-span-12 lg:col-span-6">
              <div className="label mb-5">建議行動</div>
              <ol className="space-y-4">
                {latest.payload.recommendations.map((r, i) => (
                  <li key={i} className="grid grid-cols-[2rem_1fr] gap-3 text-[14px] leading-snug">
                    <span className="label num">{String(i + 1).padStart(2, "0")}</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <footer className="mt-16 flex items-center justify-between border-t border-[--color-rule] pt-3 label">
            <span>由 AI 助理撰寫</span>
            <span className="num">{new Date(latest.generatedAt).toLocaleString("zh-Hant")}</span>
          </footer>
        </article>
      )}
    </div>
  );
}
