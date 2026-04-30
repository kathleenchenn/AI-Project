import { NextResponse } from "next/server";
import { google } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";
import * as repo from "@/db/repo";

export const runtime = "nodejs";
export const maxDuration = 60;

const schema = z.object({
  summary: z.string().describe("A 2-3 sentence executive summary in plain English."),
  topThemes: z
    .array(z.object({ theme: z.string(), count: z.number(), example: z.string() }))
    .describe("Top topics customers are asking about"),
  missingProducts: z
    .array(z.object({ description: z.string(), demandSignal: z.string() }))
    .describe("Items customers asked for that the merchant does not currently sell"),
  frustrations: z
    .array(z.object({ topic: z.string(), severity: z.enum(["low", "medium", "high"]), example: z.string() }))
    .describe("Things customers complained about or were confused by"),
  sentiment: z.object({
    positive: z.number().min(0).max(100),
    neutral: z.number().min(0).max(100),
    negative: z.number().min(0).max(100),
  }),
  recommendations: z.array(z.string()).describe("Concrete actionable suggestions for the merchant"),
});

export async function POST() {
  const slug = process.env.NEXT_PUBLIC_DEMO_MERCHANT_SLUG ?? "demo";
  const merchant = repo.getMerchantBySlug(slug);
  if (!merchant) return NextResponse.json({ error: "merchant_not_found" }, { status: 404 });

  const conversations = repo.listConversations(merchant.id);
  const messages = repo.listMessagesForMerchant(merchant.id);
  const products = repo.listProducts(merchant.id);

  if (conversations.length === 0) {
    return NextResponse.json({ error: "no_conversations" }, { status: 400 });
  }

  const transcript = conversations
    .map((c) => {
      const msgs = messages.filter((m) => m.conversationId === c.id);
      const text = msgs
        .map((m) => {
          const content = m.content as { text?: string };
          return `${m.role.toUpperCase()}: ${content.text ?? ""}`;
        })
        .join("\n");
      return `--- conversation ${c.id.slice(0, 8)} ---\n${text}`;
    })
    .join("\n\n");

  const catalog = products.map((p) => `- ${p.name} (${p.tags.join(", ")})`).join("\n");

  const { object } = await generateObject({
    model: google("gemini-2.5-flash"),
    schema,
    system: `You are an analyst summarizing customer conversations for a small merchant. Be specific and quantitative. Cite real examples from the transcripts. If the conversations are off-topic for this merchant's catalog, note it as a missingProduct only if there's a real signal (multiple mentions or strong language).`,
    prompt: `MERCHANT: ${merchant.name}

CATALOG:
${catalog}

CONVERSATIONS (${conversations.length} total):
${transcript}

Produce the structured insight report.`,
  });

  const insight = repo.saveInsight({
    merchantId: merchant.id,
    generatedAt: new Date().toISOString(),
    rangeStart: conversations[conversations.length - 1]?.createdAt ?? new Date().toISOString(),
    rangeEnd: conversations[0]?.createdAt ?? new Date().toISOString(),
    conversationCount: conversations.length,
    summary: object.summary,
    payload: object,
  });

  return NextResponse.json(insight);
}
