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
    <main className="mx-auto flex h-svh max-w-[44rem] flex-col px-6">
      <header className="flex items-center justify-between border-b border-[--color-rule] py-4">
        <Link href="/" className="group flex items-center gap-2 text-[--color-fg-soft] hover:text-[--color-fg] transition-colors">
          <span className="transition-transform group-hover:-translate-x-0.5">←</span>
          <span className="label">首頁</span>
        </Link>

        <div className="flex flex-col items-center">
          <span className="label">店內</span>
          <span className="mt-1 text-[15px]">{merchant.name}</span>
        </div>

        <Link href="/merchant" className="group flex items-center gap-2 text-[--color-fg-soft] hover:text-[--color-fg] transition-colors">
          <span className="label">後台</span>
          <span className="transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      </header>

      <ChatClient slug={slug} />
    </main>
  );
}
