import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";
import { getStore } from "@/db/store";
import { formatPrice } from "@/lib/cn";

export default function DiscountsPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const rules = getStore().discountRules.filter((r) => r.merchantId === merchant.id);
  const coupons = repo.listCoupons(merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="border-b border-[--color-rule] pb-4">
        <div className="label">第 05 章</div>
        <h1 className="mt-2 text-[36px] font-extralight tracking-tight">優惠</h1>
      </div>

      <p className="mt-6 max-w-[42rem] text-[14px] leading-relaxed text-[--color-fg-soft]">
        商家可定義的優惠規則與一次性優惠碼。助理只會引述、永遠不會自行創造折扣或代碼；輸入的優惠碼一律先驗證再回覆。
      </p>

      {/* Standing rules */}
      <section className="mt-12">
        <div className="flex items-baseline justify-between border-b border-[--color-fg] pb-2">
          <h2 className="text-[14px]">常設規則</h2>
          <span className="label num">{rules.length} 條</span>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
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
      </section>

      {/* Coupon codes */}
      <section className="mt-16">
        <div className="flex items-baseline justify-between border-b border-[--color-fg] pb-2">
          <h2 className="text-[14px]">優惠碼</h2>
          <span className="label num">{coupons.length} 組</span>
        </div>
        <table className="mt-6 w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-[--color-rule] text-left">
              <th className="py-3 pr-4 label">代碼</th>
              <th className="py-3 pr-4 label">折扣</th>
              <th className="py-3 pr-4 label">到期</th>
              <th className="py-3 pr-4 label">使用</th>
              <th className="py-3 pr-4 label">備註</th>
              <th className="py-3 pr-4 label text-right">狀態</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c, i) => {
              const expired = c.expiresAt && new Date(c.expiresAt).getTime() < Date.now();
              const exhausted = c.usageLimit !== null && c.usedCount >= c.usageLimit;
              const usable = c.active && !expired && !exhausted;
              return (
                <tr
                  key={c.id}
                  className="border-b border-[--color-rule] fade-up"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <td className="py-4 pr-4 num text-[13px]">{c.code}</td>
                  <td className="py-4 pr-4">
                    {c.discountType === "percent"
                      ? `${c.value}% 折扣`
                      : `折抵 ${formatPrice(c.value)}`}
                  </td>
                  <td className="py-4 pr-4 num text-[12px] text-[--color-fg-soft]">
                    {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("zh-Hant") : "—"}
                  </td>
                  <td className="py-4 pr-4 num text-[12px]">
                    {c.usedCount}{c.usageLimit !== null ? ` / ${c.usageLimit}` : ""}
                  </td>
                  <td className="py-4 pr-4 text-[12px] text-[--color-fg-faint]">{c.notes ?? "—"}</td>
                  <td className="py-4 pr-4 text-right">
                    <Badge variant={usable ? "ok" : "warn"}>
                      {!c.active
                        ? "停用"
                        : expired
                          ? "已過期"
                          : exhausted
                            ? "已用完"
                            : "可使用"}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
