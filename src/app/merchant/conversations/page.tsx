import * as repo from "@/db/repo";
import { Badge } from "@/components/ui/badge";

export default function ConversationsPage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return null;
  const conversations = repo.listConversations(merchant.id);

  return (
    <div className="px-8 py-7">
      <h1 className="text-2xl font-semibold tracking-tight">Conversations</h1>
      <p className="mt-1 text-sm text-[--color-muted-fg]">{conversations.length} chats</p>

      <div className="mt-6 space-y-3">
        {conversations.map((c) => {
          const msgs = repo.getMessages(c.id);
          const first = msgs.find((m) => m.role === "user");
          const firstText = (first?.content as { text?: string })?.text ?? "(empty)";
          return (
            <div key={c.id} className="rounded-[--radius-md] border border-[--color-border] p-4">
              <div className="flex items-center gap-2 text-xs text-[--color-muted-fg]">
                <Badge variant={c.status === "handed_off" ? "accent" : "muted"}>{c.status}</Badge>
                <span className="font-mono">{c.id.slice(0, 8)}</span>
                <span>· {new Date(c.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm">{firstText}</p>
              <p className="mt-1 text-xs text-[--color-muted-fg]">{msgs.length} messages</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
