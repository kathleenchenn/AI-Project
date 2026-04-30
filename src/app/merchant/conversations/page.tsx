import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";

export default function ConversationsPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const conversations = repo.listConversations(merchant.id);

  return (
    <div className="px-12 py-10">
      <div className="flex items-end justify-between border-b border-[--color-ink] pb-3">
        <div>
          <div className="eyebrow">Chapter 04</div>
          <h1 className="mt-1 font-display text-[58px] font-light leading-none tracking-tight">
            <span className="font-display-soft italic text-[--color-accent]">Correspondence</span>
          </h1>
        </div>
        <div className="folio italic">{conversations.length} threads on file</div>
      </div>

      <p className="mt-6 max-w-[40rem] text-[15px] leading-relaxed italic text-[--color-ink-soft]">
        A bound volume of recent exchanges between visitors and the assistant. Click any thread to skim the prose.
      </p>

      <div className="mt-12 divide-y divide-[--color-rule] border-y border-[--color-rule]">
        {conversations.map((c, i) => {
          const msgs = repo.getMessages(c.id);
          const first = msgs.find((m) => m.role === "user");
          const firstText = (first?.content as { text?: string })?.text ?? "(empty)";
          return (
            <article
              key={c.id}
              className="grid grid-cols-12 gap-6 py-6 rise"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <div className="col-span-2 flex flex-col gap-1">
                <span className="folio text-[--color-accent]">{String(i + 1).padStart(2, "0")}</span>
                <Badge variant={c.status === "handed_off" ? "accent" : "paper"}>{c.status}</Badge>
                <span className="font-mono text-[10px] text-[--color-ink-faint]">{c.id.slice(0, 8)}</span>
              </div>
              <div className="col-span-10">
                <p className="line-clamp-2 font-display text-[19px] italic leading-snug">
                  &ldquo;{firstText}&rdquo;
                </p>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-[--color-ink-faint]">
                  <span className="folio">{new Date(c.createdAt).toLocaleString()}</span>
                  <span className="folio">·</span>
                  <span className="folio">{msgs.length} turns</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
