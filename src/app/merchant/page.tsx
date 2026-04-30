import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/cn";

export default function CatalogPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;

  const products = repo.listProducts(merchant.id);

  return (
    <div className="px-8 py-7">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Catalog</h1>
        <p className="mt-1 text-sm text-[--color-muted-fg]">
          {products.length} product{products.length === 1 ? "" : "s"} · {merchant.name}
        </p>
      </div>

      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-[--color-border] text-left text-xs uppercase tracking-wider text-[--color-muted-fg]">
            <th className="py-2 pr-4 font-medium">Name</th>
            <th className="py-2 pr-4 font-medium">Tags</th>
            <th className="py-2 pr-4 font-medium">Variants</th>
            <th className="py-2 pr-4 font-medium">From</th>
            <th className="py-2 pr-4 font-medium">Stock</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const vs = repo.getVariantsForProduct(p.id);
            const total = vs.reduce((a, b) => a + b.available, 0);
            const minPrice = vs.length ? Math.min(...vs.map((v) => v.priceCents)) : 0;
            return (
              <tr key={p.id} className="border-b border-[--color-border]">
                <td className="py-3 pr-4 font-medium">{p.name}</td>
                <td className="py-3 pr-4">
                  <div className="flex flex-wrap gap-1">
                    {p.tags.map((t) => (
                      <Badge key={t} variant="muted">{t}</Badge>
                    ))}
                  </div>
                </td>
                <td className="py-3 pr-4 text-[--color-muted-fg]">{vs.length}</td>
                <td className="py-3 pr-4 font-mono text-xs">{formatPrice(minPrice)}</td>
                <td className="py-3 pr-4">
                  <Badge variant={total === 0 ? "danger" : total < 10 ? "muted" : "accent"}>{total}</Badge>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
