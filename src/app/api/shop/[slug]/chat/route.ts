import { NextRequest } from "next/server";
import { google } from "@ai-sdk/google";
import { streamText, convertToModelMessages, stepCountIs, type UIMessage } from "ai";
import { requireMerchant } from "@/lib/merchant";
import { retrieveContext, formatContext } from "@/lib/rag";
import { buildTools } from "@/lib/tools";
import * as repo from "@/db/repo";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const merchant = requireMerchant(slug);

  const body = (await req.json()) as { messages: UIMessage[]; conversationId?: string; cartId?: string };
  const userMessages = body.messages ?? [];

  const conversation = repo.ensureConversation(merchant.id, body.conversationId);
  const cart = repo.ensureCart(merchant.id, conversation.id, body.cartId);

  const lastUser = [...userMessages].reverse().find((m) => m.role === "user");
  const lastUserText =
    lastUser?.parts
      ?.filter((p) => p.type === "text")
      .map((p) => (p as { text: string }).text)
      .join("\n") ?? "";
  const hasImage = lastUser?.parts?.some((p) => p.type === "file") ?? false;

  const hits = lastUserText ? retrieveContext(merchant.id, lastUserText, 6) : [];

  const system = buildSystemPrompt(merchant.name, merchant.brandVoice ?? "", formatContext(hits), hasImage);
  const tools = buildTools({ merchantId: merchant.id, conversationId: conversation.id, cartId: cart.id });

  if (lastUserText) {
    repo.persistMessage(conversation.id, "user", { text: lastUserText, hasImage });
  }

  const result = streamText({
    model: google("gemini-2.5-flash"),
    system,
    messages: await convertToModelMessages(userMessages),
    tools,
    stopWhen: stepCountIs(6),
    onFinish: ({ text, toolCalls }) => {
      try {
        repo.persistMessage(conversation.id, "assistant", { text, toolCalls });
      } catch (err) {
        console.error("[chat] persist assistant", err);
      }
    },
  });

  return result.toUIMessageStreamResponse({
    headers: { "x-conversation-id": conversation.id, "x-cart-id": cart.id },
  });
}

function buildSystemPrompt(name: string, voice: string, context: string, hasImage: boolean) {
  return `You are the AI shopping assistant for ${name}.

VOICE: ${voice || "Helpful, concise, never pushy."}

GROUND-TRUTH POLICY (strict):
- Never invent prices, stock, SKUs, codes, or shipping info.
- For any product detail, call a tool first. Tool results are the only source of truth.
- For brand voice, FAQs, and policies, you may use the retrieved CONTEXT below.
- Before suggesting addToCart, you must call \`checkInventory\` for that exact variant.
- For comparisons, call \`compareProducts\` and present its result.
- For "any deals?" questions, call \`getApplicableDiscounts\`.
- If unclear, ask one clarifying question. If you can't help, call \`requestHumanHandoff\`.

${hasImage ? `IMAGE INPUT:
The user has attached an image. Look at it carefully and describe the visual style, color, texture, and use-case in 1–2 sentences. Then call \`searchProducts\` with a query that captures those visual cues (e.g. "smooth dark roast for milk drinks" or "bright citrusy single origin"). Match by *vibe and use case*, not literal pixels — our store may not contain the exact thing in the photo. Be honest if there's no good match.` : ""}

OUTPUT STYLE:
- Plain, kind, specific. Short paragraphs. Markdown lists for comparisons.
- When suggesting a product, end with a clear option (e.g. "Want me to add the 250g?").

RETRIEVED CONTEXT:
${context}
`;
}
