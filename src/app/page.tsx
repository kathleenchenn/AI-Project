import Link from "next/link";

export default function HomePage() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const today = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <main className="relative z-10 mx-auto min-h-svh max-w-[78rem] px-6 py-8 sm:px-12">
      {/* Masthead */}
      <header className="flex items-end justify-between border-b border-[--color-ink] pb-3">
        <div className="eyebrow">№ 001 · A Quiet AI Storefront</div>
        <div className="eyebrow">{today}</div>
      </header>

      {/* Hero */}
      <section className="grid grid-cols-12 gap-6 pt-12 sm:pt-20">
        <div className="col-span-12 lg:col-span-8 rise" style={{ animationDelay: "120ms" }}>
          <div className="folio mb-6">PROLOGUE / FROM THE EDITORS</div>
          <h1 className="font-display text-[clamp(3rem,9vw,8.5rem)] font-light leading-[0.92] tracking-[-0.025em] text-[--color-ink]">
            A storefront that{" "}
            <span className="font-display-soft italic text-[--color-accent]">listens</span>,
            <br />
            then suggests{" "}
            <span className="font-display-soft italic">a cup</span>.
          </h1>

          <div className="mt-8 max-w-[36rem] dropcap text-[16px] leading-[1.65] text-[--color-ink-soft]">
            Two surfaces sharing a single mind. A merchant studio for tending the catalogue and listening to customers, and a parlour where shoppers ask, compare, and buy — in the same plain prose they&apos;d use with a barista.
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-[--color-rule] pt-6">
            <Link
              href={`/shop/${slug}`}
              className="group inline-flex items-baseline gap-3 font-display italic text-[22px] text-[--color-ink] hover:text-[--color-accent] transition-colors"
            >
              <span className="folio">→ I.</span>
              Enter the parlour
              <span className="ml-1 inline-block transition-transform group-hover:translate-x-1">·</span>
            </Link>
            <Link
              href="/merchant"
              className="group inline-flex items-baseline gap-3 font-display italic text-[22px] text-[--color-ink-soft] hover:text-[--color-ink] transition-colors"
            >
              <span className="folio">→ II.</span>
              Open the merchant studio
            </Link>
          </div>
        </div>

        {/* Right column: editorial sidebar */}
        <aside className="col-span-12 lg:col-span-4 lg:border-l lg:pl-8 rise" style={{ animationDelay: "260ms" }}>
          <div className="eyebrow mb-3">Inside this issue</div>
          <ol className="editorial space-y-3 font-display text-[20px] italic leading-snug">
            <li>The chat that <span className="marker">checks the shelf</span> before it answers.</li>
            <li>A photograph in, the closest match out.</li>
            <li>Six conversations distilled into a weekly letter for the merchant.</li>
            <li>Stock that cannot be over-promised.</li>
          </ol>

          <div className="mt-10 border-t border-[--color-rule] pt-5">
            <div className="eyebrow mb-2">Press kit</div>
            <p className="text-[13px] leading-relaxed text-[--color-ink-soft]">
              Built on Next.js 16, Vercel Fluid Compute, and Gemini 2.5 Flash via the AI SDK. No database — every shopper meets the same paper, freshly printed.
            </p>
          </div>
        </aside>
      </section>

      {/* Footer rule with marquee-style tickers */}
      <footer className="mt-24 grid grid-cols-12 gap-6 border-t border-[--color-ink] pt-3">
        <div className="col-span-6 sm:col-span-3 eyebrow">EST. {new Date().getFullYear()}</div>
        <div className="col-span-6 sm:col-span-3 eyebrow text-right sm:text-left">PRINTED IN VERCEL EDITIONS</div>
        <div className="col-span-12 sm:col-span-6 eyebrow text-right">
          <span className="ornament">✦</span> SET IN FRAUNCES &amp; NEWSREADER
        </div>
      </footer>
    </main>
  );
}
