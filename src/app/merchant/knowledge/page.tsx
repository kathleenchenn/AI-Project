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
      <div className="border-b border-[--color-rule] pb-4">
        <div className="label">第 03 章</div>
        <h1 className="mt-2 text-[36px] font-extralight tracking-tight">知識庫</h1>
      </div>

      <p className="mt-6 max-w-[40rem] text-[14px] leading-relaxed text-[--color-fg-soft]">
        品牌語氣、政策、常見問題。當顧客問題超出商品範疇時，助理會參考這些內容。
      </p>

      <div className="mt-12 grid gap-x-12 gap-y-8 lg:grid-cols-2">
        {chunks.map((c, i) => (
          <article
            key={c.id}
            className="border-l border-[--color-rule] pl-6 fade-up"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <div className="flex items-baseline justify-between">
              <Badge variant="outline">{c.kind}</Badge>
              <span className="label num">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <h3 className="mt-2 text-[16px] font-normal">{c.title}</h3>
            <p className="mt-2 text-[13px] leading-[1.75] text-[--color-fg-soft]">{c.content}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
