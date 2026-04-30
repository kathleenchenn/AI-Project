import Link from "next/link";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/merchant", label: "商品目錄" },
  { href: "/merchant/inventory", label: "庫存" },
  { href: "/merchant/knowledge", label: "知識庫" },
  { href: "/merchant/conversations", label: "對話紀錄" },
  { href: "/merchant/discounts", label: "優惠" },
  { href: "/merchant/insights", label: "週報洞察" },
];

export default function MerchantLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid h-svh grid-cols-[240px_1fr]">
      <aside className="relative flex flex-col border-r border-[--color-rule] px-7 py-7">
        <Link href="/" className="block">
          <div className="label">商家後台</div>
          <div className="mt-1 text-[18px] font-normal tracking-tight">示範咖啡</div>
        </Link>

        <nav className="mt-10 flex-1">
          <div className="label mb-3">目錄</div>
          <ol className="space-y-0.5">
            {NAV.map((n, i) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className="group flex items-baseline gap-3 py-2 text-[14px] text-[--color-fg-soft] hover:text-[--color-fg] transition-colors"
                >
                  <span className="label num w-6 shrink-0">{String(i + 1).padStart(2, "0")}</span>
                  <span>{n.label}</span>
                  <span className="ml-auto opacity-0 transition-opacity group-hover:opacity-100">→</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-2 border-t border-[--color-rule] pt-4">
          <Link
            href={`/shop/${process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo"}`}
            className="group flex items-center justify-between text-[13px] text-[--color-fg] hover:text-[--color-fg-soft] transition-colors"
          >
            <span>前往店內</span>
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </Link>
          <Link
            href="/"
            className="group flex items-center justify-between text-[13px] text-[--color-fg-soft] hover:text-[--color-fg] transition-colors"
          >
            <span>返回首頁</span>
            <span className="transition-transform group-hover:-translate-x-0.5">←</span>
          </Link>
          <p className="pt-3 text-[11px] leading-relaxed text-[--color-fg-faint]">
            所有資料僅暫存於記憶體。每次重啟皆為一份乾淨的帳本。
          </p>
        </div>
      </aside>
      <main className="overflow-y-auto">{children}</main>
    </div>
  );
}
