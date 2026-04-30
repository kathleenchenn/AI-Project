import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";
import { getStore } from "@/db/store";

export default function KnowledgePage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const chunks = getStore().knowledgeChunks.filter((c) => c.merchantId === merchant.id);

  return (
    <div className="px-8 py-7">
      <h1 className="text-2xl font-semibold tracking-tight">Knowledge</h1>
      <p className="mt-1 text-sm text-[--color-muted-fg]">
        Sources the AI uses to answer brand, policy, and FAQ questions.
      </p>
      <div className="mt-6 space-y-2">
        {chunks.map((c) => (
          <div key={c.id} className="rounded-[--radius-md] border border-[--color-border] p-4">
            <div className="flex items-center gap-2">
              <Badge variant="muted">{c.kind}</Badge>
              <span className="text-sm font-medium">{c.title}</span>
            </div>
            <p className="mt-2 text-sm text-[--color-muted-fg]">{c.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
