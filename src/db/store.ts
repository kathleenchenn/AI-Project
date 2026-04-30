// In-memory data store. State lives in-process and resets on cold start.

import { randomUUID } from "crypto";

export type Merchant = {
  id: string;
  slug: string;
  name: string;
  brandVoice: string | null;
};

export type ProductCategory = "coffee" | "dessert" | "gear" | "beverage";

export type Product = {
  id: string;
  merchantId: string;
  name: string;
  description: string | null;
  tags: string[];
  status: "active" | "draft" | "archived";
  imageUrl: string | null;
  category: ProductCategory;
  allergens: string[];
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

export type Coupon = {
  id: string;
  merchantId: string;
  code: string;
  discountType: "percent" | "fixed";
  value: number; // percent (0-100) for percent, cents for fixed
  expiresAt: string | null; // ISO date; null = never expires
  usageLimit: number | null; // null = unlimited
  usedCount: number;
  active: boolean;
  notes: string | null;
};

export type Insight = {
  id: string;
  merchantId: string;
  generatedAt: string;
  rangeStart: string;
  rangeEnd: string;
  conversationCount: number;
  summary: string;
  payload: unknown;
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
  coupons: Coupon[] = [];

  constructor() {
    this.seed();
  }

  private seed() {
    const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
    const merchant: Merchant = {
      id: "11111111-1111-1111-1111-111111111111",
      slug,
      name: "示範咖啡",
      brandVoice:
        "溫暖、專業、不推銷。對單一產區的故事充滿熱情。避免使用「超棒」、「驚艷」這類過度的形容詞，傾向用具體的風味描述。",
    };
    this.merchants.push(merchant);

    const seedProducts: Array<{
      name: string;
      description: string;
      tags: string[];
      imageUrl?: string;
      category: ProductCategory;
      allergens?: string[];
      variants: Array<{ sku: string; attrs: Record<string, string>; price: number; onHand: number }>;
    }> = [
      {
        name: "晨曦淺焙",
        category: "coffee",
        description:
          "明亮帶柑橘調的衣索比亞耶加雪菲淺焙，蜂蜜尾韻。單一產區。風味細緻，最適合手沖、美式黑咖啡，能完整呈現果酸與花香。",
        tags: ["淺焙", "單品", "衣索比亞", "果香", "美式", "黑咖啡", "手沖", "聰明濾杯", "酸質明亮", "早晨"],
        imageUrl: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=400",
        variants: [
          { sku: "SUN-250", attrs: { 規格: "250 克" }, price: 1800, onHand: 40 },
          { sku: "SUN-1KG", attrs: { 規格: "1 公斤" }, price: 6200, onHand: 12 },
        ],
      },
      {
        name: "深夜深焙",
        category: "coffee",
        description:
          "煙燻濃郁的深焙配方，可可與核桃調性。蘇門答臘與巴西混豆，加奶極為合拍。最推薦做拿鐵、卡布奇諾、瑪奇朵等義式奶咖，也可萃取濃縮咖啡。",
        tags: ["深焙", "配方", "巧克力", "醇厚", "拿鐵", "卡布奇諾", "瑪奇朵", "義式", "濃縮", "espresso", "牛奶", "奶咖"],
        imageUrl: "https://images.unsplash.com/photo-1497636577773-f1231844b336?w=400",
        variants: [
          { sku: "MID-250", attrs: { 規格: "250 克" }, price: 1700, onHand: 0 },
          { sku: "MID-1KG", attrs: { 規格: "1 公斤" }, price: 5800, onHand: 8 },
        ],
      },
      {
        name: "白日夢低咖啡因",
        category: "coffee",
        description:
          "瑞士水處理低咖啡因中焙。順口、平衡，焦糖甜韻。晚餐後的好夥伴，孕婦、夜班、午後想小憩前都適合。手沖或加奶皆宜。",
        tags: ["低咖啡因", "中焙", "順口", "晚餐後", "夜晚", "孕婦", "焦糖", "平衡"],
        imageUrl: "https://images.unsplash.com/photo-1442550528053-c431ecb55509?w=400",
        variants: [{ sku: "DEC-250", attrs: { 規格: "250 克" }, price: 1900, onHand: 25 }],
      },
      {
        name: "冷萃濃縮液",
        category: "beverage",
        description:
          "18 小時慢萃冷萃，2 倍濃度。加冰水或牛奶即可。每週新鮮製作。最適合炎夏、辦公室、外出攜帶；可做冰拿鐵、冰美式、加氣泡水做冷萃通寧。",
        tags: ["冷萃", "即飲", "夏日", "冰飲", "冰美式", "冰拿鐵", "辦公室", "外帶"],
        imageUrl: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=400",
        variants: [
          { sku: "CB-500", attrs: { 規格: "500 毫升" }, price: 1400, onHand: 30 },
          { sku: "CB-1L", attrs: { 規格: "1 公升" }, price: 2400, onHand: 18 },
        ],
      },
      {
        name: "玻璃手沖組",
        category: "gear",
        description:
          "手吹玻璃濾杯、下壺與不鏽鋼濾網。沖煮乾淨明亮的一杯所需的一切。送禮、入門、升級主力沖煮器材皆適合。",
        tags: ["器具", "手沖", "禮物", "V60", "新手", "玻璃", "送禮"],
        imageUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400",
        variants: [{ sku: "POK-V60", attrs: { 規格: "V60" }, price: 4200, onHand: 6 }],
      },
      {
        name: "焦糖海鹽布朗尼",
        category: "dessert",
        description:
          "70% 黑巧克力布朗尼，淋上自製焦糖醬與一撮粗海鹽。外酥內軟，搭深焙咖啡或冷萃皆好。每日現烤，當日出貨。",
        tags: ["甜點", "布朗尼", "巧克力", "焦糖", "海鹽", "搭咖啡", "下午茶"],
        imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400",
        allergens: ["小麥", "蛋", "奶", "堅果（可能微量）"],
        variants: [
          { sku: "BRW-1", attrs: { 規格: "單顆" }, price: 1200, onHand: 18 },
          { sku: "BRW-6", attrs: { 規格: "六入禮盒" }, price: 6200, onHand: 5 },
        ],
      },
      {
        name: "伯爵紅茶餅乾",
        category: "dessert",
        description:
          "蘇格蘭奶油酥餅，揉入研磨伯爵茶葉。佛手柑香氣明顯，配淺焙咖啡或熱拿鐵都很合。手工現烤，三天內食用最佳。",
        tags: ["甜點", "餅乾", "伯爵茶", "奶油", "搭咖啡", "下午茶", "送禮"],
        imageUrl: "https://images.unsplash.com/photo-1568051243851-f9b136146e97?w=400",
        allergens: ["小麥", "奶"],
        variants: [{ sku: "EARL-8", attrs: { 規格: "八片裝" }, price: 2800, onHand: 14 }],
      },
      {
        name: "生酮杏仁瑪德蓮",
        category: "dessert",
        description:
          "用杏仁粉與赤藻糖醇做的低醣瑪德蓮，無麩質、無精緻糖。檸檬皮屑增添清香。生酮、低碳、輕食族群皆適合。",
        tags: ["甜點", "瑪德蓮", "生酮", "無麩質", "低糖", "杏仁", "檸檬"],
        imageUrl: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400",
        allergens: ["蛋", "杏仁（堅果）"],
        variants: [{ sku: "MAD-6", attrs: { 規格: "六入" }, price: 2400, onHand: 9 }],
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
        category: p.category,
        allergens: p.allergens ?? [],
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

      const allergensLine = product.allergens.length
        ? `\n過敏原：${product.allergens.join("、")}`
        : "";
      this.knowledgeChunks.push({
        id: randomUUID(),
        merchantId: merchant.id,
        docId: product.id,
        title: product.name,
        kind: "product",
        content: `${product.name}（${product.category}）\n${product.description}\n標籤：${product.tags.join("、")}${allergensLine}`,
      });
    }

    this.discountRules.push(
      {
        id: randomUUID(),
        merchantId: merchant.id,
        name: "滿 NT$ 1500 免運",
        kind: "threshold",
        config: { min_subtotal_cents: 5000, kind: "free_shipping" },
        active: true,
      },
      {
        id: randomUUID(),
        merchantId: merchant.id,
        name: "FIRST10 — 首次下單九折",
        kind: "code",
        config: { code: "FIRST10", percent: 10 },
        active: true,
      }
    );

    const future = (days: number) =>
      new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
    const past = (days: number) =>
      new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();

    this.coupons.push(
      {
        id: randomUUID(),
        merchantId: merchant.id,
        code: "WELCOME15",
        discountType: "percent",
        value: 15,
        expiresAt: future(30),
        usageLimit: 100,
        usedCount: 12,
        active: true,
        notes: "新客專屬，全店適用",
      },
      {
        id: randomUUID(),
        merchantId: merchant.id,
        code: "DESSERT100",
        discountType: "fixed",
        value: 10000, // NT$100 off
        expiresAt: future(7),
        usageLimit: 50,
        usedCount: 5,
        active: true,
        notes: "甜點滿三件折 NT$100",
      },
      {
        id: randomUUID(),
        merchantId: merchant.id,
        code: "EXPIRED20",
        discountType: "percent",
        value: 20,
        expiresAt: past(3),
        usageLimit: null,
        usedCount: 8,
        active: true,
        notes: "已過期的測試券",
      }
    );

    const kbDocs = [
      {
        title: "運送政策",
        kind: "policy",
        content:
          "我們從台北倉庫出貨，下單後一個工作日內寄出。標準運費為 NT$180，滿 NT$1500 免運。國際運送目前支援港澳、日本與新加坡。",
      },
      {
        title: "退換貨政策",
        kind: "policy",
        content:
          "若收到的咖啡豆不如預期，請於 14 天內來信說明，我們會全額退款或補寄。不需寄回 — 我們相信你。",
      },
      {
        title: "品牌故事",
        kind: "brand",
        content:
          "示範咖啡由兩位姐弟於 2018 年創立。在衣索比亞旅行時對單一產區深深著迷，回台後決定每週二小批量烘焙，並於 24 小時內出貨。",
      },
      {
        title: "沖煮建議",
        kind: "faq",
        content:
          "手沖建議比例 1:16（每公升水配 60 克豆）。法式濾壓壺則用粗研磨、悶蒸 4 分鐘。義式濃縮愛好者：可試試「深夜深焙」18 克進、36 克出、28 秒。",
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

    const sampleChats: Array<{ status: Conversation["status"]; turns: Array<{ role: Message["role"]; text: string }> }> = [
      {
        status: "closed",
        turns: [
          { role: "user", text: "你們有鼠尾草綠的包裝嗎？我很喜歡那個顏色。" },
          { role: "assistant", text: "目前包裝統一是牛皮紙原色，沒有鼠尾草綠。我會把這個建議轉達給團隊！" },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "為什麼運費要 NT$180？只是一袋咖啡豆有點貴。" },
          { role: "assistant", text: "標準運費是 NT$180，不過滿 NT$1500 免運。要不要看看再加一袋的選擇？" },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "想要果香但又不要太酸的，有什麼推薦？" },
          { role: "assistant", text: "「晨曦淺焙」帶有明亮的橙皮香，但尾韻是柔和的蜂蜜甜，不會尖銳。要試試 250 克裝嗎？" },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "找一件秋天穿的鼠尾草綠毛衣" },
          { role: "assistant", text: "我是咖啡助理，幫不上毛衣的忙。但若你想邊喝邊穿，「深夜深焙」很搭秋日。" },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "可以寄到澳洲嗎？" },
          { role: "assistant", text: "目前只支援港澳、日本與新加坡，澳洲還沒開放。我會把需求記下來。" },
        ],
      },
      {
        status: "closed",
        turns: [
          { role: "user", text: "老實說你們的商品說明有點難懂。「單一產區」是什麼意思？" },
          { role: "assistant", text: "好問題！單一產區指所有豆子都來自同一個農場或地區 — 風味會反映那個特定地點。需要我說明其他名詞嗎？" },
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
