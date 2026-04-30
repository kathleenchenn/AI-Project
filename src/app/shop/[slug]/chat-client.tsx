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
  "What do you sell?",
  "Compare your light and dark roast",
  "I want a smooth coffee for after dinner",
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
                <div className="text-xs text-[--color-muted-fg] shimmer">thinking…</div>
              )}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-[--radius-md] border border-[--color-danger]/40 bg-[--color-danger]/10 px-3 py-2 text-xs text-[--color-danger]">
            {error.message}
          </div>
        )}
      </div>

      <form
        className="sticky bottom-0 border-t border-[--color-border] bg-[--color-bg]/90 py-3 backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
      >
        {pendingImage && (
          <div className="mb-2 inline-flex items-center gap-2 rounded-[--radius-md] border border-[--color-border] p-1.5 pr-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pendingImage.dataUrl} alt="attached" className="h-10 w-10 rounded object-cover" />
            <span className="text-xs text-[--color-muted-fg]">Image attached</span>
            <button
              type="button"
              onClick={() => setPendingImage(null)}
              className="ml-1 rounded-full p-0.5 hover:bg-[--color-muted]"
              aria-label="remove image"
            >
              <X size={12} />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onPickFile} />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            disabled={status === "streaming" || status === "submitted"}
            aria-label="attach image"
          >
            <ImagePlus size={16} />
          </Button>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={pendingImage ? "Add a note (optional)…" : "Ask about products, fit, shipping, deals…"}
            disabled={status === "streaming" || status === "submitted"}
          />
          <Button
            type="submit"
            disabled={(!input.trim() && !pendingImage) || status === "streaming" || status === "submitted"}
            size="icon"
          >
            <Send size={16} />
          </Button>
        </div>
        <p className="mt-1.5 text-[10px] text-[--color-muted-fg]">
          Tip: drop a photo of a coffee bag or a screenshot — the assistant will find a match.
        </p>
      </form>
    </div>
  );
}

function Empty({ onPick }: { onPick: (s: string) => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 py-16 text-center">
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">How can I help?</h2>
        <p className="text-sm text-[--color-muted-fg]">
          Ask about products, compare options, or send a photo of something you like.
        </p>
      </div>
      <div className="flex w-full flex-col gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onPick(s)}
            className="rounded-[--radius-md] border border-[--color-border] px-4 py-3 text-left text-sm transition-colors hover:bg-[--color-muted]"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function Message({ message }: { message: ReturnType<typeof useChat>["messages"][number] }) {
  const isUser = message.role === "user";
  return (
    <div className={isUser ? "flex justify-end" : "fade-in"}>
      <div className={isUser ? "max-w-[85%] space-y-1.5" : "max-w-full space-y-3"}>
        {message.parts.map((part, i) => {
          if (part.type === "text") {
            return (
              <div
                key={i}
                className={
                  isUser
                    ? "rounded-[--radius-lg] bg-[--color-muted] px-4 py-2 text-sm"
                    : "prose prose-sm max-w-none text-sm leading-relaxed dark:prose-invert"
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
              <img key={i} src={url} alt="attached" className="ml-auto block max-w-[200px] rounded-[--radius-md] border border-[--color-border]" />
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
      <div className="flex items-center gap-2 rounded-[--radius-md] border border-[--color-border] bg-[--color-muted] px-3 py-2 text-xs text-[--color-muted-fg]">
        <Wrench size={12} className="shrink-0" />
        <span className="shimmer">{labelFor(name)}…</span>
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
      <Badge variant={v.inStock ? "accent" : "danger"}>
        {v.sku} · {v.inStock ? `${v.available} in stock` : "out of stock"}
      </Badge>
    );
  }

  if (name === "addToCart") {
    const v = out as { ok?: boolean; addedQty?: number; error?: string; available?: number };
    if (v.error === "out_of_stock") {
      return <Badge variant="danger">Out of stock — only {v.available} left</Badge>;
    }
    return (
      <div className="inline-flex items-center gap-2 rounded-[--radius-md] bg-[--color-accent]/10 px-3 py-2 text-xs text-[--color-accent]">
        <ShoppingBag size={12} /> Added {v.addedQty} to cart
      </div>
    );
  }

  if (name === "getApplicableDiscounts") {
    const v = out as { rules?: Array<{ name: string; applicable: boolean; hint?: string; code?: string }> };
    if (!v.rules) return null;
    return (
      <div className="space-y-1">
        {v.rules.map((r, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <Badge variant={r.applicable ? "accent" : "muted"}>{r.applicable ? "✓" : "·"}</Badge>
            <span>
              <span className="font-medium">{r.name}</span>
              {r.code && <span className="ml-1 font-mono text-[--color-muted-fg]">({r.code})</span>}
              {r.hint && <span className="ml-2 text-[--color-muted-fg]">{r.hint}</span>}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (name === "createOrder") {
    const v = out as { ok?: boolean; orderId?: string; totalCents?: number; error?: string };
    if (v.error) return <Badge variant="danger">{v.error}</Badge>;
    return (
      <div className="rounded-[--radius-md] border border-[--color-accent]/40 bg-[--color-accent]/10 p-3 text-xs">
        Order placed · <span className="font-mono">{v.orderId?.slice(0, 8)}</span> · total {formatPrice(v.totalCents ?? 0)}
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
    <div className="overflow-hidden rounded-[--radius-md] border border-[--color-border]">
      {product.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.imageUrl} alt={product.name} className="h-32 w-full object-cover" />
      )}
      <div className="p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-medium">{product.name}</span>
              {!anyStock && <Badge variant="muted">sold out</Badge>}
            </div>
            {product.description && (
              <p className="mt-1 line-clamp-2 text-xs text-[--color-muted-fg]">{product.description}</p>
            )}
            <div className="mt-2 flex flex-wrap gap-1">
              {product.tags.slice(0, 3).map((t) => (
                <Badge key={t} variant="muted">{t}</Badge>
              ))}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-sm font-medium">from {formatPrice(minPrice)}</div>
            <div className="mt-1 text-xs text-[--color-muted-fg]">
              {product.variants.length} option{product.variants.length === 1 ? "" : "s"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
