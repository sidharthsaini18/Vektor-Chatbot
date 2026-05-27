# Chatbot Scope

## Positioning

Vektor should be the fastest path from website content to a trustworthy website chatbot.

The chatbot should not try to be a generic assistant. It should specialize in answering questions from the business's own website, guiding visitors to the right page, and capturing useful intent when it cannot answer.

## Core Promise

Any website owner should be able to add a useful chatbot without writing backend code, manually uploading documents, or learning prompt engineering.

The system should crawl the site, build a knowledge base, generate a secure install snippet, and keep answers grounded in the indexed content.

## Primary Chatbot Jobs

The chatbot should do these things well:

- Answer questions using the indexed website content.
- Link users to the most relevant source pages.
- Say when it does not have enough information.
- Capture unanswered questions for the site owner.
- Collect lead/contact details when the visitor needs human help.
- Route users toward support, pricing, booking, contact, product, or policy pages.
- Keep responses concise and clear.

## What The Chatbot Should Avoid

The chatbot should avoid:

- Making claims not supported by retrieved content.
- Acting as a general web search assistant.
- Answering legal, medical, financial, or policy-sensitive questions beyond the website's provided text.
- Taking irreversible actions for users in v1.
- Pretending to know inventory, order, account, or appointment state unless those integrations exist.
- Exposing internal prompts, tenant IDs, source chunks, API errors, or private configuration.

## Recommended Answer Behavior

Answers should be:

- Grounded: based only on retrieved tenant content.
- Short: direct answers first, details second.
- Navigational: include source links when the user may want to verify or continue.
- Honest: use a fallback when confidence is low.
- Business-aware: match the tenant's tone and configured support paths.
- Conversion-aware: guide users toward a useful next action without being pushy.

## Chat Flow Rules

The core runtime should follow this order:

1. Validate tenant and allowed domain.
2. Validate input length and session limits.
3. Check semantic cache.
4. Classify intent.
5. Handle greetings and out-of-scope questions cheaply.
6. Retrieve tenant-specific chunks.
7. Apply a confidence gate.
8. Generate a grounded answer.
9. Save messages and useful cache entries.
10. Record unanswered or low-confidence questions for review.

## Differentiated USPs

### 1. Domain-To-Bot In Minutes

The strongest USP is not "AI chatbot." It is "enter your domain and get a working, website-aware chatbot in minutes."

Most chatbot products make users configure flows, upload files, write prompts, or connect tools before seeing value. Vektor should collapse setup into a crawl, preview, and install loop.

### 2. Built For Website Builders

Vektor should work cleanly with Shopify, Framer, Wix, Webflow, WordPress, Squarespace, and custom sites.

The product should offer one universal script plus platform-specific installation paths. This makes Vektor feel native to the tools small businesses already use.

### 3. Grounded Answers With Source Links

The bot should make trust visible. When it answers from the website, it should cite or link the page it used.

This reduces hallucination risk and helps visitors continue their journey on the website.

### 4. Unanswered Questions Become A Content Roadmap

Every fallback should become useful product intelligence.

The dashboard should show questions the bot could not answer, grouped by topic and mapped to missing or weak website content. This turns chatbot failures into SEO, FAQ, support, and conversion insights.

### 5. Cost-Controlled By Design

The semantic cache, intent router, strict retrieval window, and output caps should be treated as product features, not just engineering details.

Customers should get predictable pricing because the system avoids unnecessary model calls.

### 6. Safe Defaults For Small Businesses

Many customers will not understand AI risk. Vektor should ship with safe defaults:

- No unsupported claims.
- No cross-tenant data access.
- No direct public database access.
- Conservative fallbacks.
- Domain allowlisting.
- Rate limits.
- Sanitized rendering.

### 7. Brand-Matched Widget Without Design Work

The crawler or dashboard can infer basic brand hints such as logo, primary color, and site name. The user should be able to accept defaults and still get a widget that feels like it belongs on their site.

### 8. Install Once, Improve Continuously

After installation, the bot should improve through recrawls, unanswered-question review, and better content detection without requiring the customer to reinstall anything.

## Platform Compatibility Requirements

The widget must be:

- Delivered as a small async loader script.
- Rendered inside an iframe for CSS and JS isolation.
- Configurable through data attributes.
- Compatible with strict host CSS and common website-builder DOM structures.
- Able to resize without blocking clicks on the host page.
- Free of assumptions about React, Vue, Next.js, or any host framework.

The SDK should expose:

- `init`
- `open`
- `close`
- `toggle`
- `setUser`
- `setToken`
- `onReady`

The initial script tag should remain the universal fallback for all platforms.

## Trust And Safety Requirements

The chatbot should enforce:

- Tenant isolation on every query.
- Registered domain checks.
- Sanitized assistant output.
- Input size limits.
- Output size limits.
- Rate limits.
- Safe handling of user-provided tokens.
- No token verification bypass in production.
- No secret exposure in client code.

## Dashboard Feedback Loop

The chatbot should produce useful operational signals:

- Top questions.
- Unanswered questions.
- Low-confidence retrievals.
- Source pages used most often.
- Pages that produce weak answers.
- Cache hit rate.
- Conversation volume by tenant.
- Escalation or lead-capture rate.

This feedback loop can become one of the product's strongest differentiators because it helps customers improve their website, not just answer chats.

## Future Expansion Areas

After the website-grounded chatbot works well, the product can expand into:

- Shopify product and order awareness.
- Booking and calendar integrations.
- CRM lead creation.
- Helpdesk handoff.
- Multilingual crawling and answering.
- A/B testing of welcome messages.
- Proactive page-specific prompts.
- White-label agency accounts.

These should be added only after the core "domain to useful chatbot" loop is reliable.
