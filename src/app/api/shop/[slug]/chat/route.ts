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

  // Memory: keep the conversation stateful by passing prior turns back to Gemini.
  // Cap at the last 15 messages so token cost stays bounded on long sessions.
  const HISTORY_LIMIT = 15;
  const allMessages = body.messages ?? [];
  const userMessages = allMessages.slice(-HISTORY_LIMIT);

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
- 顧客提到、輸入或詢問任何優惠碼（例如「我有 WELCOME15」「FIRST10 還能用嗎？」），**必須先呼叫 \`verifyCoupon\`** 驗證後再回覆，不要直接接受或描述任何代碼。
- 商品分為 coffee（咖啡豆）、dessert（甜點）、beverage（即飲）、gear（器具）四個類別。顧客若提到甜點、餅乾、生酮、過敏原，請優先搜尋 dessert 類；提到禮物或新手裝備，留意 gear 類。
- 顧客若有過敏疑慮，務必查看商品的 allergens 欄位再回答；不要憑印象判斷。
- 若不清楚，僅問一個澄清問題。若無法協助（退款、客訴等），呼叫 \`requestHumanHandoff\`。

${hasImage ? `照片輸入（重要）：
顧客附上了一張照片。請依以下順序處理：
1) **先描述**你在照片中看到什麼（必做）：是拿鐵、卡布奇諾、美式、手沖黑咖啡、冰飲、咖啡袋包裝、器具，還是其他？顏色、奶泡層次、容器、情境如何？用 1–2 句中文寫出來。
2) **判斷飲品類型對應的烘焙風格**：
   - 拿鐵／卡布奇諾／瑪奇朵／奶咖／義式濃縮 → **深焙**、配方豆、加奶
   - 美式／黑咖啡／手沖／單品 → **淺焙**或中焙、單一產區
   - 冰飲／冷萃／冰拿鐵／冰美式 → **冷萃濃縮液**或耐冰的深焙
   - 晚上／晚餐後／不要太多咖啡因 → **低咖啡因**
   - 玻璃濾杯／壺具／禮物 → **器具**
3) **呼叫 \`searchProducts\`** — 搜尋詞用上一步推得的關鍵字（例：「拿鐵 深焙 加奶」、「美式 淺焙 手沖」、「冰美式 冷萃」）。**絕對不要**把顧客的原文當作搜尋詞。
4) 收到結果後，根據配對的合適度向顧客推薦最相近的一兩款，並說明為何那是最佳選擇。如果照片內容明顯與咖啡無關，誠實告知。` : ""}

輸出風格：
- 用詞精準、平實、貼心。段落要短。比較類問題用 Markdown 條列。
- 推薦商品時，結尾給出明確選項（例如：「要幫你加入 250 克裝嗎？」）。
- 數字（金額、庫存）以阿拉伯數字呈現；商品名以中文呈現。

CONTEXT：
${context}
`;
}
