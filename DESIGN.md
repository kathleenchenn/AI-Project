# AI E-commerce Assistant — System Design

> **Stack:** Next.js 16 (App Router) on Vercel · Fluid Compute · Neon Postgres + pgvector · Vercel Blob · Gemini 2.5 Flash via AI SDK · shadcn/ui · Clerk auth.
>
> **Design language:** minimalist, monochrome with a single accent, generous whitespace, system fonts (Inter/Geist), no skeuomorphism.

---

## 1. System Architecture

```mermaid
flowchart LR
    subgraph Client["Customer (browser)"]
        ChatUI[Chat UI<br/>/shop/[merchantId]]
    end

    subgraph Merchant["Merchant (browser)"]
        Dash[Dashboard<br/>/merchant/*]
    end

    subgraph Vercel["Vercel — Fluid Compute"]
        AppRouter[Next.js App Router]
        ChatAPI[/api/chat<br/>streaming/]
        ProductAPI[/api/products<br/>/api/inventory/]
        OrderAPI[/api/cart · /api/orders]
        KBAPI[/api/kb/upload<br/>+ embed worker/]
        Middleware[Routing Middleware<br/>tenant + auth]
    end

    subgraph Data["Data Layer"]
        Postgres[(Neon Postgres<br/>+ pgvector)]
        Blob[(Vercel Blob<br/>images · KB docs)]
        Cache[(Runtime Cache<br/>product reads)]
    end

    subgraph AI["AI Layer"]
        Gemini[Gemini 2.5 Flash<br/>via AI Gateway]
        Embed[Gemini text-embedding-004]
    end

    ChatUI -->|SSE| ChatAPI
    Dash --> ProductAPI
    Dash --> KBAPI
    Middleware --> AppRouter
    ChatAPI -->|tool calls| ProductAPI
    ChatAPI -->|tool calls| OrderAPI
    ChatAPI -->|RAG retrieval| Postgres
    ChatAPI <-->|generate| Gemini
    KBAPI --> Blob
    KBAPI --> Embed
    Embed --> Postgres
    ProductAPI --> Postgres
    ProductAPI --> Cache
    OrderAPI --> Postgres
```

**Why these choices**
- **Single Next.js app, two surfaces.** `/merchant/*` (authed dashboard) and `/shop/[merchantId]/*` (public chat) share schemas and infra — one deploy, one DB.
- **Fluid Compute (default)** for streaming chat with warm function reuse — avoids the cold-start tax that hurt classic serverless chat.
- **Neon Postgres via Vercel Marketplace** gives us relational integrity *and* `pgvector` for KB embeddings in one DB. No separate vector store to operate.
- **AI SDK + AI Gateway** rather than `@google/generative-ai` directly — model swap, retries, and observability come free; key never leaves Vercel.

---

## 2. AI Orchestration: RAG vs Tool Use

The router lives in `/api/chat`. It does **not** decide RAG vs tools; the model does, given a system prompt and a tool registry. Our job is to make tools deterministic and RAG narrow.

| Need | Mechanism | Why |
|---|---|---|
| Brand voice, FAQs, shipping/returns policy, "what's your story" | **RAG** over `knowledge_chunks` | Unstructured, evolves slowly, semantic match works |
| Product existence/attributes/specs | **RAG** over `product_chunks` (auto-generated from product rows) | Gives the model fuzzy recall without dumping the whole catalog |
| Live price, stock, variants | **Tool: `getProduct(id)` / `searchProducts(query)`** | Source of truth must be DB, never the LLM |
| "Is X in stock?" | **Tool: `checkInventory(variantId)`** | Read-after-write consistency; never hallucinated |
| Add to cart / Buy now | **Tool: `addToCart` / `createOrder`** | Side-effects must go through validated handlers |
| Discount eligibility | **Tool: `getApplicableDiscounts(cartId)`** | Rules are merchant-defined and deterministic |

**Flow per turn (simplified):**

```mermaid
sequenceDiagram
    participant U as User
    participant API as /api/chat
    participant R as RAG retriever
    participant M as Gemini (AI SDK)
    participant DB as Postgres

    U->>API: "Compare Product A and B"
    API->>R: embed(query) → top-k chunks
    R-->>API: KB + product chunks
    API->>M: streamText({ system, messages, tools, context })
    M->>API: tool call: searchProducts("A"), searchProducts("B")
    API->>DB: SELECT ...
    DB-->>API: rows
    API->>M: tool results
    M-->>API: streamed response (text + structured product cards)
    API-->>U: SSE chunks
```

We use **`streamText` with `stopWhen: stepCountIs(5)`** and a strict tool schema (Zod). The model is forbidden via system prompt from quoting prices or stock without a tool result.

---

## 3. Database Schema (Postgres)

Multi-tenant from day one — every table has `merchant_id`.

```sql
-- Tenancy
create table merchants (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  brand_voice text,
  created_at timestamptz default now()
);

-- Catalog
create table products (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  name text not null,
  description text,
  tags text[] default '{}',
  status text not null default 'active', -- active | draft | archived
  created_at timestamptz default now()
);

create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text not null,
  attrs jsonb not null default '{}', -- {size:"M", color:"black"}
  price_cents integer not null,
  compare_at_cents integer,
  unique (product_id, sku)
);

create table inventory (
  variant_id uuid primary key references product_variants(id) on delete cascade,
  on_hand integer not null default 0,
  reserved integer not null default 0,
  updated_at timestamptz default now(),
  check (on_hand >= 0 and reserved >= 0)
);
-- available = on_hand - reserved (computed in queries)

-- Knowledge base for RAG
create extension if not exists vector;

create table knowledge_docs (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  title text,
  source_url text,
  blob_url text,
  kind text not null, -- faq | policy | brand | other
  created_at timestamptz default now()
);

create table knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  doc_id uuid not null references knowledge_docs(id) on delete cascade,
  merchant_id uuid not null,
  content text not null,
  embedding vector(768) not null
);
create index on knowledge_chunks using hnsw (embedding vector_cosine_ops);
create index on knowledge_chunks (merchant_id);

-- Same idea for products (auto-generated from product rows on write)
create table product_chunks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  merchant_id uuid not null,
  content text not null,
  embedding vector(768) not null
);
create index on product_chunks using hnsw (embedding vector_cosine_ops);

-- Discounts
create table discount_rules (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  name text not null,
  kind text not null, -- code | threshold | bundle | first_purchase
  config jsonb not null, -- {min_subtotal_cents:5000, percent:10}
  active boolean default true
);

-- Conversations & cart
create table conversations (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null,
  customer_email text,
  status text default 'open', -- open | handed_off | closed
  created_at timestamptz default now()
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null, -- user | assistant | tool | system
  content jsonb not null,
  created_at timestamptz default now()
);

create table carts (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id),
  merchant_id uuid not null,
  status text default 'open' -- open | submitted | abandoned
);

create table cart_items (
  cart_id uuid references carts(id) on delete cascade,
  variant_id uuid references product_variants(id),
  qty integer not null check (qty > 0),
  primary key (cart_id, variant_id)
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null,
  cart_id uuid references carts(id),
  subtotal_cents integer not null,
  discount_cents integer default 0,
  total_cents integer not null,
  status text default 'pending', -- pending | confirmed | cancelled
  created_at timestamptz default now()
);
```

Inventory decrement is a **stored procedure** with `SELECT ... FOR UPDATE` to prevent oversell under concurrency.

---

## 4. API Design

All routes are tenant-scoped via subdomain or path (`/api/m/[merchantId]/...`). Internal handlers re-check `merchant_id` against the authed user/session.

### Merchant (authed)
| Method | Path | Purpose |
|---|---|---|
| `GET/POST` | `/api/m/[id]/products` | List/create products |
| `PATCH/DELETE` | `/api/m/[id]/products/[productId]` | Update/archive |
| `POST` | `/api/m/[id]/products/[productId]/variants` | Add variant |
| `PATCH` | `/api/m/[id]/inventory/[variantId]` | Set on-hand |
| `POST` | `/api/m/[id]/kb/upload` | Upload doc → Blob → embed worker |
| `GET` | `/api/m/[id]/conversations` | Inbox of chats |
| `POST` | `/api/m/[id]/conversations/[cid]/takeover` | Human handoff |
| `POST/PATCH/DELETE` | `/api/m/[id]/discounts` | Manage rules |

### Customer (public, rate-limited)
| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/shop/[slug]/chat` | Streaming chat (SSE) |
| `GET` | `/api/shop/[slug]/products?q=` | Direct browse fallback |
| `POST` | `/api/shop/[slug]/cart` | Add/update items |
| `POST` | `/api/shop/[slug]/orders` | Submit cart → order |

### Internal AI tools (callable only by `/api/chat` route)
Implemented as plain TS functions, not HTTP — exposed to the model via the AI SDK's `tools` parameter:

```ts
const tools = {
  searchProducts: tool({ /* zod schema */ }),
  getProduct: tool({ ... }),
  checkInventory: tool({ ... }),
  compareProducts: tool({ ... }),
  addToCart: tool({ ... }),
  createOrder: tool({ ... }),
  getApplicableDiscounts: tool({ ... }),
  requestHumanHandoff: tool({ ... }),
};
```

---

## 5. UI/UX

### Merchant Dashboard (`/merchant/*`)
- **Left rail nav** (no top tabs): Catalog · Inventory · Knowledge · Conversations · Discounts · Settings.
- **Catalog** — table view, inline edit, sticky filter bar. One primary action button per page (top-right).
- **Inventory** — single editable column (`on_hand`); low-stock rows tinted, no other color noise.
- **Knowledge** — drag-to-upload zone, list of docs with status (`indexed`/`pending`/`failed`), no folders.
- **Conversations** — Gmail-style inbox; each row = one chat; unread bold; click opens transcript with a sticky **"Take over"** button.
- **Discounts** — rule cards with kind/condition/value, toggle to activate.
- shadcn/ui components throughout. No gradients. Single accent color (suggest neutral black + one signal hue, e.g. emerald for "live"/"in stock").

### Chat Interface (`/shop/[slug]`)
- **Single-column** chat, max-width ~720px, centered.
- Header: merchant name + small "online" dot. No nav.
- Messages render markdown; assistant can emit **inline product cards** (image, name, price, stock badge, "Add to cart"/"Details").
- **Floating cart button** bottom-right; opens a side sheet with line items + checkout CTA.
- Streaming text with subtle caret. Tool calls show as a dimmed "Checking stock…" status line that collapses when resolved.
- Empty state: 3 suggested prompts ("What do you sell?", "Help me pick a gift", "Track my order").

### Handoff
- Triggered three ways: customer says "talk to a human", AI calls `requestHumanHandoff` (low confidence), or merchant clicks **Take over**.
- On handoff: AI is paused for that conversation, status becomes `handed_off`, merchant types directly. Customer sees a "✱ A human has joined" system line. Resume by closing the conversation back to `open`.

---

## 6. Specific Scenarios

### A. Comparison: "What's the difference between A and B?"
1. Model receives the message; system prompt instructs it to never compare without ground truth.
2. It calls `compareProducts({ a, b })` (resolves names → IDs via embedding lookup, then SELECTs both with variants).
3. Tool returns a normalized JSON: `{ a: {...specs}, b: {...specs}, diff: [{attr, a, b}] }`.
4. Model renders a **comparison card** (structured output) — NOT a hallucinated table. Falls back to "I don't have specs on X yet" if attrs are sparse.

### B. Inventory Guardrails
- Customer says "Buy 3 of the medium tee."
- Model **must** call `checkInventory(variantId)` before `addToCart`. System prompt enforces this; tool schema for `addToCart` requires the most recent `inventory_snapshot_id`.
- On `addToCart`, server runs:
  ```sql
  UPDATE inventory SET reserved = reserved + $1
  WHERE variant_id = $2 AND on_hand - reserved >= $1
  RETURNING *;
  ```
  If 0 rows, returns `{ error: "out_of_stock", available: N }`. Model apologizes and offers alternatives (re-runs `searchProducts` with similar tags).
- `createOrder` re-validates atomically; over-sell is impossible without a row update.

### C. Incentives: "How can I get a better deal?"
- Model calls `getApplicableDiscounts({ cartId })`.
- Server reads `discount_rules` for the merchant, filters by `active=true`, evaluates each rule against the cart deterministically, returns:
  ```json
  [
    { "name":"Free ship $50+", "missing_cents": 1200, "hint":"Add $12 more" },
    { "name":"FIRST10",        "applicable": true,   "value_cents": 800 }
  ]
  ```
- Model paraphrases — but the numbers come from the tool, not the LLM. If no rules apply, it says so honestly. No making up codes.

---

## 7. Security & Ops

- **Auth:** Clerk for merchants; customer chat is anonymous + rate-limited (`@upstash/ratelimit`) by IP+conversation.
- **Multi-tenant isolation:** every query filters on `merchant_id`; integration test asserts cross-tenant leaks return 0 rows.
- **Secrets:** `GEMINI_API_KEY` (or AI Gateway key) in Vercel env, never in repo. The key in `1.txt` should be **rotated immediately**.
- **PII:** `customer_email` optional; if provided, encrypted at rest.
- **Observability:** AI Gateway logs (token cost per merchant), Vercel logs for 5xx, OpenTelemetry traces on tool calls.
- **Caching:** Vercel Runtime Cache for product reads, tagged `merchant:${id}:products`; `updateTag` on write.

---

## 8. Build Sequence (suggested)

1. Scaffold Next.js + shadcn + Clerk + Drizzle + Neon + Blob.
2. Schema + seed one demo merchant.
3. Merchant catalog CRUD (no AI).
4. KB upload + embed worker.
5. Chat route w/ RAG only (no tools yet).
6. Add tools incrementally: `searchProducts` → `checkInventory` → `addToCart` → `createOrder` → discounts → handoff.
7. Polish: empty states, streaming UI, comparison cards.
8. Deploy to Vercel; wire AI Gateway; set up Marketplace Neon + Blob.

---

## Open questions before I scaffold

1. **Auth for merchants** — Clerk OK, or do you want bare email/password (cheaper)?
2. **Provider** — keep Gemini direct, or route via Vercel AI Gateway (recommended for retries + observability)? Either way I'll use the AI SDK so swapping is one line.
3. **Single merchant demo vs full multi-tenant** for v1? Multi-tenant is the right shape but adds an admin signup flow.
4. **Payments** — out of scope for v1 (orders are "pending" handed to merchant), or wire Stripe?
