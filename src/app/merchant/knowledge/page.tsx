import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";
import { getStore } from "@/db/store";

export default function KnowledgePage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const chunks = getStore().knowledgeChunks.filter((c) => c.merchantId === merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="flex items-end justify-between border-b border-[--color-ink] pb-3">
        <div>
          <div className="eyebrow">Chapter 03</div>
          <h1 className="mt-1 font-display text-[58px] font-light leading-none tracking-tight">
            <span className="font-display-soft italic text-[--color-accent]">House</span> Notes
          </h1>
        </div>
      </div>

      <p className="mt-6 max-w-[40rem] text-[15px] leading-relaxed italic text-[--color-ink-soft]">
        Brand voice, policies, and the small lore the assistant draws upon when a question wanders past the shelf.
      </p>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        {chunks.map((c, i) => (
          <article
            key={c.id}
            className="border-l border-[--color-rule] pl-6 rise"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="flex items-baseline justify-between">
              <Badge variant="paper">{c.kind}</Badge>
              <span className="folio">№ {String(i + 1).padStart(2, "0")}</span>
            </div>
            <h3 className="mt-2 font-display text-[22px] italic">{c.title}</h3>
            <p className="mt-3 text-[14px] leading-[1.7] text-[--color-ink-soft]">{c.content}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
