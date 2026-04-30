import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";

export default function InventoryPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const products = repo.listProducts(merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="border-b border-[--color-rule] pb-4">
        <div className="label">第 02 章</div>
        <h1 className="mt-2 text-[36px] font-extralight tracking-tight">庫存</h1>
      </div>

      <p className="mt-6 max-w-[40rem] text-[14px] leading-relaxed text-[--color-fg-soft]">
        每個規格的即時庫存。預訂以原子化方式處理 — 助理永遠不會承諾不存在的商品。
      </p>

      <table className="mt-12 w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-[--color-fg] text-left">
            <th className="py-3 pr-4 label">商品</th>
            <th className="py-3 pr-4 label">編號</th>
            <th className="py-3 pr-4 label">規格</th>
            <th className="py-3 pr-4 label text-right">可售</th>
          </tr>
        </thead>
        <tbody>
          {products.flatMap((p) =>
            repo.getVariantsForProduct(p.id).map((v) => (
              <tr key={v.id} className="border-b border-[--color-rule]">
                <td className="py-4 pr-4 text-[14px]">{p.name}</td>
                <td className="py-4 pr-4 num text-[11px] text-[--color-fg-faint]">{v.sku}</td>
                <td className="py-4 pr-4 text-[12px] text-[--color-fg-soft]">
                  {Object.entries(v.attrs).map(([k, val]) => `${k}: ${val}`).join(" · ")}
                </td>
                <td className="py-4 pr-4 text-right">
                  <Badge variant={v.available === 0 ? "warn" : v.available < 10 ? "outline" : "ok"}>
                    {v.available}
                  </Badge>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
