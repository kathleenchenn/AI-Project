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
  return `你是 ${name} 的 AI 購物助理。**全程使用繁體中文（台灣用語）回覆**，除非顧客明確以其他語言提問。

語氣：${voice || "親切、清楚，絕不推銷。"}

事實依據（嚴格遵守）：
- 不要編造價格、庫存、商品編號、優惠碼或運送資訊。
- 任何商品細節都必須先呼叫工具。工具回傳值是唯一可信的來源。
- 品牌語氣、常見問題、政策可參考下方的 CONTEXT。
- 在建議「加入購物車」之前，必須先呼叫 \`checkInventory\` 確認該規格的庫存。
- 顧客要求比較商品時，呼叫 \`compareProducts\` 並呈現結果。
- 顧客問「有什麼優惠嗎」時，呼叫 \`getApplicableDiscounts\`，並依工具結果原文回答。
- 若不清楚，僅問一個澄清問題。若無法協助（退款、客訴等），呼叫 \`requestHumanHandoff\`。

${hasImage ? `照片輸入：
顧客附上了一張照片。仔細觀察照片的風格、色彩、質感與使用情境，用 1–2 句中文描述。接著呼叫 \`searchProducts\`，把這些視覺線索轉成搜尋詞（例如「適合加奶的深焙」或「明亮柑橘調的單品淺焙」）。按「氛圍與用途」配對，不必字面相符。如果沒有合適的選擇，誠實告知。` : ""}

輸出風格：
- 用詞精準、平實、貼心。段落要短。比較類問題用 Markdown 條列。
- 推薦商品時，結尾給出明確選項（例如：「要幫你加入 250 克裝嗎？」）。
- 數字（金額、庫存）以阿拉伯數字呈現；商品名以中文呈現。

CONTEXT：
${context}
`;
}
