import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";
import { getStore } from "@/db/store";

export default function DiscountsPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const rules = getStore().discountRules.filter((r) => r.merchantId === merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="border-b border-[--color-rule] pb-4">
        <div className="label">第 05 章</div>
        <h1 className="mt-2 text-[36px] font-extralight tracking-tight">優惠</h1>
      </div>

      <p className="mt-6 max-w-[40rem] text-[14px] leading-relaxed text-[--color-fg-soft]">
        商家可定義的優惠規則。助理只會引述、永遠不會自行創造折扣或代碼。
      </p>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        {rules.map((r, i) => (
          <div
            key={r.id}
            className="border border-[--color-rule] p-6 fade-up"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-baseline justify-between">
              <span className="label num">{String(i + 1).padStart(2, "0")}</span>
              <Badge variant={r.active ? "ok" : "outline"}>{r.active ? "啟用中" : "已停用"}</Badge>
            </div>
            <h3 className="mt-3 text-[18px] font-normal">{r.name}</h3>
            <div className="mt-4 border-t border-[--color-rule] pt-3">
              <div className="label mb-2">條款</div>
              <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[--color-fg-soft]">
                {JSON.stringify(r.config, null, 2)}
              </pre>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
