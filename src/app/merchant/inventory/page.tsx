import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";

export default function InventoryPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const products = repo.listProducts(merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="flex items-end justify-between border-b border-[--color-ink] pb-3">
        <div>
          <div className="eyebrow">Chapter 02</div>
          <h1 className="mt-1 font-display text-[58px] font-light leading-none tracking-tight">
            The <span className="font-display-soft italic text-[--color-accent]">Larder</span>
          </h1>
        </div>
      </div>

      <p className="mt-6 max-w-[40rem] text-[15px] leading-relaxed italic text-[--color-ink-soft]">
        A live ledger of every variant on the shelf. Reservations are honoured atomically — the assistant cannot promise what isn&apos;t here.
      </p>

      <table className="mt-12 w-full border-collapse text-[14px]">
        <thead>
          <tr className="border-b border-[--color-ink] text-left">
            <th className="py-3 pr-4 eyebrow">Product</th>
            <th className="py-3 pr-4 eyebrow">SKU</th>
            <th className="py-3 pr-4 eyebrow">Attributes</th>
            <th className="py-3 pr-4 eyebrow text-right">Available</th>
          </tr>
        </thead>
        <tbody>
          {products.flatMap((p) =>
            repo.getVariantsForProduct(p.id).map((v) => (
              <tr key={v.id} className="border-b border-[--color-rule]">
                <td className="py-4 pr-4 font-display text-[16px] italic">{p.name}</td>
                <td className="py-4 pr-4 font-mono text-[11px] text-[--color-ink-faint]">{v.sku}</td>
                <td className="py-4 pr-4 text-[13px] italic text-[--color-ink-soft]">
                  {Object.entries(v.attrs).map(([k, val]) => `${k}: ${val}`).join(" · ")}
                </td>
                <td className="py-4 pr-4 text-right">
                  <Badge variant={v.available === 0 ? "warn" : v.available < 10 ? "paper" : "leaf"}>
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
