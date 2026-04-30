import * as repo from "@/db/repo";
import { InsightsClient } from "./insights-client";

export default function InsightsPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;

  const insights = repo.listInsights(merchant.id);
  const conversations = repo.listConversations(merchant.id);

  return (
    <div className="px-8 py-7">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
          <p className="mt-1 text-sm text-[--color-muted-fg]">
            Weekly intelligence from {conversations.length} customer conversation{conversations.length === 1 ? "" : "s"}.
          </p>
        </div>
      </div>

      <InsightsClient initialInsights={JSON.parse(JSON.stringify(insights))} />
    </div>
  );
}
