import Link from "next/link";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/merchant", label: "Catalogue" },
  { href: "/merchant/inventory", label: "The Larder" },
  { href: "/merchant/knowledge", label: "House Notes" },
  { href: "/merchant/conversations", label: "Correspondence" },
  { href: "/merchant/discounts", label: "Indulgences" },
  { href: "/merchant/insights", label: "Weekly Letter" },
];

export default function MerchantLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative z-10 grid h-svh grid-cols-[260px_1fr]">
      <aside className="relative border-r border-[--color-ink] bg-[--color-paper-deep]/30 px-7 py-7">
        <Link href="/" className="block">
          <div className="eyebrow">Merchant Studio</div>
          <div className="mt-1 font-display text-[26px] italic leading-tight">
            Demo Coffee Co.
          </div>
        </Link>

        <div className="mt-1 mb-7 h-px w-12 bg-[--color-accent] rule-grow" />

        <div className="folio mb-2">CONTENTS</div>
        <ol className="space-y-0.5">
          {NAV.map((n, i) => (
            <li key={n.href}>
              <Link
                href={n.href}
                className="group flex items-baseline justify-between gap-2 py-1.5 transition-colors hover:text-[--color-accent]"
              >
                <span className="folio w-7 shrink-0 text-[--color-accent]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-display text-[17px] italic">{n.label}</span>
                <span className="flex-1 mx-2 mt-2 border-b border-dotted border-[--color-rule]" />
                <span className="folio opacity-0 group-hover:opacity-100 transition-opacity">→</span>
              </Link>
            </li>
          ))}
        </ol>

        <div className="absolute bottom-7 left-7 right-7 space-y-4">
          <div className="border-t border-[--color-rule] pt-4">
            <Link
              href={`/shop/${process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo"}`}
              className="group flex items-center justify-between text-[--color-ink] hover:text-[--color-accent] transition-colors"
            >
              <span className="font-display italic text-[15px]">View the parlour</span>
              <span className="folio transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
            <Link
              href="/"
              className="group mt-2 flex items-center justify-between text-[--color-ink-soft] hover:text-[--color-ink] transition-colors"
            >
              <span className="font-display italic text-[14px]">Return to cover</span>
              <span className="folio transition-transform group-hover:-translate-x-0.5">←</span>
            </Link>
          </div>
          <p className="text-[11px] italic leading-relaxed text-[--color-ink-faint]">
            All data is held in memory only — a clean ledger every restart, by design.
          </p>
        </div>
      </aside>
      <main className="overflow-y-auto">{children}</main>
    </div>
  );
}
