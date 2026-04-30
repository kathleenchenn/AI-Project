import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";

export default function InventoryPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const products = repo.listProducts(merchant.id);

  return (
    <div className="px-8 py-7">
      <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
      <p className="mt-1 text-sm text-[--color-muted-fg]">Live stock across all variants.</p>
      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-[--color-border] text-left text-xs uppercase tracking-wider text-[--color-muted-fg]">
            <th className="py-2 pr-4 font-medium">Product</th>
            <th className="py-2 pr-4 font-medium">SKU</th>
            <th className="py-2 pr-4 font-medium">Attrs</th>
            <th className="py-2 pr-4 font-medium">Available</th>
          </tr>
        </thead>
        <tbody>
          {products.flatMap((p) =>
            repo.getVariantsForProduct(p.id).map((v) => (
              <tr key={v.id} className="border-b border-[--color-border]">
                <td className="py-3 pr-4 font-medium">{p.name}</td>
                <td className="py-3 pr-4 font-mono text-xs">{v.sku}</td>
                <td className="py-3 pr-4 text-[--color-muted-fg] text-xs">
                  {Object.entries(v.attrs).map(([k, val]) => `${k}: ${val}`).join(" · ")}
                </td>
                <td className="py-3 pr-4">
                  <Badge variant={v.available === 0 ? "danger" : v.available < 10 ? "muted" : "accent"}>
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
