import * as repo from "@/db/repo";
import { InsightsClient } from "./insights-client";

export default function InsightsPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;

  const insights = repo.listInsights(merchant.id);
  const conversations = repo.listConversations(merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="flex items-end justify-between border-b border-[--color-rule] pb-4">
        <div>
          <div className="label">第 06 章</div>
          <h1 className="mt-2 text-[36px] font-extralight tracking-tight">週報洞察</h1>
        </div>
        <div className="label num">已收集 {conversations.length} 段對話</div>
      </div>

      <p className="mt-6 max-w-[42rem] text-[14px] leading-relaxed text-[--color-fg-soft]">
        助理會閱讀近期的所有對話，提煉出主題、情緒、缺貨需求與建議行動。
      </p>

      <InsightsClient initialInsights={JSON.parse(JSON.stringify(insights))} />
    </div>
  );
}
