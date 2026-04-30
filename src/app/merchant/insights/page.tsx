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
      <div className="flex items-end justify-between border-b border-[--color-ink] pb-3">
        <div>
          <div className="eyebrow">Chapter 06</div>
          <h1 className="mt-1 font-display text-[58px] font-light leading-none tracking-tight">
            The <span className="font-display-soft italic text-[--color-accent]">Weekly Letter</span>
          </h1>
        </div>
        <div className="text-right">
          <div className="folio">{conversations.length} threads collected</div>
          <div className="folio italic mt-1">a quiet précis</div>
        </div>
      </div>

      <p className="mt-6 max-w-[42rem] text-[15px] leading-relaxed italic text-[--color-ink-soft]">
        Every conversation is a small act of feedback. We&apos;ve asked the assistant to read the volume, distill it,
        and write you a brief — themes, frustrations, signals of demand for things you do not yet sell.
      </p>

      <InsightsClient initialInsights={JSON.parse(JSON.stringify(insights))} />
    </div>
  );
}
