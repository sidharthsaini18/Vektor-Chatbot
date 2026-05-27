# MVP Scope

## Product Goal

The MVP should prove one promise: a website owner can enter a domain, let Vektor crawl it, preview a useful chatbot, and install it on their website in minutes.

The first version should avoid becoming a general AI agent platform. The MVP is a website knowledge assistant that answers questions from indexed site content, gracefully admits uncertainty, and captures useful follow-up signals for the business owner.

## Target User

The initial user is a non-technical website owner or operator using platforms like Shopify, Framer, Wix, Webflow, WordPress, Squarespace, or a custom-coded site.

They care about speed, trust, and simple setup more than advanced configuration. The onboarding should assume they do not know what embeddings, RAG, or model routing mean.

## Core User Flow

1. User signs up or starts from the landing page.
2. User enters their website domain.
3. Vektor creates a tenant record and verifies the domain format.
4. The crawler discovers pages through sitemap.xml, robots.txt, homepage links, and same-domain internal links.
5. The crawler extracts readable content, removes layout noise, chunks the text, and stores page metadata.
6. The embedding job creates vectors for each chunk and saves them to the tenant knowledge base.
7. The dashboard shows crawl progress and indexed page count.
8. User opens a live preview chatbot and asks sample questions.
9. User customizes basic chatbot settings.
10. User copies a one-line install snippet or follows a platform-specific install guide.
11. Vektor validates that the widget is receiving requests from an allowed domain.
12. Conversations and unanswered questions appear in the dashboard.

## Phase 1: Repository And Runtime Foundation

Build a clean workspace layout with clear ownership boundaries.

Required outcomes:

- Widget code lives under `apps/widget`.
- Supabase Edge Functions and migrations live under `services/supabase`.
- Product and architecture docs live under `docs`.
- Local development scripts are documented.
- Environment variables are named consistently.
- Generated outputs like `dist` are treated as build artifacts, not source of truth.

Acceptance criteria:

- `npm run build` builds the widget from the new app path.
- A developer can identify where frontend, backend, migrations, and docs live within 30 seconds.
- No production secrets are committed.

## Phase 2: Tenant And Domain Setup

Create the minimum tenant lifecycle needed for a self-serve chatbot.

Required outcomes:

- Tenant record with public widget key, secret API key, config, and allowed domains.
- Domain normalization so `https://example.com`, `example.com`, and `www.example.com` resolve predictably.
- Domain ownership or crawl permission strategy documented.
- Widget requests are accepted only for known tenant keys and allowed origins.

Acceptance criteria:

- A tenant can be created with a domain and default chatbot config.
- The chat API rejects unknown public widget keys.
- The chat API rejects requests from unregistered origins in production mode.

## Phase 3: Crawler MVP

Create the first version of the website ingestion pipeline.

Required outcomes:

- Discover URLs from `sitemap.xml`.
- Fall back to crawling internal links from the homepage when no sitemap exists.
- Respect obvious crawl boundaries: same registrable domain, no logout/admin/cart/checkout paths by default.
- Extract readable page text.
- Store URL, title, content hash, raw extracted text, chunk index, and crawl timestamp.
- Skip duplicate or near-empty pages.
- Track crawl status per tenant.

Acceptance criteria:

- User enters a domain and sees crawl progress.
- System indexes a capped number of pages, such as 50 to 100 for MVP.
- Failed URLs are recorded with reasons.
- Re-running a crawl updates changed pages and avoids re-embedding unchanged content.

## Phase 4: Knowledge Base And Embeddings

Turn crawled pages into retrieval-ready chunks.

Required outcomes:

- Chunk text by semantic sections where possible, with a safe token/character limit.
- Save chunks in the documents table with tenant isolation.
- Generate embeddings with a single chosen embedding model.
- Keep embedding dimension aligned with the database vector column.
- Use tenant-filtered vector search RPCs.

Acceptance criteria:

- Each chunk has tenant_id, source URL, metadata, content, and embedding.
- Vector search never returns chunks from another tenant.
- Retrieval returns top chunks with similarity scores.

## Phase 5: Chatbot Core

Make the chatbot reliable for website-grounded answers.

Required outcomes:

- Semantic cache lookup before LLM generation.
- Intent routing for greeting, out-of-scope, and knowledge retrieval.
- RAG retrieval with a small context window.
- Confidence gate before generation.
- Answer generation constrained to retrieved content.
- Conversation and message logging.
- Helpful fallback when context is weak.

Acceptance criteria:

- The bot answers questions that are clearly covered by the indexed website.
- The bot refuses or redirects when the answer is not supported by retrieved context.
- Responses include source links when useful.
- Cache hits avoid repeated generation cost.

## Phase 6: Widget And Install MVP

Make installation work across common website builders through one universal script.

Required outcomes:

- Stable loader script URL.
- One-line script install snippet.
- Iframe-isolated widget.
- Basic theming from tenant config.
- Public JavaScript API for open, close, toggle, and user/token handoff.
- Platform-specific setup docs for Shopify, Framer, Wix, Webflow, WordPress, Squarespace, and custom HTML.

Acceptance criteria:

- A custom HTML page can install the widget with one script tag.
- The widget does not break host page styling.
- Host pages can pass an optional external user ID or signed token.
- The widget works on desktop and mobile viewport sizes.

## Phase 7: Dashboard MVP

Build only the dashboard screens needed to complete the activation loop.

Required screens:

- Domain setup.
- Crawl status.
- Chatbot preview.
- Basic theme and welcome message settings.
- Install instructions.
- Conversation list.
- Unanswered questions.

Acceptance criteria:

- A user can complete setup without contacting support.
- The dashboard makes crawl failures understandable.
- The preview uses the same public chat flow as the installed widget.

## Phase 8: MVP Guardrails

Add enough controls to keep costs and abuse manageable.

Required outcomes:

- Per-tenant message limits.
- Per-tenant crawl page limits.
- Request rate limiting by tenant, session, and IP where available.
- Max input length.
- Max output length.
- LLM timeout and retry policy.
- Basic logs for failed requests, low-confidence answers, and crawl errors.

Acceptance criteria:

- One tenant cannot generate unbounded LLM cost.
- Repeated abusive requests are throttled.
- Operators can debug common failures from logs.

## Explicit Non-Goals For MVP

These are valuable later, but should not block the first strong release:

- Full Shopify app store listing.
- Full WordPress plugin marketplace release.
- Complex human handoff integrations.
- Multi-language knowledge base management.
- Advanced agent actions like refunds, order edits, or CRM writes.
- Custom model selection UI.
- Fine-tuning.
- Enterprise SSO.
- White-label reseller controls.

## MVP Success Metrics

- Time from domain entry to previewable chatbot: under 10 minutes for a small site.
- Time from preview to installed widget: under 5 minutes for custom HTML/Webflow/Framer-style installs.
- At least 80% of test questions from indexed pages receive grounded answers.
- Unsupported questions produce safe fallbacks rather than hallucinations.
- Cache hit rate improves over repeated common questions.
- First activation requires no engineering support for the target platforms.
