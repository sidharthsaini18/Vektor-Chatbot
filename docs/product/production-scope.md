# Production Scope

## Production Goal

Move from MVP to a dependable SaaS product that customers can install on real websites without engineering support.

Production readiness means the system is secure, observable, scalable, recoverable, and understandable. It should support onboarding, crawling, chat traffic, billing limits, platform installs, and customer support without relying on manual intervention.

## Current Baseline

The current repo has a prototype of:

- Preact iframe widget.
- Loader script.
- Supabase Edge Function for chat.
- Tenant, document, conversation, message, and semantic cache tables.
- Vector search RPCs.
- Semantic cache and intent routing concepts.

The missing production layers are:

- Dashboard onboarding.
- Website crawler and ingestion workers.
- Domain allowlisting enforcement.
- Real token verification.
- Rate limits and quotas.
- Billing and usage tracking.
- Observability.
- Automated tests.
- Deployment environments.
- Platform-specific installation packages.

## Stage 1: Stabilize The MVP

Focus on making the current prototype structurally sound.

Required work:

- Finalize repo layout.
- Add environment variable documentation.
- Remove test-only auth bypasses.
- Replace wildcard CORS with registered domain checks.
- Add request validation.
- Add consistent error responses.
- Add basic unit tests around routing and retrieval helpers.
- Add a smoke test for widget build.
- Add seed data for local/demo tenants.

Exit criteria:

- Local setup is repeatable.
- Build succeeds from a clean install.
- Chat API rejects invalid tenants, invalid origins, oversized inputs, and missing required fields.

## Stage 2: Build The Ingestion Platform

The crawler is the product's central engine. It must be reliable before scaling installs.

Required work:

- Add crawl jobs table.
- Add crawled pages table.
- Track crawl status, started_at, finished_at, error details, and page counts.
- Discover pages from sitemap and internal links.
- Respect robots.txt policy.
- Normalize URLs and deduplicate pages.
- Extract readable content.
- Chunk content predictably.
- Hash page content to skip unchanged pages.
- Generate embeddings in a retryable worker.
- Store crawl metadata per page and chunk.

Exit criteria:

- A user can submit a domain and get an indexed knowledge base.
- Failed crawls are visible and retryable.
- Re-crawling does not duplicate unchanged content.
- The dashboard can show indexed pages and crawl errors.

## Stage 3: Build The Dashboard

The dashboard should support self-serve activation.

Required work:

- Account and tenant creation.
- Domain setup flow.
- Crawl progress view.
- Chatbot preview.
- Widget customization.
- Install instructions.
- Conversation history.
- Unanswered questions.
- Basic usage dashboard.

Exit criteria:

- A non-technical user can create a chatbot, preview it, and install it.
- The dashboard explains what to do when crawling fails.
- Install instructions are customized for the user's platform.

## Stage 4: Harden The Chat Runtime

The chat API must protect customer data, product margins, and answer quality.

Required work:

- Tenant-scoped queries everywhere.
- Domain origin validation.
- Rate limits by tenant, session, and IP.
- Per-plan message limits.
- Token budget controls.
- LLM timeout handling.
- Retries for transient provider failures.
- Source citations.
- Low-confidence answer tracking.
- Prompt injection resistance.
- Output sanitization.
- Cache invalidation when knowledge base changes.

Exit criteria:

- Cross-tenant data bleed is prevented by schema, queries, and tests.
- Chat costs are bounded by plan limits.
- Low-confidence and unsupported questions are handled safely.
- Cache entries do not survive stale knowledge base versions incorrectly.

## Stage 5: SDK And Platform Distribution

The universal loader should remain the foundation, with platform wrappers layered around it.

Required work:

- Versioned CDN path for loader script.
- Stable public SDK API.
- NPM package for custom React/Next.js users.
- Shopify app embed or theme app extension.
- WordPress plugin.
- Webflow, Framer, Wix, Squarespace install docs.
- Script integrity and rollback strategy.
- Backward compatibility policy.

Exit criteria:

- Existing installed widgets do not break when the product ships a new version.
- Each target platform has a tested installation path.
- The SDK API is documented and versioned.

## Stage 6: Observability And Support

Production systems need visibility before they need clever features.

Required work:

- Structured logs for chat, crawl, and embedding jobs.
- Request IDs across widget, API, and worker events.
- Error tracking.
- Usage metrics.
- LLM latency and cost metrics.
- Crawl success/failure metrics.
- Admin tenant lookup.
- Conversation replay for support.
- Alerts for elevated failure rates.

Exit criteria:

- Operators can answer: "Why did this bot fail to answer?"
- Operators can answer: "Why did this domain not crawl?"
- Operators can answer: "Which tenants are driving high cost?"

## Stage 7: Billing, Plans, And Abuse Controls

Billing must align with cost drivers.

Recommended plan limits:

- Indexed page count.
- Monthly message count.
- Monthly crawl count.
- Recrawl frequency.
- Conversation retention.
- Team seats.
- Advanced integrations.

Required work:

- Usage metering.
- Plan enforcement.
- Graceful limit messages.
- Billing provider integration.
- Abuse detection for repeated failed or high-volume sessions.
- Admin override tools.

Exit criteria:

- A tenant cannot exceed plan limits without explicit handling.
- Product margins are protected from runaway model or crawl usage.
- Customers understand what limit they hit and how to upgrade.

## Stage 8: Security And Compliance Readiness

Security should be built before enterprise customers ask for it.

Required work:

- Threat model.
- Security review of tenant isolation.
- Secrets management.
- No service-role credentials in client code.
- Production JWT verification.
- Domain verification or strict allowlist policy.
- RLS enabled on all tenant data tables.
- Least-privilege service keys where possible.
- Data retention policy.
- Export/delete tenant data.
- Dependency scanning.

Exit criteria:

- Security-sensitive behavior is tested.
- Customer data deletion is possible.
- Public widget keys cannot be used to exfiltrate another tenant's data.

## Stage 9: Quality And Release Process

The product needs a release discipline.

Required work:

- CI build checks.
- Type checking.
- Linting.
- Unit tests for chat routing, retrieval gates, and URL normalization.
- Integration tests for chat API with seeded data.
- Widget visual smoke tests.
- Migration review process.
- Staging environment.
- Production deployment checklist.
- Rollback process.

Exit criteria:

- Every release has automated checks.
- Migrations are reviewed before production.
- Widget regressions are caught before CDN deployment.

## Stage 10: Expansion After Production Core

Only after the self-serve website chatbot is reliable, expand into:

- Shopify product catalog awareness.
- Order status integrations.
- Helpdesk handoff.
- CRM lead creation.
- Agency/multi-client dashboards.
- Multilingual answers.
- Scheduled recrawl plans.
- Conversion analytics.
- Page-specific proactive prompts.

Expansion should not weaken the core product promise: domain to useful chatbot in minutes.

## Production Readiness Scorecard

Use this scorecard before calling the product production-ready:

- Onboarding: user can go from domain to installed widget without support.
- Crawler: handles common site structures and reports failures clearly.
- Chat quality: answers are grounded, concise, and source-backed.
- Security: tenant isolation, origin validation, and auth are enforced.
- Cost control: quotas, cache, and rate limits protect margins.
- Observability: failures can be traced.
- Reliability: retries, timeouts, and fallbacks exist.
- Platform compatibility: install paths are tested for key website builders.
- Release process: builds, tests, deploys, and rollbacks are repeatable.

The product should not be marketed as production-ready until each item above has an owner and a passing implementation.
