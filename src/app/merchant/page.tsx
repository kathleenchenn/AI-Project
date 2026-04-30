import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/cn";

export default function CatalogPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;

  const products = repo.listProducts(merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="flex items-end justify-between border-b border-[--color-ink] pb-3">
        <div>
          <div className="eyebrow">Chapter 01</div>
          <h1 className="mt-1 font-display text-[58px] font-light leading-none tracking-tight">
            The <span className="font-display-soft italic text-[--color-accent]">Catalogue</span>
          </h1>
        </div>
        <div className="text-right">
          <div className="folio">{products.length} entries</div>
          <div className="folio mt-1 italic">last edition · {merchant.name}</div>
        </div>
      </div>

      <p className="mt-6 max-w-[40rem] text-[15px] leading-relaxed italic text-[--color-ink-soft]">
        A list of beans, kits, and small comforts currently offered. Stock is the only number the assistant trusts; everything below is read live from the larder.
      </p>

      <table className="mt-12 w-full border-collapse text-[14px]">
        <thead>
          <tr className="border-b border-[--color-ink] text-left">
            <th className="py-3 pr-4 eyebrow">№</th>
            <th className="py-3 pr-4 eyebrow">Name</th>
            <th className="py-3 pr-4 eyebrow">Notes</th>
            <th className="py-3 pr-4 eyebrow">Variants</th>
            <th className="py-3 pr-4 eyebrow">From</th>
            <th className="py-3 pr-4 eyebrow text-right">Stock</th>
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
                className="border-b border-[--color-rule] transition-colors hover:bg-[--color-paper-deep]/40 rise"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <td className="py-5 pr-4 folio align-top text-[--color-accent]">
                  {String(i + 1).padStart(2, "0")}
                </td>
                <td className="py-5 pr-4 align-top">
                  <div className="font-display text-[20px] italic">{p.name}</div>
                  {p.description && (
                    <div className="mt-1 line-clamp-2 max-w-[26rem] text-[12px] leading-relaxed text-[--color-ink-faint]">
                      {p.description}
                    </div>
                  )}
                </td>
                <td className="py-5 pr-4 align-top">
                  <div className="flex flex-wrap gap-1">
                    {p.tags.map((t) => (
                      <Badge key={t} variant="paper">{t}</Badge>
                    ))}
                  </div>
                </td>
                <td className="py-5 pr-4 align-top folio">{vs.length}</td>
                <td className="py-5 pr-4 align-top font-mono text-[12px]">{formatPrice(minPrice)}</td>
                <td className="py-5 pr-4 align-top text-right">
                  <Badge variant={total === 0 ? "warn" : total < 10 ? "paper" : "leaf"}>
                    {total === 0 ? "sold out" : `${total} on hand`}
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
