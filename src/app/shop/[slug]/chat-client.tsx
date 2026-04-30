"use client";

import { useState, useRef, useEffect } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/cn";
import { Send, ShoppingBag, Wrench, ImagePlus, X } from "lucide-react";

const SUGGESTIONS = [
  { folio: "01", text: "What do you sell?" },
  { folio: "02", text: "Compare your light and dark roast" },
  { folio: "03", text: "Something smooth for after dinner" },
  { folio: "04", text: "Anything fruity but not too acidic?" },
];

export function ChatClient({ slug }: { slug: string }) {
  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState<{ dataUrl: string; mediaType: string } | null>(null);
  const idsRef = useRef<{ conversationId?: string; cartId?: string }>({});
  const scrollerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: `/api/shop/${slug}/chat`,
      prepareSendMessagesRequest: ({ messages }) => ({
        body: { messages, ...idsRef.current },
      }),
      fetch: async (input, init) => {
        const res = await fetch(input, init);
        const cid = res.headers.get("x-conversation-id");
        const carId = res.headers.get("x-cart-id");
        if (cid) idsRef.current.conversationId = cid;
        if (carId) idsRef.current.cartId = carId;
        return res;
      },
    }),
  });

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  function submit(text: string) {
    if (!text.trim() && !pendingImage) return;
    if (pendingImage) {
      sendMessage({
        role: "user",
        parts: [
          { type: "file", url: pendingImage.dataUrl, mediaType: pendingImage.mediaType },
          { type: "text", text: text.trim() || "What in your store looks closest to this?" },
        ],
      });
      setPendingImage(null);
    } else {
      sendMessage({ text });
    }
    setInput("");
  }

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPendingImage({ dataUrl: reader.result as string, mediaType: f.type || "image/jpeg" });
    };
    reader.readAsDataURL(f);
    e.target.value = "";
  }

  return (
    <div className="flex flex-1 flex-col">
      <div ref={scrollerRef} className="flex-1 overflow-y-auto py-6">
        {messages.length === 0 ? (
          <Empty onPick={(s) => submit(s)} />
        ) : (
          <div className="space-y-5">
            {messages.map((m) => (
              <Message key={m.id} message={m} />
            ))}
            {(status === "streaming" || status === "submitted") &&
              messages[messages.length - 1]?.role === "user" && (
                <div className="font-display italic text-[--color-ink-faint] ink-blink">
                  pondering<span className="ornament">…</span>
                </div>
              )}
          </div>
        )}
        {error && (
          <div className="mt-4 border-l-2 border-[--color-warn] bg-[--color-warn]/5 px-3 py-2 text-[12px] italic text-[--color-warn]">
            {error.message}
          </div>
        )}
      </div>

      <form
        className="sticky bottom-0 border-t border-[--color-ink] bg-[--color-paper]/95 py-4 backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
      >
        {pendingImage && (
          <div className="mb-3 inline-flex items-center gap-3 border border-[--color-rule] bg-[--color-paper-deep]/40 p-1.5 pr-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pendingImage.dataUrl} alt="attached" className="h-12 w-12 object-cover" />
            <span className="font-display italic text-[13px]">Plate attached</span>
            <button
              type="button"
              onClick={() => setPendingImage(null)}
              className="ml-1 text-[--color-ink-faint] hover:text-[--color-ink]"
              aria-label="remove image"
            >
              <X size={14} />
            </button>
          </div>
        )}
        <div className="flex items-center gap-3">
          <span className="folio text-[--color-accent]">¶</span>
          <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onPickFile} />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={status === "streaming" || status === "submitted"}
            className="text-[--color-ink-soft] hover:text-[--color-accent] transition-colors disabled:opacity-30"
            aria-label="attach image"
          >
            <ImagePlus size={18} />
          </button>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={pendingImage ? "A note for the photograph…" : "Type a question, or attach a photograph…"}
            disabled={status === "streaming" || status === "submitted"}
            className="border-b-0"
          />
          <button
            type="submit"
            disabled={(!input.trim() && !pendingImage) || status === "streaming" || status === "submitted"}
            className="text-[--color-ink] hover:text-[--color-accent] transition-colors disabled:opacity-30"
            aria-label="send"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="mt-2 pl-7 text-[11px] italic text-[--color-ink-faint]">
          <span className="ornament">☞</span> drop a photograph of any bag or scene — the assistant will look for a kindred spirit on the shelf.
        </p>
      </form>
    </div>
  );
}

function Empty({ onPick }: { onPick: (s: string) => void }) {
  return (
    <div className="flex h-full flex-col gap-10 py-12">
      <div className="rise">
        <div className="eyebrow">A note from the host</div>
        <h2 className="mt-3 font-display text-[clamp(2.4rem,5vw,3.6rem)] font-light leading-[0.95] tracking-tight">
          Pull up a chair.<br />
          <span className="font-display-soft italic text-[--color-accent]">Tell me what you&apos;re after</span> —
          a flavour, a hour of day, a person to gift.
        </h2>
        <p className="mt-5 max-w-[34rem] text-[14px] leading-relaxed italic text-[--color-ink-soft]">
          Or send a photograph of a bag, a scene, even a screenshot. I&apos;ll look on the shelf for something kindred.
        </p>
      </div>

      <div className="rise" style={{ animationDelay: "180ms" }}>
        <div className="folio mb-3">A FEW WAYS TO BEGIN</div>
        <ol className="divide-y divide-[--color-rule] border-y border-[--color-rule]">
          {SUGGESTIONS.map((s) => (
            <li key={s.text}>
              <button
                onClick={() => onPick(s.text)}
                className="group flex w-full items-baseline gap-4 py-3.5 text-left transition-colors hover:bg-[--color-paper-deep]/50"
              >
                <span className="folio w-8 shrink-0 text-[--color-accent]">{s.folio}</span>
                <span className="font-display italic text-[19px] text-[--color-ink] group-hover:text-[--color-accent] transition-colors">
                  &ldquo;{s.text}&rdquo;
                </span>
                <span className="ml-auto folio opacity-0 group-hover:opacity-100 transition-opacity">
                  ask →
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Message({ message }: { message: ReturnType<typeof useChat>["messages"][number] }) {
  const isUser = message.role === "user";
  return (
    <div className={isUser ? "flex justify-end rise" : "rise"}>
      <div className={isUser ? "max-w-[85%] space-y-1.5 text-right" : "max-w-full space-y-3"}>
        {isUser && (
          <div className="folio mb-1 text-[--color-ink-faint]">— you</div>
        )}
        {!isUser && (
          <div className="folio mb-1 text-[--color-accent]">
            <span className="ornament">☞</span> the host
          </div>
        )}
        {message.parts.map((part, i) => {
          if (part.type === "text") {
            return (
              <div
                key={i}
                className={
                  isUser
                    ? "border-r-2 border-[--color-accent] pr-3 py-1 font-display italic text-[18px] leading-snug text-[--color-ink]"
                    : "prose prose-sm max-w-none font-body text-[15px] leading-[1.7] text-[--color-ink] dark:prose-invert prose-headings:font-display prose-headings:italic prose-em:font-display prose-em:italic prose-em:text-[--color-accent] prose-strong:font-medium prose-li:my-0.5"
                }
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{(part as { text: string }).text}</ReactMarkdown>
              </div>
            );
          }
          if (part.type === "file" && isUser) {
            const url = (part as { url?: string }).url;
            return url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={url}
                alt="attached"
                className="ml-auto block max-w-[180px] border border-[--color-rule] sepia-[0.05]"
              />
            ) : null;
          }
          if (part.type.startsWith("tool-")) {
            return <ToolPart key={i} part={part as ToolPartLike} />;
          }
          return null;
        })}
      </div>
    </div>
  );
}

type ToolPartLike = {
  type: string;
  toolName?: string;
  state?: string;
  input?: unknown;
  output?: unknown;
};

function ToolPart({ part }: { part: ToolPartLike }) {
  const name = part.toolName ?? part.type.replace("tool-", "");
  const state = part.state ?? "input-available";
  const isDone = state === "output-available";

  if (!isDone) {
    return (
      <div className="flex items-center gap-2 border-l-2 border-[--color-accent]/40 bg-[--color-paper-deep]/30 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[--color-ink-faint]">
        <Wrench size={11} className="shrink-0" />
        <span className="ink-blink">{labelFor(name)}</span>
      </div>
    );
  }

  const out = part.output as unknown;

  if (name === "searchProducts" || name === "getProduct" || name === "compareProducts") {
    const products = Array.isArray(out)
      ? (out as ProductOut[])
      : isCompare(out)
        ? [out.a, out.b]
        : isProduct(out)
          ? [out]
          : [];
    if (products.length === 0) return null;
    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    );
  }

  if (name === "checkInventory") {
    const v = out as { available?: number; sku?: string; inStock?: boolean; error?: string };
    if (v.error) return null;
    return (
      <Badge variant={v.inStock ? "leaf" : "warn"}>
        {v.sku} · {v.inStock ? `${v.available} on hand` : "sold out"}
      </Badge>
    );
  }

  if (name === "addToCart") {
    const v = out as { ok?: boolean; addedQty?: number; error?: string; available?: number };
    if (v.error === "out_of_stock") {
      return <Badge variant="warn">Sold out — only {v.available} remain</Badge>;
    }
    return (
      <div className="inline-flex items-center gap-2 border-l-2 border-[--color-leaf] bg-[--color-leaf]/10 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[--color-leaf]">
        <ShoppingBag size={12} /> {v.addedQty} added to your basket
      </div>
    );
  }

  if (name === "getApplicableDiscounts") {
    const v = out as { rules?: Array<{ name: string; applicable: boolean; hint?: string; code?: string }> };
    if (!v.rules) return null;
    return (
      <div className="border-l-2 border-[--color-accent]/40 pl-3 space-y-1.5">
        {v.rules.map((r, i) => (
          <div key={i} className="flex items-center gap-2 text-[13px]">
            <Badge variant={r.applicable ? "leaf" : "paper"}>{r.applicable ? "✓" : "·"}</Badge>
            <span>
              <span className="font-display italic">{r.name}</span>
              {r.code && <span className="ml-1 font-mono text-[10px] text-[--color-ink-faint]">{r.code}</span>}
              {r.hint && <span className="ml-2 italic text-[--color-ink-faint]">— {r.hint}</span>}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (name === "createOrder") {
    const v = out as { ok?: boolean; orderId?: string; totalCents?: number; error?: string };
    if (v.error) return <Badge variant="warn">{v.error}</Badge>;
    return (
      <div className="border border-[--color-accent]/40 bg-[--color-accent]/5 p-4">
        <div className="eyebrow text-[--color-accent]">A receipt</div>
        <div className="mt-2 font-display italic text-[18px]">Order placed.</div>
        <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[--color-ink-faint]">
          <span>№ {v.orderId?.slice(0, 8)}</span>
          <span>total · {formatPrice(v.totalCents ?? 0)}</span>
        </div>
      </div>
    );
  }

  return null;
}

function labelFor(name: string) {
  switch (name) {
    case "searchProducts": return "Searching catalog";
    case "getProduct": return "Loading product";
    case "checkInventory": return "Checking stock";
    case "compareProducts": return "Comparing";
    case "addToCart": return "Adding to cart";
    case "viewCart": return "Reading cart";
    case "createOrder": return "Placing order";
    case "getApplicableDiscounts": return "Checking deals";
    case "requestHumanHandoff": return "Pinging a human";
    default: return name;
  }
}

type ProductOut = {
  id: string;
  name: string;
  description: string | null;
  tags: string[];
  imageUrl: string | null;
  variants: Array<{
    id: string;
    sku: string;
    attrs: Record<string, string> | null;
    priceCents: number;
    available: number;
  }>;
};

function isProduct(x: unknown): x is ProductOut {
  return typeof x === "object" && x !== null && "name" in x && "variants" in x;
}
function isCompare(x: unknown): x is { a: ProductOut; b: ProductOut } {
  return typeof x === "object" && x !== null && "a" in x && "b" in x;
}

function ProductCard({ product }: { product: ProductOut }) {
  const minPrice = Math.min(...product.variants.map((v) => v.priceCents));
  const anyStock = product.variants.some((v) => v.available > 0);
  return (
    <div className="group overflow-hidden border border-[--color-rule] bg-[--color-paper-deep]/30 transition-colors hover:border-[--color-ink]">
      {product.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-36 w-full object-cover sepia-[0.08] transition-transform duration-700 group-hover:scale-[1.02]"
        />
      )}
      <div className="p-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="font-display text-[20px] italic leading-tight">{product.name}</div>
          {!anyStock && <Badge variant="warn">sold out</Badge>}
        </div>
        {product.description && (
          <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed italic text-[--color-ink-faint]">
            {product.description}
          </p>
        )}
        <div className="mt-3 flex items-end justify-between border-t border-[--color-rule] pt-2">
          <div className="flex flex-wrap gap-1">
            {product.tags.slice(0, 2).map((t) => (
              <Badge key={t} variant="paper">{t}</Badge>
            ))}
          </div>
          <div className="text-right">
            <div className="folio">from</div>
            <div className="font-mono text-[13px] text-[--color-ink]">{formatPrice(minPrice)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
