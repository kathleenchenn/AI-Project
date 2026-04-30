import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";
import { getStore } from "@/db/store";

export default function DiscountsPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const rules = getStore().discountRules.filter((r) => r.merchantId === merchant.id);

  return (
    <div className="px-8 py-7">
      <h1 className="text-2xl font-semibold tracking-tight">Discounts</h1>
      <p className="mt-1 text-sm text-[--color-muted-fg]">Rules the AI quotes when customers ask about deals.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {rules.map((r) => (
          <div key={r.id} className="rounded-[--radius-md] border border-[--color-border] p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">{r.name}</span>
              <Badge variant={r.active ? "accent" : "muted"}>{r.active ? "active" : "off"}</Badge>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-[--radius-sm] bg-[--color-muted] p-2 font-mono text-[11px] text-[--color-muted-fg]">
              {JSON.stringify(r.config, null, 2)}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
