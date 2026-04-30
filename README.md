# Project AI — Commerce Assistant

A two-surface AI commerce app:
- **Customer chat** at `/shop/demo` — ask about products, send a photo, compare, and check out.
- **Merchant dashboard** at `/merchant` — catalog, inventory, knowledge, conversations, and weekly **AI Insights**.

Demo-mode: no database. All data lives in-memory and is seeded on first request.

## Run locally

```bash
cp .env.example .env       # then paste your Gemini key into GOOGLE_GENERATIVE_AI_API_KEY
npm install
npm run dev
```

Open http://localhost:3000 and click into the storefront or merchant dashboard.

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import it in Vercel.
3. Set the env var **`GOOGLE_GENERATIVE_AI_API_KEY`** to your (rotated) Gemini key.
4. Deploy. That's it — no database, no Marketplace setup.

## What's wired up

- **Gemini 2.5 Flash** via the Vercel AI SDK — text + vision, tool use, streaming.
- **Tool calling** for grounded answers: `searchProducts`, `getProduct`, `checkInventory`, `compareProducts`, `addToCart`, `viewCart`, `getApplicableDiscounts`, `createOrder`, `requestHumanHandoff`.
- **RAG** over a small KB (shipping, returns, brand story) using keyword scoring (no vector DB needed).
- **Multimodal**: drop an image in chat — Gemini extracts the visual style and the AI matches it to your catalog.
- **Market Intelligence**: `/merchant/insights` summarizes seeded customer chats into themes, missing-product signals, frustrations, sentiment, and recommendations using `generateObject` + a Zod schema.
- **Inventory guardrails**: `addToCart` reserves stock atomically — over-sell is impossible.
- **Discount engine**: deterministic server-side evaluation, model only paraphrases.

## File map

```
src/
├─ app/
│  ├─ page.tsx                       # landing
│  ├─ shop/[slug]/                   # customer chat
│  ├─ merchant/                      # dashboard
│  ├─ api/shop/[slug]/chat/          # streaming chat route
│  └─ api/merchant/insights/         # AI insights generator
├─ components/ui/                    # button, input, card, badge
├─ db/
│  ├─ store.ts                       # in-memory store + demo seed
│  └─ repo.ts                        # data access (the only thing tools/pages call)
└─ lib/
   ├─ tools.ts                       # AI SDK tool registry
   ├─ rag.ts                         # keyword retrieval
   ├─ merchant.ts
   └─ cn.ts
```

## Going to a real database later

Swap `src/db/repo.ts` for a Postgres-backed implementation (Drizzle + Neon recommended). Every page and tool already goes through the repo — no other code needs to change.
