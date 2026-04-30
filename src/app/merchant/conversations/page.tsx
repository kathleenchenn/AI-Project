import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";

export default function ConversationsPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const conversations = repo.listConversations(merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="flex items-end justify-between border-b border-[--color-rule] pb-4">
        <div>
          <div className="label">第 04 章</div>
          <h1 className="mt-2 text-[36px] font-extralight tracking-tight">對話紀錄</h1>
        </div>
        <div className="label num">共 {conversations.length} 段對話</div>
      </div>

      <p className="mt-6 max-w-[40rem] text-[14px] leading-relaxed text-[--color-fg-soft]">
        助理與顧客近期的所有交流。可作為改善商品、文案與客服的素材。
      </p>

      <div className="mt-12 divide-y divide-[--color-rule] border-y border-[--color-rule]">
        {conversations.map((c, i) => {
          const msgs = repo.getMessages(c.id);
          const first = msgs.find((m) => m.role === "user");
          const firstText = (first?.content as { text?: string })?.text ?? "（空白）";
          return (
            <article
              key={c.id}
              className="grid grid-cols-12 gap-6 py-6 fade-up"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <div className="col-span-2 flex flex-col gap-2">
                <span className="label num">{String(i + 1).padStart(2, "0")}</span>
                <Badge variant={c.status === "handed_off" ? "warn" : "outline"}>
                  {c.status === "handed_off" ? "轉真人" : c.status === "closed" ? "已結束" : "進行中"}
                </Badge>
                <span className="num text-[10px] text-[--color-fg-faint]">{c.id.slice(0, 8)}</span>
              </div>
              <div className="col-span-10">
                <p className="line-clamp-2 text-[15px] leading-snug">「{firstText}」</p>
                <div className="mt-2 flex items-center gap-3 label">
                  <span className="num">{new Date(c.createdAt).toLocaleString("zh-Hant")}</span>
                  <span>·</span>
                  <span className="num">{msgs.length} 則訊息</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
