import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/cn";

function categoryLabel(c: string) {
  switch (c) {
    case "coffee": return "咖啡豆";
    case "dessert": return "甜點";
    case "beverage": return "即飲";
    case "gear": return "器具";
    default: return c;
  }
}

export default function CatalogPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;

  const products = repo.listProducts(merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="flex items-end justify-between border-b border-[--color-rule] pb-4">
        <div>
          <div className="label">第 01 章</div>
          <h1 className="mt-2 text-[36px] font-extralight tracking-tight">商品目錄</h1>
        </div>
        <div className="text-right">
          <div className="label num">共 {products.length} 件商品</div>
        </div>
      </div>

      <p className="mt-6 max-w-[40rem] text-[14px] leading-relaxed text-[--color-fg-soft]">
        目前供應的咖啡豆、器具與小物。庫存為即時讀取，助理永遠不會引用過時的數據。
      </p>

      <table className="mt-12 w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-[--color-fg] text-left">
            <th className="py-3 pr-4 label">編號</th>
            <th className="py-3 pr-4 label">名稱</th>
            <th className="py-3 pr-4 label">類別</th>
            <th className="py-3 pr-4 label">標籤</th>
            <th className="py-3 pr-4 label">過敏原</th>
            <th className="py-3 pr-4 label">起價</th>
            <th className="py-3 pr-4 label text-right">庫存</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p, i) => {
            const vs = repo.getVariantsForProduct(p.id);
            const total = vs.reduce((a, b) => a + b.available, 0);
            const minPrice = vs.length ? Math.min(...vs.map((v) => v.priceCents)) : 0;
            return (
              <tr
                key={p.id}
                className="border-b border-[--color-rule] transition-colors hover:bg-[--color-hover] fade-up"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <td className="py-5 pr-4 label num align-top">{String(i + 1).padStart(2, "0")}</td>
                <td className="py-5 pr-4 align-top">
                  <div className="text-[15px]">{p.name}</div>
                  {p.description && (
                    <div className="mt-1 line-clamp-2 max-w-[26rem] text-[12px] leading-relaxed text-[--color-fg-faint]">
                      {p.description}
                    </div>
                  )}
                </td>
                <td className="py-5 pr-4 align-top">
                  <Badge variant="outline">{categoryLabel(p.category)}</Badge>
                </td>
                <td className="py-5 pr-4 align-top">
                  <div className="flex flex-wrap gap-1">
                    {p.tags.slice(0, 3).map((t) => (
                      <Badge key={t} variant="outline">{t}</Badge>
                    ))}
                  </div>
                </td>
                <td className="py-5 pr-4 align-top text-[11px] text-[--color-fg-faint]">
                  {p.allergens.length ? p.allergens.join("、") : "—"}
                </td>
                <td className="py-5 pr-4 align-top num text-[12px]">{formatPrice(minPrice)}</td>
                <td className="py-5 pr-4 align-top text-right">
                  <Badge variant={total === 0 ? "warn" : total < 10 ? "outline" : "ok"}>
                    {total === 0 ? "售罄" : `尚餘 ${total}`}
                  </Badge>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
