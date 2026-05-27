# Chatbot Widget Architecture Specification

## Overview
This document outlines the technical architecture for the plug-and-play chatbot widget. The primary goals are minimal impact on the host website's performance, strict CSS/JS isolation, and secure data handling.

## 1. Tech Stack Selection
* **Framework:** Preact (compiled to a single vanilla JS bundle).
* **Reasoning:** Standard React is too heavy (40-50KB gzipped) and negatively impacts host PageSpeed. Preact provides a familiar component-based developer experience while keeping the core library size around 3-4KB.

## 2. Isolation Strategy: The Iframe Approach
* **Mechanism:** The actual chatbot UI will render completely inside an `<iframe>`.
* **Pros:** Provides absolute, hard isolation. The host page's CSS cannot interfere with the widget, and the widget's styles cannot leak into the host site, eliminating `z-index` and styling conflicts.
* **Communication:** Because of the cross-origin boundary, all data exchange between the host website and the chatbot iframe will be explicitly handled via strict `postMessage` events.

## 3. Loader Script Architecture
* **Delivery:** A tiny, single `<script>` tag provided to the customer to paste into their website's `<head>` or `<body>`.
* **Behavior:** Loads asynchronously (`async`) to avoid blocking the host site's critical rendering pipeline.
* **Initialization:** Reads a `data-widget-id` (the public site key) from the script tag, dynamically injects the iframe into the DOM at the bottom corner, and fetches the initial visual configuration from the backend.

## 4. Security & Data Protection
* **XSS Prevention:** Aggressive escaping and sanitization of all markdown/HTML before rendering it in the widget. This is critical for displaying RAG-retrieved content safely.
* **Domain Whitelisting:** The backend API will strictly enforce CORS, only accepting API requests originating from domains the tenant has explicitly registered in their dashboard.

## 5. Authentication (User Handoff)
* **Strategy:** Rely on secure token handoffs rather than forcing users to authenticate directly within the iframe (which triggers third-party cookie blocks).
* **Implementation:** The host website authenticates its own users. The host then passes a secure token (e.g., a signed JWT) or an external user ID to the widget via `postMessage`. This seamlessly links the chat context to the logged-in user without breaking browser security policies.
