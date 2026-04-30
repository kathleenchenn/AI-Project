import { tool } from "ai";
import { z } from "zod";
import * as repo from "@/db/repo";

export type ToolDeps = { merchantId: string; cartId: string; conversationId: string };

export function buildTools(deps: ToolDeps) {
  return {
    searchProducts: tool({
      description:
        "Search the merchant's catalog by free-text query (matches name, description, tags). Returns up to 5 candidates with all variants and live stock. Always call this before discussing specific products by name.",
      inputSchema: z.object({
        query: z.string().describe("Customer's natural-language description of what they want, including style cues from any image they sent"),
        limit: z.number().int().min(1).max(10).default(5),
      }),
      execute: async ({ query, limit }) => repo.searchProducts(deps.merchantId, query, limit),
    }),

    getProduct: tool({
      description: "Fetch one product with all variants and live stock.",
      inputSchema: z.object({ productId: z.string() }),
      execute: async ({ productId }) => {
        const p = repo.getProduct(deps.merchantId, productId);
        if (!p) return { error: "not_found" as const };
        return repo.hydrateProduct(p);
      },
    }),

    checkInventory: tool({
      description:
        "Check live availability for a specific variant. Always call this immediately before suggesting a customer add it to cart.",
      inputSchema: z.object({ variantId: z.string() }),
      execute: async ({ variantId }) => {
        const variant = repo.getVariant(variantId);
        if (!variant) return { error: "not_found" as const };
        const available = repo.getAvailable(variantId);
        return { variantId, sku: variant.sku, available, inStock: available > 0 };
      },
    }),

    compareProducts: tool({
      description:
        "Compare two products by id, returning a structured diff of attributes, prices, and stock. Use when the customer asks to compare or to choose between options.",
      inputSchema: z.object({ aId: z.string(), bId: z.string() }),
      execute: async ({ aId, bId }) => {
        const a = repo.getProduct(deps.merchantId, aId);
        const b = repo.getProduct(deps.merchantId, bId);
        if (!a || !b) return { error: "not_found" as const };
        const ah = repo.hydrateProduct(a);
        const bh = repo.hydrateProduct(b);
        return {
          a: ah,
          b: bh,
          diff: {
            tags: { a: ah.tags, b: bh.tags },
            priceRange: {
              a: priceRange(ah.variants),
              b: priceRange(bh.variants),
            },
          },
        };
      },
    }),

    addToCart: tool({
      description:
        "Reserve stock and add a variant to the active cart. Returns an error if not enough on hand. Never assume success — wait for the result.",
      inputSchema: z.object({
        variantId: z.string(),
        qty: z.number().int().min(1).max(50),
      }),
      execute: async ({ variantId, qty }) => {
        const reserved = repo.tryReserve(variantId, qty);
        if (!reserved.ok) {
          return { error: "out_of_stock" as const, available: reserved.available };
        }
        repo.addCartItem(deps.cartId, variantId, qty);
        const variant = repo.getVariant(variantId);
        return {
          ok: true as const,
          addedQty: qty,
          lineTotalCents: (variant?.priceCents ?? 0) * qty,
        };
      },
    }),

    viewCart: tool({
      description: "Return the active cart's contents and totals.",
      inputSchema: z.object({}),
      execute: async () => repo.getCart(deps.cartId),
    }),

    getApplicableDiscounts: tool({
      description:
        "Evaluate the merchant's discount rules against the active cart. Returns which apply, which are close to applying, and the savings.",
      inputSchema: z.object({}),
      execute: async () => {
        const cart = repo.getCart(deps.cartId);
        const rules = repo.evaluateDiscounts(deps.merchantId, cart);
        return { subtotalCents: cart.subtotalCents, rules };
      },
    }),

    createOrder: tool({
      description:
        "Submit the active cart as an order (status=pending). Re-validates stock and discounts atomically. Only call after the customer confirms.",
      inputSchema: z.object({ customerEmail: z.string().email().optional() }),
      execute: async ({ customerEmail }) => {
        const result = repo.submitOrder(deps.cartId, customerEmail);
        if (!result.ok) return { error: result.error };
        return {
          ok: true as const,
          orderId: result.order.id,
          totalCents: result.order.totalCents,
          message: "Order placed; the merchant will email confirmation shortly.",
        };
      },
    }),

    verifyCoupon: tool({
      description:
        "Verify a coupon code. Returns whether it is valid (active, not expired, has uses remaining) along with the discount type and the estimated savings against the current cart. ALWAYS call this when a customer mentions or types a coupon code — never accept or describe a code without verifying first.",
      inputSchema: z.object({
        code: z.string().describe("The coupon code as the customer wrote it (case-insensitive)"),
      }),
      execute: async ({ code }) => {
        const cart = repo.getCart(deps.cartId);
        return repo.verifyCoupon(deps.merchantId, code, cart.subtotalCents);
      },
    }),

    requestHumanHandoff: tool({
      description:
        "Hand the conversation to a human merchant. Use when the customer explicitly asks for a human, or for refunds/complaints.",
      inputSchema: z.object({ reason: z.string() }),
      execute: async ({ reason }) => {
        repo.setConversationStatus(deps.conversationId, "handed_off");
        return { ok: true as const, reason, message: "A human will join the chat shortly." };
      },
    }),
  };
}

function priceRange(vs: Array<{ priceCents: number }>) {
  if (vs.length === 0) return null;
  const ps = vs.map((v) => v.priceCents);
  return { min: Math.min(...ps), max: Math.max(...ps) };
}
