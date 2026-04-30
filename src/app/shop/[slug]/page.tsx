import { notFound } from "next/navigation";
import { getMerchantBySlug } from "@/lib/merchant";
import { ChatClient } from "./chat-client";

export const dynamic = "force-dynamic";

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const merchant = getMerchantBySlug(slug);
  if (!merchant) notFound();

  return (
    <main className="mx-auto flex h-svh max-w-3xl flex-col px-4">
      <header className="flex items-center justify-between border-b border-[--color-border] py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[--color-accent] shimmer" />
          <span className="text-sm font-medium">{merchant.name}</span>
          <span className="text-xs text-[--color-muted-fg]">· assistant</span>
        </div>
        <a href="/" className="text-xs text-[--color-muted-fg] hover:text-[--color-fg]">← home</a>
      </header>
      <ChatClient slug={slug} />
    </main>
  );
}
