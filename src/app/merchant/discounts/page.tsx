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
      <div className="flex items-end justify-between border-b border-[--color-ink] pb-3">
        <div>
          <div className="eyebrow">Chapter 05</div>
          <h1 className="mt-1 font-display text-[58px] font-light leading-none tracking-tight">
            <span className="font-display-soft italic text-[--color-accent]">Indulgences</span>
          </h1>
        </div>
      </div>

      <p className="mt-6 max-w-[40rem] text-[15px] leading-relaxed italic text-[--color-ink-soft]">
        Standing offers the assistant may quote, evaluated server-side. The model paraphrases — never invents — these terms.
      </p>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        {rules.map((r, i) => (
          <div
            key={r.id}
            className="border border-[--color-rule] bg-[--color-paper-deep]/30 p-6 rise"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="flex items-baseline justify-between">
              <span className="folio text-[--color-accent]">№ {String(i + 1).padStart(2, "0")}</span>
              <Badge variant={r.active ? "leaf" : "paper"}>{r.active ? "in force" : "withdrawn"}</Badge>
            </div>
            <h3 className="mt-3 font-display text-[24px] italic leading-tight">{r.name}</h3>
            <div className="mt-4 border-t border-[--color-rule] pt-3">
              <div className="folio mb-1.5">terms</div>
              <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[--color-ink-soft]">
                {JSON.stringify(r.config, null, 2)}
              </pre>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
