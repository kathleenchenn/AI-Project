import { randomUUID } from "crypto";
import {
  getStore,
  type Cart,
  type CartItem,
  type Conversation,
  type DiscountRule,
  type Insight,
  type Message,
  type Product,
  type Variant,
} from "./store";

// ---------- Merchants ----------

export function getMerchantBySlug(slug: string) {
  return getStore().merchants.find((m) => m.slug === slug) ?? null;
}

export function listMerchants() {
  return getStore().merchants.slice();
}

// ---------- Products ----------

export function listProducts(merchantId: string) {
  return getStore().products.filter((p) => p.merchantId === merchantId && p.status === "active");
}

export function getProduct(merchantId: string, productId: string): Product | null {
  return getStore().products.find((p) => p.id === productId && p.merchantId === merchantId) ?? null;
}

export function getVariantsForProduct(productId: string): Array<Variant & { available: number }> {
  const s = getStore();
  return s.variants
    .filter((v) => v.productId === productId)
    .map((v) => {
      const inv = s.inventory.get(v.id);
      const available = Math.max(0, (inv?.onHand ?? 0) - (inv?.reserved ?? 0));
      return { ...v, available };
    });
}

export function getVariant(variantId: string): Variant | null {
  return getStore().variants.find((v) => v.id === variantId) ?? null;
}

export function getAvailable(variantId: string): number {
  const inv = getStore().inventory.get(variantId);
  return Math.max(0, (inv?.onHand ?? 0) - (inv?.reserved ?? 0));
}

export type HydratedProduct = ReturnType<typeof hydrateProduct>;

export function hydrateProduct(p: Product) {
  const variants = getVariantsForProduct(p.id);
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    tags: p.tags,
    imageUrl: p.imageUrl,
    category: p.category,
    allergens: p.allergens,
    variants: variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      attrs: v.attrs,
      priceCents: v.priceCents,
      compareAtCents: v.compareAtCents,
      available: v.available,
    })),
  };
}

// CJK-aware tokenizer: whitespace tokens + per-character + character bigrams.
function tokenize(text: string): string[] {
  const lower = text.toLowerCase();
  const out = new Set<string>();
  for (const t of lower.split(/[\s,.;:!?，。；：！？、()\[\]{}「」『』]+/).filter(Boolean)) {
    out.add(t);
  }
  // Pull contiguous CJK runs and emit per-char + bigrams.
  const cjk = lower.match(/[㐀-鿿]+/g) ?? [];
  for (const run of cjk) {
    for (let i = 0; i < run.length; i++) {
      out.add(run[i]);
      if (i + 1 < run.length) out.add(run.slice(i, i + 2));
    }
  }
  return Array.from(out).filter((t) => t.length > 0);
}

export function searchProducts(merchantId: string, query: string, limit = 5): HydratedProduct[] {
  const all = listProducts(merchantId);
  const tokens = tokenize(query);
  if (tokens.length === 0) return all.slice(0, limit).map(hydrateProduct);

  const scored = all
    .map((p) => {
      const name = p.name.toLowerCase();
      const desc = (p.description ?? "").toLowerCase();
      const tags = p.tags.join(" ").toLowerCase();
      let score = 0;
      for (const t of tokens) {
        if (name.includes(t)) score += 3;
        if (tags.includes(t)) score += 2;
        if (desc.includes(t)) score += 1;
        // Bigrams (length 2) are stronger CJK signals than single chars.
        if (t.length >= 2) {
          if (name.includes(t)) score += 2;
          if (tags.includes(t)) score += 1;
        }
      }
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (scored.length === 0) {
    // No keyword hit — surface the FULL catalogue so the assistant can reason
    // by use-case (e.g. "latte" → recommend a dark roast that pairs with milk).
    // Returning only the first 3 made every miss look identical.
    return all.slice(0, Math.min(limit * 2, all.length)).map(hydrateProduct);
  }

  return scored.map((s) => hydrateProduct(s.p));
}

// ---------- Inventory / cart ----------

export function tryReserve(variantId: string, qty: number): { ok: true } | { ok: false; available: number } {
  const inv = getStore().inventory.get(variantId);
  if (!inv) return { ok: false, available: 0 };
  const available = Math.max(0, inv.onHand - inv.reserved);
  if (available < qty) return { ok: false, available };
  inv.reserved += qty;
  return { ok: true };
}

export function ensureConversation(merchantId: string, existingId?: string): Conversation {
  const s = getStore();
  if (existingId && s.conversations.has(existingId)) return s.conversations.get(existingId)!;
  const conv: Conversation = {
    id: randomUUID(),
    merchantId,
    customerEmail: null,
    status: "open",
    createdAt: new Date().toISOString(),
  };
  s.conversations.set(conv.id, conv);
  return conv;
}

export function ensureCart(merchantId: string, conversationId: string, existingId?: string): Cart {
  const s = getStore();
  if (existingId && s.carts.has(existingId)) {
    const c = s.carts.get(existingId)!;
    if (c.status === "open") return c;
  }
  const cart: Cart = {
    id: randomUUID(),
    conversationId,
    merchantId,
    status: "open",
  };
  s.carts.set(cart.id, cart);
  return cart;
}

export function addCartItem(cartId: string, variantId: string, qty: number): void {
  const s = getStore();
  const existing = s.cartItems.find((it) => it.cartId === cartId && it.variantId === variantId);
  if (existing) {
    existing.qty += qty;
  } else {
    s.cartItems.push({ cartId, variantId, qty });
  }
}

export function getCart(cartId: string) {
  const s = getStore();
  const items = s.cartItems
    .filter((it) => it.cartId === cartId)
    .map((it) => {
      const variant = s.variants.find((v) => v.id === it.variantId);
      const product = variant ? s.products.find((p) => p.id === variant.productId) : null;
      return {
        variantId: it.variantId,
        qty: it.qty,
        sku: variant?.sku ?? "",
        attrs: variant?.attrs ?? {},
        price: variant?.priceCents ?? 0,
        productName: product?.name ?? "",
      };
    });
  const subtotalCents = items.reduce((acc, it) => acc + it.price * it.qty, 0);
  return { items, subtotalCents };
}

export function submitOrder(cartId: string, customerEmail?: string) {
  const s = getStore();
  const cart = s.carts.get(cartId);
  if (!cart) return { ok: false as const, error: "not_found" as const };
  const cartView = getCart(cartId);
  if (cartView.items.length === 0) return { ok: false as const, error: "empty_cart" as const };

  const order = {
    id: randomUUID(),
    merchantId: cart.merchantId,
    cartId,
    subtotalCents: cartView.subtotalCents,
    discountCents: 0,
    totalCents: cartView.subtotalCents,
    status: "pending" as const,
    createdAt: new Date().toISOString(),
  };
  s.orders.push(order);
  cart.status = "submitted";
  if (customerEmail) {
    const conv = s.conversations.get(cart.conversationId);
    if (conv) conv.customerEmail = customerEmail;
  }
  return { ok: true as const, order };
}

// ---------- Discounts ----------

export function listDiscountRules(merchantId: string): DiscountRule[] {
  return getStore().discountRules.filter((r) => r.merchantId === merchantId && r.active);
}

// ---------- Conversations / messages ----------

export function persistMessage(conversationId: string, role: Message["role"], content: unknown) {
  getStore().messages.push({
    id: randomUUID(),
    conversationId,
    role,
    content,
    createdAt: new Date().toISOString(),
  });
}

export function listConversations(merchantId: string) {
  const s = getStore();
  return Array.from(s.conversations.values())
    .filter((c) => c.merchantId === merchantId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function listMessagesForMerchant(merchantId: string) {
  const s = getStore();
  const convIds = new Set(
    Array.from(s.conversations.values()).filter((c) => c.merchantId === merchantId).map((c) => c.id)
  );
  return s.messages.filter((m) => convIds.has(m.conversationId));
}

export function getConversation(conversationId: string) {
  return getStore().conversations.get(conversationId) ?? null;
}

export function setConversationStatus(conversationId: string, status: Conversation["status"]) {
  const s = getStore();
  const c = s.conversations.get(conversationId);
  if (c) c.status = status;
}

export function getMessages(conversationId: string) {
  return getStore().messages.filter((m) => m.conversationId === conversationId);
}

// ---------- RAG (keyword scoring, no embeddings) ----------

export function retrieveContext(merchantId: string, query: string, k = 6) {
  const tokens = query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  const chunks = getStore().knowledgeChunks.filter((c) => c.merchantId === merchantId);
  const scored = chunks
    .map((c) => {
      const text = c.content.toLowerCase();
      let score = 0;
      for (const t of tokens) if (text.includes(t)) score += 1;
      return { c, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
  return scored.map((s) => ({ source: s.c.kind, title: s.c.title, content: s.c.content }));
}

export function formatContext(hits: ReturnType<typeof retrieveContext>) {
  if (hits.length === 0) return "(no retrieved context)";
  return hits.map((h, i) => `[${i + 1}] (${h.source}) ${h.title}\n${h.content}`).join("\n\n");
}

// ---------- Coupons ----------

export type CouponVerifyResult =
  | {
      valid: true;
      code: string;
      discountType: "percent" | "fixed";
      value: number;
      label: string; // human-readable e.g. "15% off" or "NT$100 off"
      estimatedSavingsCents: number;
      remainingUses: number | null;
      expiresAt: string | null;
    }
  | {
      valid: false;
      code: string;
      reason: "not_found" | "inactive" | "expired" | "exhausted";
      message: string;
    };

export function listCoupons(merchantId: string) {
  return getStore().coupons.filter((c) => c.merchantId === merchantId);
}

export function verifyCoupon(merchantId: string, rawCode: string, cartSubtotalCents = 0): CouponVerifyResult {
  const code = rawCode.trim().toUpperCase();
  const found = getStore().coupons.find(
    (c) => c.merchantId === merchantId && c.code.toUpperCase() === code
  );

  if (!found) {
    return { valid: false, code, reason: "not_found", message: `找不到優惠碼「${code}」。` };
  }
  if (!found.active) {
    return { valid: false, code, reason: "inactive", message: `優惠碼「${code}」目前已停用。` };
  }
  if (found.expiresAt && new Date(found.expiresAt).getTime() < Date.now()) {
    return {
      valid: false,
      code,
      reason: "expired",
      message: `優惠碼「${code}」已於 ${new Date(found.expiresAt).toLocaleDateString("zh-Hant")} 過期。`,
    };
  }
  if (found.usageLimit !== null && found.usedCount >= found.usageLimit) {
    return { valid: false, code, reason: "exhausted", message: `優惠碼「${code}」的使用次數已達上限。` };
  }

  const estimatedSavingsCents =
    found.discountType === "percent"
      ? Math.round(cartSubtotalCents * (found.value / 100))
      : Math.min(found.value, cartSubtotalCents);

  const label =
    found.discountType === "percent"
      ? `全單 ${found.value}% 折扣`
      : `折抵 NT$${(found.value / 100).toFixed(0)}`;

  return {
    valid: true,
    code: found.code,
    discountType: found.discountType,
    value: found.value,
    label,
    estimatedSavingsCents,
    remainingUses: found.usageLimit === null ? null : found.usageLimit - found.usedCount,
    expiresAt: found.expiresAt,
  };
}

// ---------- Insights ----------

export function listInsights(merchantId: string): Insight[] {
  return getStore().insights.filter((i) => i.merchantId === merchantId).sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));
}

export function saveInsight(insight: Omit<Insight, "id">): Insight {
  const full: Insight = { ...insight, id: randomUUID() };
  getStore().insights.unshift(full);
  return full;
}

// ---------- Cart helpers used by tools ----------

export type CartItemView = ReturnType<typeof getCart>["items"][number];
export type CartView = { items: CartItemView[]; subtotalCents: number };
export type DiscountEval = {
  name: string;
  kind: string;
  applicable: boolean;
  hint?: string;
  missingCents?: number;
  valueCents?: number;
  savingsLabel?: string;
  code?: string;
};

export function evaluateDiscounts(merchantId: string, cart: CartView): DiscountEval[] {
  const rules = listDiscountRules(merchantId);
  return rules.map((r) => {
    const cfg = r.config as Record<string, unknown>;
    if (r.kind === "threshold") {
      const min = Number(cfg.min_subtotal_cents ?? 0);
      const missing = Math.max(0, min - cart.subtotalCents);
      return {
        name: r.name,
        kind: r.kind,
        applicable: missing === 0 && cart.subtotalCents > 0,
        missingCents: missing,
        hint: missing > 0 ? `Add $${(missing / 100).toFixed(2)} more to qualify.` : "Applied.",
        savingsLabel: cfg.kind === "free_shipping" ? "Free shipping" : "Discount",
      };
    }
    if (r.kind === "code") {
      const percent = Number(cfg.percent ?? 0);
      const value = Math.round((cart.subtotalCents * percent) / 100);
      return {
        name: r.name,
        kind: r.kind,
        code: cfg.code as string,
        applicable: cart.subtotalCents > 0,
        valueCents: value,
        savingsLabel: `${percent}% off`,
      };
    }
    return { name: r.name, kind: r.kind, applicable: false };
  });
}

// Re-export types
export type { Variant, Conversation, Message, CartItem, Product };
