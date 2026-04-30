import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col items-start justify-center gap-8 px-6 py-16">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[--color-muted-fg]">
          <span className="h-1.5 w-1.5 rounded-full bg-[--color-accent]" />
          Live demo
        </span>
        <h1 className="text-4xl font-semibold tracking-tight">An AI assistant for small commerce.</h1>
        <p className="text-lg text-[--color-muted-fg]">
          Two surfaces, one system. A merchant dashboard for products and knowledge,
          and a chat storefront where customers ask, compare, and buy.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/shop/${slug}`}
          className="inline-flex h-9 items-center justify-center rounded-[--radius-md] bg-[--color-fg] px-4 text-sm font-medium text-[--color-bg] hover:opacity-90"
        >
          Open the storefront →
        </Link>
        <Link
          href="/merchant"
          className="inline-flex h-9 items-center justify-center rounded-[--radius-md] border border-[--color-border] px-4 text-sm font-medium hover:bg-[--color-muted]"
        >
          Merchant dashboard
        </Link>
      </div>

      <div className="grid w-full gap-2 border-t border-[--color-border] pt-8 text-sm text-[--color-muted-fg]">
        <Row k="Stack" v="Next.js 16 · Fluid Compute · Neon · pgvector · Gemini · AI SDK" />
        <Row k="Run setup" v="cp .env.example .env, fill in values, npm run db:push, npm run db:seed" />
        <Row k="Deploy" v="vercel deploy — env vars come from Marketplace + manual GEMINI key" />
      </div>
    </main>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <span className="w-24 shrink-0 text-[--color-fg]">{k}</span>
      <span className="font-mono text-xs">{v}</span>
    </div>
  );
}
