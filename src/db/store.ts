// In-memory data store used when DATABASE_URL is not set (demo mode).
// State lives in-process: Vercel Fluid Compute reuses instances within a region,
// so a single visitor sees consistent state during a session. Cold starts reset.

import { randomUUID } from "crypto";

export type Merchant = {
  id: string;
  slug: string;
  name: string;
  brandVoice: string | null;
};

export type Product = {
  id: string;
  merchantId: string;
  name: string;
  description: string | null;
  tags: string[];
  status: "active" | "draft" | "archived";
  imageUrl: string | null;
  createdAt: string;
};

export type Variant = {
  id: string;
  productId: string;
  sku: string;
  attrs: Record<string, string>;
  priceCents: number;
  compareAtCents: number | null;
};

export type InventoryRow = {
  variantId: string;
  onHand: number;
  reserved: number;
};

export type DiscountRule = {
  id: string;
  merchantId: string;
  name: string;
  kind: "threshold" | "code" | "bundle" | "first_purchase";
  config: Record<string, unknown>;
  active: boolean;
};

export type KnowledgeChunk = {
  id: string;
  merchantId: string;
  docId: string;
  title: string;
  kind: string;
  content: string;
};

export type Conversation = {
  id: string;
  merchantId: string;
  customerEmail: string | null;
  status: "open" | "handed_off" | "closed";
  createdAt: string;
};

export type Message = {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "tool" | "system";
  content: unknown;
  createdAt: string;
};

export type Cart = {
  id: string;
  conversationId: string;
  merchantId: string;
  status: "open" | "submitted" | "abandoned";
};

export type CartItem = {
  cartId: string;
  variantId: string;
  qty: number;
};

export type Order = {
  id: string;
  merchantId: string;
  cartId: string;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  status: "pending" | "confirmed" | "cancelled";
  createdAt: string;
};

export type Insight = {
  id: string;
  merchantId: string;
  generatedAt: string;
  rangeStart: string;
  rangeEnd: string;
  conversationCount: number;
  summary: string; // markdown
  payload: unknown; // structured data
};

class Store {
  merchants: Merchant[] = [];
  products: Product[] = [];
  variants: Variant[] = [];
  inventory: Map<string, InventoryRow> = new Map();
  discountRules: DiscountRule[] = [];
  knowledgeChunks: KnowledgeChunk[] = [];
  conversations: Map<string, Conversation> = new Map();
  messages: Message[] = [];
  carts: Map<string, Cart> = new Map();
  cartItems: CartItem[] = [];
  orders: Order[] = [];
  insights: Insight[] = [];

  constructor() {
    this.seed();
  }

  private seed() {
    const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
    const merchant: Merchant = {
      id: "11111111-1111-1111-1111-111111111111",
      slug,
      name: "Demo Coffee Co.",
      brandVoice:
        "Warm, knowledgeable, never pushy. Loves a good origin story. Avoids hype words like 'amazing' or 'incredible'.",
    };
    this.merchants.push(merchant);

    const seedProducts: Array<{
      name: string;
      description: string;
      tags: string[];
      imageUrl?: string;
      variants: Array<{ sku: string; attrs: Record<string, string>; price: number; onHand: number }>;
    }> = [
      {
        name: "Sunrise Blend",
        description:
          "A bright, citrusy light roast with notes of orange peel and honey. Single-origin Ethiopia Yirgacheffe.",
        tags: ["light-roast", "single-origin", "ethiopia", "fruity"],
        imageUrl: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=400",
        variants: [
          { sku: "SUN-250", attrs: { size: "250g" }, price: 1800, onHand: 40 },
          { sku: "SUN-1KG", attrs: { size: "1kg" }, price: 6200, onHand: 12 },
        ],
      },
      {
        name: "Midnight Roast",
        description:
          "Deep, smoky dark roast with cocoa and toasted walnut. Blend of Sumatra and Brazil. Pairs well with milk.",
        tags: ["dark-roast", "blend", "chocolatey", "bold"],
        imageUrl: "https://images.unsplash.com/photo-1497636577773-f1231844b336?w=400",
        variants: [
          { sku: "MID-250", attrs: { size: "250g" }, price: 1700, onHand: 0 },
          { sku: "MID-1KG", attrs: { size: "1kg" }, price: 5800, onHand: 8 },
        ],
      },
      {
        name: "Decaf Daydream",
        description:
          "Swiss-water decaffeinated medium roast. Smooth, balanced, with caramel sweetness. Great after dinner.",
        tags: ["decaf", "medium-roast", "smooth"],
        imageUrl: "https://images.unsplash.com/photo-1442550528053-c431ecb55509?w=400",
        variants: [{ sku: "DEC-250", attrs: { size: "250g" }, price: 1900, onHand: 25 }],
      },
      {
        name: "Cold Brew Concentrate",
        description:
          "Slow-steeped 18-hour cold brew, 2x strength. Just add water or milk over ice. Made fresh weekly.",
        tags: ["cold-brew", "ready-to-drink", "summer"],
        imageUrl: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=400",
        variants: [
          { sku: "CB-500", attrs: { size: "500ml" }, price: 1400, onHand: 30 },
          { sku: "CB-1L", attrs: { size: "1L" }, price: 2400, onHand: 18 },
        ],
      },
      {
        name: "Glass Pour-Over Kit",
        description:
          "Hand-blown glass dripper, server, and reusable steel filter. Everything you need for a clean, bright cup.",
        tags: ["gear", "pour-over", "gift"],
        imageUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400",
        variants: [{ sku: "POK-V60", attrs: { kit: "V60" }, price: 4200, onHand: 6 }],
      },
    ];

    for (const p of seedProducts) {
      const product: Product = {
        id: randomUUID(),
        merchantId: merchant.id,
        name: p.name,
        description: p.description,
        tags: p.tags,
        status: "active",
        imageUrl: p.imageUrl ?? null,
        createdAt: new Date().toISOString(),
      };
      this.products.push(product);

      for (const v of p.variants) {
        const variant: Variant = {
          id: randomUUID(),
          productId: product.id,
          sku: v.sku,
          attrs: v.attrs,
          priceCents: v.price,
          compareAtCents: null,
        };
        this.variants.push(variant);
        this.inventory.set(variant.id, { variantId: variant.id, onHand: v.onHand, reserved: 0 });
      }

      this.knowledgeChunks.push({
        id: randomUUID(),
        merchantId: merchant.id,
        docId: product.id, // reusing for simplicity in mock
        title: product.name,
        kind: "product",
        content: `${product.name}\n${product.description}\nTags: ${product.tags.join(", ")}`,
      });
    }

    this.discountRules.push(
      {
        id: randomUUID(),
        merchantId: merchant.id,
        name: "Free shipping over $50",
        kind: "threshold",
        config: { min_subtotal_cents: 5000, kind: "free_shipping" },
        active: true,
      },
      {
        id: randomUUID(),
        merchantId: merchant.id,
        name: "FIRST10 — 10% off first order",
        kind: "code",
        config: { code: "FIRST10", percent: 10 },
        active: true,
      }
    );

    const kbDocs = [
      {
        title: "Shipping policy",
        kind: "policy",
        content:
          "We ship within 1 business day from Portland, OR. Standard shipping is $6 flat or free on orders over $50. International shipping available to Canada, UK, and EU.",
      },
      {
        title: "Returns policy",
        kind: "policy",
        content:
          "If your beans aren't what you hoped for, email us within 14 days for a full refund or replacement. No need to ship them back — we trust you.",
      },
      {
        title: "Our story",
        kind: "brand",
        content:
          "Demo Coffee Co. was started in 2018 by two siblings who got obsessed with single-origin lots while traveling Ethiopia. We roast in small batches every Tuesday and ship within 24 hours.",
      },
      {
        title: "Brewing FAQ",
        kind: "faq",
        content:
          "We recommend a 1:16 ratio (60g beans per liter of water) for pour-over. For French press, use coarser grind and a 4-minute steep. Espresso lovers: try Midnight Roast at 18g in / 36g out / 28s.",
      },
    ];

    for (const d of kbDocs) {
      this.knowledgeChunks.push({
        id: randomUUID(),
        merchantId: merchant.id,
        docId: randomUUID(),
        title: d.title,
        kind: d.kind,
        content: d.content,
      });
    }

    // Pre-seed a few sample conversations to make the Insights page meaningful immediately.
    const sampleChats: Array<{ status: Conversation["status"]; turns: Array<{ role: Message["role"]; text: string }> }> = [
      {
        status: "closed",
        turns: [
          { role: "user", text: "Do you have any sage green colored bags? I love that color." },
          { role: "assistant", text: "We don't currently offer sage green packaging. Our bags are all kraft brown. I'll pass this along to the team!" },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "Why is shipping $6? That seems high for just a bag of coffee." },
          { role: "assistant", text: "Standard shipping is $6 — but it's free on orders over $50. Want me to suggest a few options to qualify?" },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "Can I get something fruity but not too acidic?" },
          { role: "assistant", text: "Sunrise Blend has bright orange peel notes but a soft honeyed finish — not sharp. Want to try the 250g?" },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "Looking for a sage green sweater for fall" },
          { role: "assistant", text: "I'm a coffee assistant, not apparel — but if you're brewing while wearing one, may I suggest Midnight Roast?" },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "Do you ship to Australia?" },
          { role: "assistant", text: "Right now we ship to Canada, UK, and EU. Not Australia yet — I'll note the interest." },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "Honestly your product descriptions are confusing. What does 'single-origin' mean?" },
          { role: "assistant", text: "Fair! Single-origin means all the beans come from one farm or region — so the flavor reflects that specific place. Happy to clarify anywhere else." },
        ],
      },
    ];

    for (const chat of sampleChats) {
      const conv: Conversation = {
        id: randomUUID(),
        merchantId: merchant.id,
        customerEmail: null,
        status: chat.status,
        createdAt: new Date(Date.now() - Math.random() * 6 * 24 * 3600 * 1000).toISOString(),
      };
      this.conversations.set(conv.id, conv);
      for (const t of chat.turns) {
        this.messages.push({
          id: randomUUID(),
          conversationId: conv.id,
          role: t.role,
          content: { text: t.text },
          createdAt: conv.createdAt,
        });
      }
    }
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __projectAiStore: Store | undefined;
}

export function getStore(): Store {
  if (!globalThis.__projectAiStore) {
    globalThis.__projectAiStore = new Store();
  }
  return globalThis.__projectAiStore;
}

export const isMockMode = () => !process.env.DATABASE_URL;
