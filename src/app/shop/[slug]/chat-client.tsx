"use client";

import { useState, useRef, useEffect } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/cn";
import { Send, ShoppingBag, Wrench, ImagePlus, X } from "lucide-react";

const SUGGESTIONS = [
  { folio: "01", text: "你們有什麼商品？" },
  { folio: "02", text: "比較淺焙與深焙的差別" },
  { folio: "03", text: "想要晚餐後喝的順口咖啡" },
  { folio: "04", text: "想要果香但不太酸的選擇" },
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
      const note = text.trim();
      const promptText = note
        ? `${note}（請先描述照片中飲品/物品的種類、色調與使用情境，再用具體的關鍵字呼叫 searchProducts 找出店內最相近的選擇。）`
        : "請先用 1–2 句描述這張照片中的飲品或物品 — 是拿鐵、美式、手沖、冰飲、還是器具？色調與情境如何？接著用具體關鍵字（例如「拿鐵 深焙 加奶」或「美式 黑咖啡 淺焙」）呼叫 searchProducts，找出店內最相近的咖啡豆。";
      sendMessage({
        role: "user",
        parts: [
          { type: "file", url: pendingImage.dataUrl, mediaType: pendingImage.mediaType },
          { type: "text", text: promptText },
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
          <div className="space-y-6">
            {messages.map((m) => (
              <Message key={m.id} message={m} />
            ))}
            {(status === "streaming" || status === "submitted") &&
              messages[messages.length - 1]?.role === "user" && (
                <div className="label pulse-soft">思考中…</div>
              )}
          </div>
        )}
        {error && (
          <div className="mt-4 border-l border-[--color-warn] bg-[--color-warn]/5 px-3 py-2 text-[12px] text-[--color-warn]">
            {error.message}
          </div>
        )}
      </div>

      <form
        className="sticky bottom-0 border-t border-[--color-rule] bg-[--color-bg]/95 py-4 backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
      >
        {pendingImage && (
          <div className="mb-3 inline-flex items-center gap-3 border border-[--color-rule] p-1.5 pr-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pendingImage.dataUrl} alt="附件" className="h-12 w-12 object-cover" />
            <span className="text-[12px] text-[--color-fg-soft]">已附上照片</span>
            <button
              type="button"
              onClick={() => setPendingImage(null)}
              className="ml-1 text-[--color-fg-faint] hover:text-[--color-fg]"
              aria-label="移除照片"
            >
              <X size={14} />
            </button>
          </div>
        )}
        <div className="flex items-center gap-3">
          <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onPickFile} />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={status === "streaming" || status === "submitted"}
            className="text-[--color-fg-soft] hover:text-[--color-fg] transition-colors disabled:opacity-30"
            aria-label="附上照片"
          >
            <ImagePlus size={18} />
          </button>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={pendingImage ? "為這張照片留言（選填）…" : "輸入問題，或附上一張照片…"}
            disabled={status === "streaming" || status === "submitted"}
            className="border-b-0"
          />
          <button
            type="submit"
            disabled={(!input.trim() && !pendingImage) || status === "streaming" || status === "submitted"}
            className="text-[--color-fg] hover:text-[--color-fg-soft] transition-colors disabled:opacity-30"
            aria-label="送出"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="mt-2 pl-7 text-[11px] text-[--color-fg-faint]">
          提示：傳一張咖啡袋、場景或截圖，助理會在貨架上找出最相近的選擇。
        </p>
      </form>
    </div>
  );
}

function Empty({ onPick }: { onPick: (s: string) => void }) {
  return (
    <div className="flex h-full flex-col gap-12 py-12">
      <div className="fade-up">
        <div className="label">店主留言</div>
        <h2 className="mt-3 text-[clamp(1.8rem,4vw,2.6rem)] font-extralight leading-[1.25] tracking-tight">
          請坐。<br />
          告訴我你想要什麼 —<br />
          <span className="text-[--color-fg-faint]">一種風味、一個時段，或要送給某個人。</span>
        </h2>
        <p className="mt-5 max-w-[34rem] text-[14px] leading-relaxed text-[--color-fg-soft]">
          也可以傳一張照片 — 無論是咖啡袋、場景、甚至截圖。我會在貨架上找出相近的選擇。
        </p>
      </div>

      <div className="fade-up" style={{ animationDelay: "120ms" }}>
        <div className="label mb-3">不妨從這幾個問題開始</div>
        <ol className="divide-y divide-[--color-rule] border-y border-[--color-rule]">
          {SUGGESTIONS.map((s) => (
            <li key={s.text}>
              <button
                onClick={() => onPick(s.text)}
                className="group flex w-full items-baseline gap-4 py-3.5 text-left transition-colors hover:bg-[--color-hover]"
              >
                <span className="label num w-8 shrink-0">{s.folio}</span>
                <span className="text-[15px] text-[--color-fg]">{s.text}</span>
                <span className="ml-auto label opacity-0 transition-opacity group-hover:opacity-100">
                  詢問 →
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
    <div className={isUser ? "flex justify-end fade-up" : "fade-up"}>
      <div className={isUser ? "max-w-[85%] space-y-1.5" : "max-w-full space-y-3"}>
        <div className="label">{isUser ? "—  你" : "—  助理"}</div>
        {message.parts.map((part, i) => {
          if (part.type === "text") {
            return (
              <div
                key={i}
                className={
                  isUser
                    ? "border-r border-[--color-fg] pr-3 py-1 text-[15px] leading-snug text-[--color-fg]"
                    : "prose prose-sm max-w-none text-[14.5px] leading-[1.85] text-[--color-fg] dark:prose-invert prose-strong:font-medium prose-li:my-0.5"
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
                alt="附件"
                className="ml-auto block max-w-[180px] border border-[--color-rule]"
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
      <div className="flex items-center gap-2 border-l border-[--color-rule] bg-[--color-hover] px-3 py-1.5 label">
        <Wrench size={11} className="shrink-0" />
        <span className="pulse-soft">{labelFor(name)}</span>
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
      <Badge variant={v.inStock ? "ok" : "warn"}>
        {v.sku} · {v.inStock ? `尚餘 ${v.available}` : "售罄"}
      </Badge>
    );
  }

  if (name === "addToCart") {
    const v = out as { ok?: boolean; addedQty?: number; error?: string; available?: number };
    if (v.error === "out_of_stock") {
      return <Badge variant="warn">庫存不足 — 僅剩 {v.available}</Badge>;
    }
    return (
      <div className="inline-flex items-center gap-2 border-l border-[--color-ok] bg-[--color-ok]/5 px-3 py-1.5 label">
        <ShoppingBag size={12} /> 已加入 {v.addedQty} 件至購物車
      </div>
    );
  }

  if (name === "getApplicableDiscounts") {
    const v = out as { rules?: Array<{ name: string; applicable: boolean; hint?: string; code?: string }> };
    if (!v.rules) return null;
    return (
      <div className="border-l border-[--color-rule] pl-3 space-y-1.5">
        {v.rules.map((r, i) => (
          <div key={i} className="flex items-center gap-2 text-[13px]">
            <Badge variant={r.applicable ? "ok" : "outline"}>{r.applicable ? "✓" : "·"}</Badge>
            <span>
              <span>{r.name}</span>
              {r.code && <span className="ml-1 num text-[10px] text-[--color-fg-faint]">{r.code}</span>}
              {r.hint && <span className="ml-2 text-[--color-fg-faint]">— {r.hint}</span>}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (name === "verifyCoupon") {
    const v = out as
      | {
          valid: true;
          code: string;
          label: string;
          estimatedSavingsCents: number;
          remainingUses: number | null;
          expiresAt: string | null;
        }
      | { valid: false; code: string; reason: string; message: string };
    if (v.valid) {
      return (
        <div className="border border-[--color-ok] bg-[--color-ok]/5 p-3">
          <div className="flex items-center gap-2 label">
            <Badge variant="ok">優惠碼有效</Badge>
            <span className="num">{v.code}</span>
          </div>
          <div className="mt-2 text-[14px]">
            {v.label}
            {v.estimatedSavingsCents > 0 && (
              <span className="ml-2 text-[--color-fg-soft]">
                預估折抵 {formatPrice(v.estimatedSavingsCents)}
              </span>
            )}
          </div>
          <div className="mt-1 label num">
            {v.expiresAt && <span>到期 {new Date(v.expiresAt).toLocaleDateString("zh-Hant")}</span>}
            {v.remainingUses !== null && (
              <span className="ml-3">剩餘 {v.remainingUses} 次</span>
            )}
          </div>
        </div>
      );
    }
    return (
      <div className="border border-[--color-warn] bg-[--color-warn]/5 p-3 text-[13px] text-[--color-warn]">
        <Badge variant="warn">優惠碼無效</Badge>
        <span className="ml-2">{v.message}</span>
      </div>
    );
  }

  if (name === "createOrder") {
    const v = out as { ok?: boolean; orderId?: string; totalCents?: number; error?: string };
    if (v.error) return <Badge variant="warn">{v.error === "empty_cart" ? "購物車是空的" : v.error}</Badge>;
    return (
      <div className="border border-[--color-fg] p-4">
        <div className="label">訂單收據</div>
        <div className="mt-2 text-[15px]">訂單已成立。</div>
        <div className="mt-3 flex items-center justify-between label num">
          <span>編號 {v.orderId?.slice(0, 8)}</span>
          <span>金額 · {formatPrice(v.totalCents ?? 0)}</span>
        </div>
      </div>
    );
  }

  return null;
}

function labelFor(name: string) {
  switch (name) {
    case "searchProducts": return "搜尋商品中";
    case "getProduct": return "讀取商品中";
    case "checkInventory": return "確認庫存中";
    case "compareProducts": return "比較中";
    case "addToCart": return "加入購物車中";
    case "viewCart": return "讀取購物車中";
    case "createOrder": return "下單中";
    case "getApplicableDiscounts": return "查詢優惠中";
    case "verifyCoupon": return "驗證優惠碼中";
    case "requestHumanHandoff": return "聯繫專員中";
    default: return name;
  }
}

type ProductOut = {
  id: string;
  name: string;
  description: string | null;
  tags: string[];
  imageUrl: string | null;
  category?: string;
  allergens?: string[];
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
    <div className="group overflow-hidden border border-[--color-rule] bg-[--color-bg] transition-colors hover:border-[--color-fg]">
      {product.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-32 w-full object-cover grayscale-[0.15] transition-transform duration-700 group-hover:scale-[1.02]"
        />
      )}
      <div className="p-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-[15px] font-normal">{product.name}</div>
          {!anyStock && <Badge variant="warn">售罄</Badge>}
        </div>
        {product.description && (
          <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[--color-fg-faint]">
            {product.description}
          </p>
        )}
        {product.allergens && product.allergens.length > 0 && (
          <p className="mt-1.5 text-[11px] text-[--color-warn]">
            過敏原：{product.allergens.join("、")}
          </p>
        )}
        <div className="mt-3 flex items-end justify-between border-t border-[--color-rule] pt-2">
          <div className="flex flex-wrap gap-1">
            {product.tags.slice(0, 2).map((t) => (
              <Badge key={t} variant="outline">{t}</Badge>
            ))}
          </div>
          <div className="text-right">
            <div className="label">起價</div>
            <div className="num text-[13px] text-[--color-fg]">{formatPrice(minPrice)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
