import Link from "next/link";

export default function HomePage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const today = new Intl.DateTimeFormat("zh-Hant", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <main className="mx-auto flex min-h-svh max-w-[68rem] flex-col px-8 py-8">
      <header className="flex items-center justify-between border-b border-[--color-rule] pb-4">
        <span className="label">示範咖啡 · AI 商務助理</span>
        <span className="label num">{today}</span>
      </header>

      <section className="grid flex-1 grid-cols-12 items-center gap-12 py-24">
        <div className="col-span-12 lg:col-span-8 fade-up">
          <h1 className="text-[clamp(2.4rem,6vw,4.6rem)] font-extralight leading-[1.1] tracking-tight">
            一間懂得<span className="text-[--color-fg-faint]">傾聽</span>的店，
            <br />
            再為你斟上一杯。
          </h1>

          <p className="mt-10 max-w-[34rem] text-[15px] leading-[1.85] text-[--color-fg-soft]">
            兩個介面，共用同一套智能。商家在後台管理商品與聆聽顧客；顧客以最自然的語言詢問、比較、下單 — 像在跟咖啡師對話。
          </p>

          <div className="mt-12 flex flex-wrap items-center gap-x-10 gap-y-3 border-t border-[--color-rule] pt-6">
            <Link
              href={`/shop/${slug}`}
              className="group inline-flex items-baseline gap-3 text-[15px] text-[--color-fg] hover:text-[--color-fg-soft] transition-colors"
            >
              <span className="label">01</span>
              <span>進入店內</span>
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <Link
              href="/merchant"
              className="group inline-flex items-baseline gap-3 text-[15px] text-[--color-fg-soft] hover:text-[--color-fg] transition-colors"
            >
              <span className="label">02</span>
              <span>進入商家後台</span>
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </div>

        <aside className="col-span-12 lg:col-span-4 fade-up" style={{ animationDelay: "120ms" }}>
          <div className="label mb-4">本期內容</div>
          <ol className="space-y-3 text-[14px] leading-relaxed text-[--color-fg-soft]">
            {[
              "回答前先查貨架的對話。",
              "送上一張照片，找出最相近的商品。",
              "顧客對話自動凝煉為每週洞察報告。",
              "永遠不會超賣的庫存設計。",
            ].map((line, i) => (
              <li key={i} className="grid grid-cols-[2rem_1fr] gap-2">
                <span className="label num">{String(i + 1).padStart(2, "0")}</span>
                <span>{line}</span>
              </li>
            ))}
          </ol>

          <div className="mt-10 border-t border-[--color-rule] pt-4">
            <div className="label mb-2">技術棧</div>
            <p className="text-[12px] leading-relaxed text-[--color-fg-faint]">
              Next.js 16 · Vercel Fluid Compute · Gemini 2.5 Flash · AI SDK · Noto Sans TC
            </p>
          </div>
        </aside>
      </section>

      <footer className="flex items-center justify-between border-t border-[--color-rule] pt-4">
        <span className="label">© {new Date().getFullYear()}</span>
        <span className="label">於 VERCEL 部署</span>
      </footer>
    </main>
  );
}
