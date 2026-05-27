# Supabase & Multi-Tenant Database Design: AI Agent Guardrails
**Target Stack:** Supabase (PostgreSQL) + pgvector
**Project Type:** Multi-Tenant B2B AI Chatbot

## Instructions for the AI Coding Agent
Read this document before generating any ORM schemas, SQL migrations, or database utility functions. These are the strict architectural constraints for this project.

## 1. Multi-Tenancy & Data Isolation (Zero-Tolerance Rules)
* **The `tenant_id` Mandate:** Every operational table (e.g., documents, conversations, messages, analytics) MUST contain a `tenant_id` foreign key referencing the core `tenants` table. 
* **Row Level Security (RLS):** Always enable RLS (`ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;`) on newly created tables. 
* **RLS Policies:** Write policies that strictly isolate data. If queries run via a server API using a service role, ensure the application logic hardcodes the `tenant_id` filter in the `WHERE` clause of every query.
* **No Data Bleed:** Under no circumstances should you generate a query that performs a cross-join or aggregate across tenants, unless explicitly prompted to build a super-admin dashboard.

## 2. Vector Operations & `pgvector`
* **Dimension Parameterization:** When defining vector columns, ensure the dimension size (e.g., `vector(768)`) matches the chosen embedding model. Flag this as a configurable variable if the model is not yet finalized.
* **Indexing Strategy:** Default to generating `hnsw` (Hierarchical Navigable Small World) indexes instead of `ivfflat`. This provides better recall and query performance for RAG workflows.
* **Distance Operators:** Explicitly use the appropriate distance operator in similarity search functions. Use cosine distance (`<=>`) as the default standard for text embeddings.

## 3. Schema Design & Data Types
* **Identifiers:** Use `UUID` (specifically `uuid_generate_v4()`) for all primary keys. Do not use auto-incrementing integers. This prevents enumeration attacks and simplifies data merging.
* **Configuration Storage:** Use `JSONB` for unstructured or highly variable data, such as tenant UI configurations, widget settings, and chunk metadata. Always provide a default empty object (`DEFAULT '{}'::jsonb`).
* **Timestamps:** Always use `TIMESTAMP WITH TIME ZONE` for `created_at` and `updated_at` fields, defaulting to UTC timezone.

## 4. Performance & Referential Integrity
* **Cascading Deletes:** Enforce referential integrity cleanly. If a tenant is deleted, use `ON DELETE CASCADE` to automatically wipe all their associated documents, vector embeddings, and conversation histories.
* **Targeted Indexing:** You must generate B-Tree indexes for all foreign keys, especially `tenant_id`, `conversation_id`, and `session_id`. These columns will be the primary lookup filters for almost every operational query.

## 5. Migration Execution Directives
* **No Destructive Defaults:** Never write destructive migrations (`DROP TABLE`, `DROP COLUMN`) without explicitly placing a warning comment for the developer.
* **Transactional Safety:** Ensure all structural database changes are wrapped in transaction blocks where applicable.
