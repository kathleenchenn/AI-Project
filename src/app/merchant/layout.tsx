import Link from "next/link";
import { Boxes, BarChart, Database, Inbox, Tag, Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/merchant", label: "Catalog", icon: Boxes },
  { href: "/merchant/inventory", label: "Inventory", icon: BarChart },
  { href: "/merchant/knowledge", label: "Knowledge", icon: Database },
  { href: "/merchant/conversations", label: "Conversations", icon: Inbox },
  { href: "/merchant/discounts", label: "Discounts", icon: Tag },
  { href: "/merchant/insights", label: "Insights", icon: Sparkles },
];

export default function MerchantLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid h-svh grid-cols-[220px_1fr]">
      <aside className="border-r border-[--color-border] bg-[--color-muted]/30 px-4 py-5">
        <div className="mb-6 flex items-center gap-2 px-2">
          <div className="h-2 w-2 rounded-full bg-[--color-accent]" />
          <span className="text-sm font-semibold tracking-tight">Merchant</span>
        </div>
        <nav className="space-y-0.5">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="flex items-center gap-2.5 rounded-[--radius-md] px-2 py-1.5 text-sm text-[--color-fg] hover:bg-[--color-muted]"
            >
              <n.icon size={14} className="text-[--color-muted-fg]" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-8 border-t border-[--color-border] pt-4 px-2 text-[11px] text-[--color-muted-fg]">
          Demo merchant — auth not wired in v1.
        </div>
      </aside>
      <main className="overflow-y-auto">{children}</main>
    </div>
  );
}
