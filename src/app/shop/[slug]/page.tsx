import { notFound } from "next/navigation";
import Link from "next/link";
import { getMerchantBySlug } from "@/lib/merchant";
import { ChatClient } from "./chat-client";

export const dynamic = "force-dynamic";

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const merchant = getMerchantBySlug(slug);
  if (!merchant) notFound();

  return (
    <main className="relative z-10 mx-auto flex h-svh max-w-[44rem] flex-col px-6">
      <header className="flex items-center justify-between border-b border-[--color-ink] py-4">
        <Link href="/" className="group flex items-center gap-2 text-[--color-ink-soft] hover:text-[--color-ink] transition-colors">
          <span className="folio transition-transform group-hover:-translate-x-0.5">←</span>
          <span className="eyebrow">Cover</span>
        </Link>

        <div className="flex flex-col items-center">
          <span className="eyebrow">The Parlour</span>
          <span className="mt-0.5 font-display italic text-[18px] leading-none">{merchant.name}</span>
        </div>

        <Link href="/merchant" className="group flex items-center gap-2 text-[--color-ink-soft] hover:text-[--color-ink] transition-colors">
          <span className="eyebrow">Studio</span>
          <span className="folio transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      </header>

      <ChatClient slug={slug} />
    </main>
  );
}
